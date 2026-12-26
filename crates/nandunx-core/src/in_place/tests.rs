use super::*;
use crate::tests::{raw_nand_fixture, user_keyset_fixture};

/// 600 clusters growing to about 6000: the data area moves by 84 sectors, so
/// targets overlap sources and clusters straddle encryption units.
const USER_LBA: u64 = 34;
const OLD_SECTORS: u64 = 32 + 2 * 5 + 600 * USER_CLUSTER_SECTORS;
const CAPACITY: u64 = 192_100;
const BATCH: usize = 3;

fn key() -> BisKey {
    parse_bis_keyset_file(user_keyset_fixture().path())
        .unwrap()
        .user_key()
        .unwrap()
        .clone()
}

fn pattern(cluster: u32) -> Vec<u8> {
    (0..BIS_DATA_UNIT_BYTES)
        .map(|index| (index as u32 / 7 + cluster * 31) as u8)
        .collect()
}

/// A dense run at the start, a sparse middle and the very last cluster.
fn allocated() -> Vec<u32> {
    (2..18).chain([40, 41, 300, 598, 599, 600, 601]).collect()
}

fn device() -> File {
    let base = fs::read(raw_nand_fixture().path()).unwrap();
    let mut gpt = base[..USER_LBA as usize * SECTOR].to_vec();
    let mut file = tempfile::tempfile().unwrap();
    file.set_len(CAPACITY * LOGICAL_SECTOR_BYTES).unwrap();

    let info = parse_resize_gpt(&base).unwrap();
    assert_eq!(info.user_first_lba, USER_LBA);
    let table = info.entries_lba as usize * SECTOR;
    let last = table + info.user_entry_offset + 40;
    gpt[last..last + 8].copy_from_slice(&(USER_LBA + OLD_SECTORS - 1).to_le_bytes());
    let table_crc = crc32fast::hash(&gpt[table..table + info.table.len()]);
    let mut header: [u8; SECTOR] = gpt[SECTOR..2 * SECTOR].try_into().unwrap();
    put_gpt_header_fields(
        &mut header,
        info.header_size,
        1,
        USER_LBA + OLD_SECTORS + 32,
        info.entries_lba,
        USER_LBA + OLD_SECTORS - 1,
        table_crc,
    );
    gpt[SECTOR..2 * SECTOR].copy_from_slice(&header);
    write_fixture_at(&mut file, 0, &gpt).unwrap();

    let mut boot = [0_u8; SECTOR];
    boot[11..13].copy_from_slice(&512_u16.to_le_bytes());
    boot[13] = USER_CLUSTER_SECTORS as u8;
    boot[14..16].copy_from_slice(&32_u16.to_le_bytes());
    boot[16] = 2;
    boot[21] = 0xf8;
    boot[32..36].copy_from_slice(&(OLD_SECTORS as u32).to_le_bytes());
    boot[36..40].copy_from_slice(&5_u32.to_le_bytes());
    boot[50..52].copy_from_slice(&6_u16.to_le_bytes());
    boot[82..90].copy_from_slice(b"FAT32   ");
    boot[510..512].copy_from_slice(&[0x55, 0xaa]);

    // One chain through all allocated clusters.
    let clusters = allocated();
    let mut fat = vec![0_u8; 5 * SECTOR];
    fat[..4].copy_from_slice(&0x0fff_fff8_u32.to_le_bytes());
    fat[4..8].copy_from_slice(&0x0fff_ffff_u32.to_le_bytes());
    for (index, cluster) in clusters.iter().enumerate() {
        let next = clusters.get(index + 1).copied().unwrap_or(0x0fff_ffff);
        fat[*cluster as usize * 4..][..4].copy_from_slice(&next.to_le_bytes());
    }

    let key = key();
    let mut put = |sector: u64, bytes: &[u8]| {
        write_user_plain_to_fixture(
            &mut file,
            USER_LBA * LOGICAL_SECTOR_BYTES,
            (CAPACITY - USER_LBA) * LOGICAL_SECTOR_BYTES,
            &key,
            sector * LOGICAL_SECTOR_BYTES,
            bytes,
        )
        .unwrap();
    };
    put(0, &boot);
    put(6, &boot);
    put(32, &fat);
    put(37, &fat);
    for cluster in clusters {
        put(
            42 + u64::from(cluster - 2) * USER_CLUSTER_SECTORS,
            &pattern(cluster),
        );
    }
    clear_fixture_volatile_writes();
    file
}

fn duplicate(source: &mut File) -> File {
    let mut copy = tempfile::tempfile().unwrap();
    let old = (USER_LBA + OLD_SECTORS) * LOGICAL_SECTOR_BYTES;
    source.rewind().unwrap();
    io::copy(&mut Read::by_ref(source).take(old), &mut copy).unwrap();
    copy.set_len(CAPACITY * LOGICAL_SECTOR_BYTES).unwrap();
    copy
}

/// Reads the volume the way a console would: only through its primary GPT,
/// primary boot sector and first FAT. Returns the clusters with wrong data.
fn damaged_clusters(file: &mut File) -> Vec<u32> {
    let key = key();
    let gpt = parse_resize_gpt_with_reader(&mut |at, out| read_fixture_at(file, at, out)).unwrap();
    let sectors = gpt.user_last_lba - gpt.user_first_lba + 1;
    let mut read = |sector: u64, out: &mut [u8]| {
        read_user_plain_from_fixture(
            file,
            gpt.user_first_lba * LOGICAL_SECTOR_BYTES,
            sectors * LOGICAL_SECTOR_BYTES,
            &key,
            sector * LOGICAL_SECTOR_BYTES,
            out,
        )
        .unwrap();
    };
    let mut boot = [0; SECTOR];
    read(0, &mut boot);
    let boot = parse_fat32_boot_sector(&boot, sectors).unwrap();
    let mut fat = vec![0; boot.sectors_per_fat as usize * SECTOR];
    read(boot.reserved_sectors.into(), &mut fat);
    let data = u64::from(boot.reserved_sectors) + 2 * u64::from(boot.sectors_per_fat);
    let chains = parse_fat32_chains(&boot, &fat).unwrap();
    assert_eq!(chains.len(), 1);
    assert_eq!(chains[0].clusters, allocated());
    allocated()
        .into_iter()
        .filter(|cluster| {
            let mut actual = vec![0; BIS_DATA_UNIT_BYTES];
            read(
                data + u64::from(cluster - 2) * USER_CLUSTER_SECTORS,
                &mut actual,
            );
            actual != pattern(*cluster)
        })
        .collect()
}

struct CancelAfter(usize);

impl RestoreDeviceObserver for CancelAfter {
    fn on_progress(&mut self, _: RestoreDeviceProgress) -> bool {
        let proceed = self.0 > 0;
        self.0 = self.0.saturating_sub(1);
        proceed
    }
}

fn attempt(file: &mut File) -> Result<RestoreDeviceReport, String> {
    open(file, CAPACITY, &key(), BATCH)
        .map_err(|error| format!("{error:?}"))?
        .run(file, &key(), &mut ContinueRestoreDevice)
        .map_err(|error| format!("{error:?}"))
}

fn assert_expanded(file: &mut File) {
    assert!(damaged_clusters(file).is_empty());
    assert!(matches!(
        open(file, CAPACITY, &key(), BATCH),
        Err(Failure::Expansion(PlanError::NoCapacityGain))
    ));
    let mut header = [0; SECTOR];
    read_fixture_at(file, header_offset(CAPACITY).unwrap(), &mut header).unwrap();
    assert_eq!(header, [0; SECTOR], "journal was not removed");
}

/// Why the journal exists: without it, the old boot sector survives an
/// interruption but the files it leads to do not.
#[test]
fn relocation_without_a_journal_destroys_the_old_layout() {
    let mut file = device();
    assert!(damaged_clusters(&mut file).is_empty());
    let plan = build_fixture_resize_plan(&mut file, CAPACITY, &key()).unwrap();
    let report =
        run_device_resize_phases(&mut file, &plan, &key(), 0, &mut CancelAfter(20)).unwrap();
    assert_ne!(report.status, RestoreDeviceStatus::Completed);
    assert!(!damaged_clusters(&mut file).is_empty());
}

#[test]
fn journaled_result_is_identical_to_the_direct_one() {
    let mut direct = device();
    let mut journaled = duplicate(&mut direct);
    let plan = build_fixture_resize_plan(&mut direct, CAPACITY, &key()).unwrap();
    assert_ne!(
        plan.fat32_expansion.data_start_shift_sectors % 32,
        0,
        "fixture must cover clusters that straddle units"
    );
    run_device_resize_phases(&mut direct, &plan, &key(), 0, &mut ContinueRestoreDevice).unwrap();
    attempt(&mut journaled).unwrap();
    assert_expanded(&mut journaled);

    // Everything outside free space, including both GPT copies.
    let used = (USER_LBA + OLD_SECTORS + 84) * LOGICAL_SECTOR_BYTES;
    let tail = (CAPACITY - 33) * LOGICAL_SECTOR_BYTES;
    for (from, len) in [(0, used), (tail, 33 * LOGICAL_SECTOR_BYTES)] {
        let mut left = vec![0; len as usize];
        let mut right = left.clone();
        read_fixture_at(&mut direct, from, &mut left).unwrap();
        read_fixture_at(&mut journaled, from, &mut right).unwrap();
        assert!(left == right, "difference in the range at {from}");
    }
}

/// Interrupts at every `step`-th fault point until a run completes, and
/// finishes each interrupted device with a second run.
fn sweep(first: usize, step: usize, fault: impl Fn(usize) -> FixtureFault) -> usize {
    let mut pristine = device();
    let mut interrupted = 0;
    for operation in (first..).step_by(step) {
        let mut file = duplicate(&mut pristine);
        let result = with_fixture_fault(fault(operation), || attempt(&mut file));
        if result.is_ok() {
            // Losing only the journal removal still is a finished expansion.
            assert!(damaged_clusters(&mut file).is_empty());
            let mut header = [0; SECTOR];
            read_fixture_at(&mut file, header_offset(CAPACITY).unwrap(), &mut header).unwrap();
            if header != [0; SECTOR] {
                continue;
            }
            assert_expanded(&mut file);
            break;
        }
        interrupted += 1;
        if let Err(error) = attempt(&mut file) {
            // Only a completed commit leaves nothing to continue.
            assert!(error.contains("NoCapacityGain"), "{operation}: {error}");
        }
        assert!(
            damaged_clusters(&mut file).is_empty(),
            "operation {operation}"
        );
    }
    interrupted
}

/// The sweep is divided between tests only so that they run in parallel.
fn sweep_torn_writes(first: usize) {
    let interrupted = sweep(first, 4, |operation| FixtureFault::PartialWrite {
        operation,
        byte_len: 5 * SECTOR,
    });
    assert!(interrupted > 15);
}

#[test]
fn resumes_after_any_torn_write_1() {
    sweep_torn_writes(1);
}

#[test]
fn resumes_after_any_torn_write_2() {
    sweep_torn_writes(2);
}

#[test]
fn resumes_after_any_torn_write_3() {
    sweep_torn_writes(3);
}

#[test]
fn resumes_after_any_torn_write_4() {
    sweep_torn_writes(4);
}

#[test]
fn resumes_after_a_restart_that_loses_unsynced_writes() {
    let interrupted = sweep(1, 1, |operation| FixtureFault::RestartBeforeSync {
        operation,
    });
    assert!(interrupted > 15);
}

#[test]
fn cancellation_can_be_continued_repeatedly() {
    let mut file = device();
    let mut cancelled = 0;
    loop {
        let mut state = open(&mut file, CAPACITY, &key(), BATCH).unwrap();
        assert_eq!(state.resuming, cancelled > 0);
        let report = state.run(&mut file, &key(), &mut CancelAfter(2)).unwrap();
        if state.moved == state.resize.relocations.len() {
            break;
        }
        assert_ne!(report.status, RestoreDeviceStatus::Completed);
        cancelled += 1;
    }
    assert!(cancelled > 3);
    attempt(&mut file).unwrap();
    assert_expanded(&mut file);
}

fn interrupted_device(progress_calls: usize) -> File {
    let mut file = device();
    let mut state = open(&mut file, CAPACITY, &key(), BATCH).unwrap();
    state
        .run(&mut file, &key(), &mut CancelAfter(progress_calls))
        .unwrap();
    assert!(state.moved > 0);
    file
}

fn refuses_unchanged(file: &mut File) {
    let read_all = |file: &mut File| {
        let mut bytes = Vec::new();
        file.rewind().unwrap();
        file.read_to_end(&mut bytes).unwrap();
        crc32fast::hash(&bytes)
    };
    let before = read_all(file);
    assert!(matches!(
        open(file, CAPACITY, &key(), BATCH),
        Err(Failure::JournalMismatch)
    ));
    assert_eq!(read_all(file), before);
}

#[test]
fn refuses_to_continue_on_a_device_restored_by_another_tool() {
    let mut file = interrupted_device(6);
    let mut backup = device();
    let old = (USER_LBA + OLD_SECTORS) * LOGICAL_SECTOR_BYTES;
    backup.rewind().unwrap();
    file.rewind().unwrap();
    io::copy(&mut Read::by_ref(&mut backup).take(old), &mut file).unwrap();
    refuses_unchanged(&mut file);

    // Our own restore modes drop the journal, which unblocks the device.
    discard_journal(&mut file, CAPACITY).unwrap();
    attempt(&mut file).unwrap();
    assert_expanded(&mut file);
}

#[test]
fn refuses_to_continue_when_metadata_changed_meanwhile() {
    let mut file = interrupted_device(4);
    let at = (USER_LBA + 32) * LOGICAL_SECTOR_BYTES + 100;
    let mut sector = [0; SECTOR];
    read_fixture_at(&mut file, at - 100, &mut sector).unwrap();
    sector[100] ^= 1;
    write_fixture_at(&mut file, at - 100, &sector).unwrap();
    refuses_unchanged(&mut file);
}

#[test]
fn journal_of_a_committed_expansion_is_never_replayed() {
    let mut file = interrupted_device(6);
    let offset = header_offset(CAPACITY).unwrap();
    let mut journal = [0; 3 * SECTOR];
    read_fixture_at(&mut file, offset, &mut journal).unwrap();
    attempt(&mut file).unwrap();
    write_fixture_at(&mut file, offset, &journal).unwrap();
    assert!(matches!(
        open(&mut file, CAPACITY, &key(), BATCH),
        Err(Failure::Expansion(PlanError::NoCapacityGain))
    ));
    assert!(damaged_clusters(&mut file).is_empty());
}

#[test]
fn refuses_growth_without_room_for_the_journal() {
    let mut file = device();
    let capacity = USER_LBA + OLD_SECTORS + 33 + 64;
    file.set_len(capacity * LOGICAL_SECTOR_BYTES).unwrap();
    assert!(matches!(
        open(&mut file, capacity, &key(), BATCH),
        Err(Failure::GrowthTooSmall)
    ));
}
