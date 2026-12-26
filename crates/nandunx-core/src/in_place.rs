//! Resumable in-place `USER` expansion.
//!
//! In-place relocation overwrites the old positions of clusters that were
//! already moved, so the old layout stops being readable long before the final
//! boot-sector commit. A journal in the new, still unallocated space makes the
//! operation resumable instead: it holds a verbatim copy of the old metadata
//! and a durable count of finished relocations.
//!
//! The journal contains only sectors as they are stored on the device
//! (ciphertext for `USER`) and never any key material.

use super::*;

const MAGIC: &[u8; 16] = b"NANDuNX-INPLACE1";
const SECTOR: usize = LOGICAL_SECTOR_BYTES as usize;
/// Fixed distance of the header from the device end, so that it can be found
/// even while the primary GPT is being replaced. Two progress slots follow it;
/// the backup GPT needs only the last 33 sectors.
const HEADER_FROM_END: u64 = 128;
const PROGRESS_SLOTS: u64 = 2;
/// 64 MiB. Also bounds how much work an interruption can repeat.
pub(super) const BATCH_CLUSTERS: usize = 4096;

type Failure = RestoreResizeFixtureError;

/// Everything needed to start, or continue, an in-place expansion.
pub(super) struct InPlaceState {
    pub(super) resize: FixtureResizePlan,
    /// Relocations already durable on the device, in plan order.
    pub(super) moved: usize,
    pub(super) resuming: bool,
    snapshot: Snapshot,
    capacity: u64,
    batch: usize,
    id: u32,
}

/// The old metadata exactly as stored: the primary GPT area and the `USER`
/// sectors in front of the old data area.
struct Snapshot {
    gpt: Vec<u8>,
    user_offset: u64,
    user: Vec<u8>,
}

impl Snapshot {
    fn read(file: &mut File, resize: &FixtureResizePlan) -> Result<Self, Failure> {
        let table = (resize.gpt.table.len() as u64).div_ceil(LOGICAL_SECTOR_BYTES);
        let mut gpt = vec![0; ((resize.gpt.entries_lba + table) * LOGICAL_SECTOR_BYTES) as usize];
        read_fixture_at(file, 0, &mut gpt)?;
        let user_len = u64::from(resize.fat32_expansion.current_data_start_sector);
        let mut user = vec![0; (user_len * LOGICAL_SECTOR_BYTES) as usize];
        read_fixture_at(file, resize.user_offset, &mut user)?;
        Ok(Self {
            gpt,
            user_offset: resize.user_offset,
            user,
        })
    }

    fn sectors(&self) -> u64 {
        (self.gpt.len() + self.user.len()) as u64 / LOGICAL_SECTOR_BYTES
    }

    fn start_lba(&self, capacity: u64) -> Option<u64> {
        capacity.checked_sub(HEADER_FROM_END + self.sectors())
    }

    fn crc(&self) -> u32 {
        let mut hasher = Hasher::new();
        hasher.update(&self.gpt);
        hasher.update(&self.user);
        hasher.finalize()
    }

    /// Replaces whatever part of a device read lies inside the old metadata.
    fn overlay(&self, offset: u64, output: &mut [u8]) {
        for (start, bytes) in [(0, &self.gpt), (self.user_offset, &self.user)] {
            let from = offset.max(start);
            let to = (offset + output.len() as u64).min(start + bytes.len() as u64);
            if from < to {
                output[(from - offset) as usize..(to - offset) as usize]
                    .copy_from_slice(&bytes[(from - start) as usize..(to - start) as usize]);
            }
        }
    }
}

struct Progress {
    moved: usize,
    batch_start: usize,
    batch_crc: u32,
}

fn header_offset(capacity: u64) -> Option<u64> {
    capacity
        .checked_sub(HEADER_FROM_END)?
        .checked_mul(LOGICAL_SECTOR_BYTES)
}

fn seal(sector: &mut [u8; SECTOR]) -> u32 {
    let crc = crc32fast::hash(&sector[..SECTOR - 4]);
    sector[SECTOR - 4..].copy_from_slice(&crc.to_le_bytes());
    crc
}

fn is_sealed(sector: &[u8; SECTOR]) -> bool {
    &sector[..16] == MAGIC
        && crc32fast::hash(&sector[..SECTOR - 4]).to_le_bytes() == sector[SECTOR - 4..]
}

fn fields<const N: usize>(sector: &[u8; SECTOR]) -> [u64; N] {
    std::array::from_fn(|index| {
        let at = 16 + index * 8;
        u64::from_le_bytes(sector[at..at + 8].try_into().expect("fixed field"))
    })
}

fn sealed_sector(values: &[u64]) -> ([u8; SECTOR], u32) {
    let mut sector = [0; SECTOR];
    sector[..16].copy_from_slice(MAGIC);
    for (index, value) in values.iter().enumerate() {
        sector[16 + index * 8..24 + index * 8].copy_from_slice(&value.to_le_bytes());
    }
    let crc = seal(&mut sector);
    (sector, crc)
}

fn write_verified(file: &mut File, offset: u64, bytes: &[u8]) -> Result<(), Failure> {
    write_fixture_at(file, offset, bytes)?;
    let mut actual = vec![0; bytes.len()];
    read_fixture_at(file, offset, &mut actual)?;
    if actual != bytes {
        return Err(Failure::VerificationMismatch);
    }
    Ok(())
}

/// Read-only. Returns a fresh plan, or the continuation of an interrupted one.
pub(super) fn open(
    file: &mut File,
    capacity: u64,
    key: &BisKey,
    batch: usize,
) -> Result<InPlaceState, Failure> {
    if let Some(state) = open_interrupted(file, capacity, key)? {
        return Ok(state);
    }

    let resize = build_fixture_resize_plan(file, capacity, key)?;
    let snapshot = Snapshot::read(file, &resize)?;
    let state = InPlaceState {
        resize,
        moved: 0,
        resuming: false,
        snapshot,
        capacity,
        batch,
        id: 0,
    };
    state.check_space()?;
    Ok(state)
}

fn open_interrupted(
    file: &mut File,
    capacity: u64,
    key: &BisKey,
) -> Result<Option<InPlaceState>, Failure> {
    let Some(offset) = header_offset(capacity) else {
        return Ok(None);
    };
    let mut header = [0; SECTOR];
    read_fixture_at(file, offset, &mut header)?;
    if !is_sealed(&header) {
        return Ok(None);
    }
    let [device, user_offset, gpt_len, user_len, crc, count, batch] = fields(&header);
    if device != capacity {
        return Ok(None);
    }
    let id = crc32fast::hash(&header[..SECTOR - 4]);
    let Some(progress) = read_progress(file, offset, id)? else {
        // Nothing was recorded as moved, and the first batch never overwrites
        // a source, so the old layout is complete. Start from the beginning.
        return Ok(None);
    };

    // The header was written after its snapshot, hence damage is not expected.
    let limit = offset / LOGICAL_SECTOR_BYTES;
    let whole = |length: u64| length > 0 && length % LOGICAL_SECTOR_BYTES == 0;
    if !whole(gpt_len) || !whole(user_len) || batch == 0 {
        return Err(Failure::JournalMismatch);
    }
    let start = gpt_len
        .checked_add(user_len)
        .and_then(|length| limit.checked_sub(length / LOGICAL_SECTOR_BYTES))
        .ok_or(Failure::JournalMismatch)?
        * LOGICAL_SECTOR_BYTES;
    let mut snapshot = Snapshot {
        gpt: vec![0; gpt_len as usize],
        user_offset,
        user: vec![0; user_len as usize],
    };
    read_fixture_at(file, start, &mut snapshot.gpt)?;
    read_fixture_at(file, start + gpt_len, &mut snapshot.user)?;
    if u64::from(snapshot.crc()) != crc {
        return Err(Failure::JournalMismatch);
    }

    // The same planner sees the old metadata, so the plan is the original one.
    let resize = build_resize_plan_with_reader(
        &mut |at, output| {
            read_fixture_at(file, at, output)?;
            snapshot.overlay(at, output);
            Ok(())
        },
        capacity,
        key,
    )?;
    if resize.relocations.len() as u64 != count
        || resize.user_offset != user_offset
        || progress.moved > resize.relocations.len()
        || progress.batch_start >= progress.moved
    {
        return Err(Failure::JournalMismatch);
    }

    let state = InPlaceState {
        resize,
        moved: progress.moved,
        resuming: true,
        snapshot,
        capacity,
        batch: batch as usize,
        id,
    };
    if state.is_committed(file, key)? {
        return Ok(None);
    }
    state.check_evidence(file, key, &progress)?;
    Ok(Some(state))
}

fn read_progress(
    file: &mut File,
    header_offset: u64,
    id: u32,
) -> Result<Option<Progress>, Failure> {
    let mut best: Option<Progress> = None;
    for slot in 1..=PROGRESS_SLOTS {
        let mut sector = [0; SECTOR];
        read_fixture_at(
            file,
            header_offset + slot * LOGICAL_SECTOR_BYTES,
            &mut sector,
        )?;
        let [owner, moved, batch_start, batch_crc] = fields(&sector);
        if is_sealed(&sector)
            && owner == u64::from(id)
            && best.as_ref().is_none_or(|best| moved as usize > best.moved)
        {
            best = Some(Progress {
                moved: moved as usize,
                batch_start: batch_start as usize,
                batch_crc: batch_crc as u32,
            });
        }
    }
    Ok(best)
}

/// Removes a journal that a complete restore of the device makes obsolete.
/// Without this, a later in-place run could meet a journal of other data.
pub(super) fn discard_journal(file: &mut File, capacity: u64) -> Result<(), Failure> {
    let Some(offset) = header_offset(capacity) else {
        return Ok(());
    };
    let mut header = [0; SECTOR];
    read_fixture_at(file, offset, &mut header)?;
    if &header[..16] == MAGIC {
        write_verified(file, offset, &[0; SECTOR])?;
        sync_fixture(file)?;
    }
    Ok(())
}

impl InPlaceState {
    fn shift(&self) -> u64 {
        u64::from(self.resize.fat32_expansion.data_start_shift_sectors)
    }

    /// The journal must lie behind the old `USER` and behind every relocation
    /// target, and one cluster must never overlap its own new position.
    fn check_space(&self) -> Result<(), Failure> {
        let Some(highest) = self.resize.relocations.first() else {
            return Err(Failure::GrowthTooSmall);
        };
        let user_first = self.resize.gpt.user_first_lba;
        let used = (user_first + highest.target_sector + USER_CLUSTER_SECTORS)
            .max(self.resize.gpt.user_last_lba + 1);
        let free = self
            .snapshot
            .start_lba(self.capacity)
            .is_some_and(|start| start >= used);
        let clear_of_gpt =
            self.resize.backup_table_lba > self.capacity - HEADER_FROM_END + PROGRESS_SLOTS;
        if !free || !clear_of_gpt || (1..USER_CLUSTER_SECTORS).contains(&self.shift()) {
            return Err(Failure::GrowthTooSmall);
        }
        Ok(())
    }

    /// End of the batch that starts at `start`. No target inside a batch may
    /// overwrite a source of the same batch: until its progress is durable,
    /// the batch has to be repeatable from intact sources.
    fn batch_end(&self, start: usize) -> usize {
        let moves = &self.resize.relocations;
        if self.shift() == 0 {
            return moves.len();
        }
        let first_source_end = moves[start].source_sector + USER_CLUSTER_SECTORS;
        let limit = moves.len().min(start + self.batch);
        (start + 1..limit)
            .find(|&index| moves[index].target_sector < first_source_end)
            .unwrap_or(limit)
    }

    fn read_cluster(&self, file: &mut File, key: &BisKey, sector: u64) -> Result<Vec<u8>, Failure> {
        let mut cluster = vec![0; self.resize.cluster_byte_len];
        read_user_plain_from_fixture(
            file,
            self.resize.user_offset,
            self.resize.target_user_byte_len,
            key,
            sector * LOGICAL_SECTOR_BYTES,
            &mut cluster,
        )?;
        Ok(cluster)
    }

    fn read_boot(
        &self,
        file: &mut File,
        key: &BisKey,
        offset: u64,
    ) -> Result<[u8; SECTOR], Failure> {
        let mut boot = [0; SECTOR];
        read_user_plain_from_fixture(
            file,
            self.resize.user_offset,
            self.resize.target_user_byte_len,
            key,
            offset,
            &mut boot,
        )?;
        Ok(boot)
    }

    /// The primary boot sector is always written last. Once it is the new one
    /// the console may have used the volume, so nothing may be replayed.
    fn is_committed(&self, file: &mut File, key: &BisKey) -> Result<bool, Failure> {
        Ok(self.read_boot(file, key, 0)? == self.resize.rewritten_boot)
    }

    /// Continuing on a device that was changed since the interruption would
    /// destroy it, so its contents have to match the recorded progress.
    fn check_evidence(
        &self,
        file: &mut File,
        key: &BisKey,
        progress: &Progress,
    ) -> Result<(), Failure> {
        let moves = &self.resize.relocations;
        let mut hasher = Hasher::new();
        for relocation in &moves[progress.batch_start..progress.moved] {
            hasher.update(&self.read_cluster(file, key, relocation.target_sector)?);
        }
        if hasher.finalize() != progress.batch_crc {
            return Err(Failure::JournalMismatch);
        }

        if progress.moved == moves.len() {
            // Metadata may be half written. The primary boot sector is either
            // still the old one or damaged by its own interrupted write.
            let mut old = [0; SECTOR];
            old.copy_from_slice(&self.snapshot.user[..SECTOR]);
            let mut current = [0; SECTOR];
            read_fixture_at(file, self.resize.user_offset, &mut current)?;
            if current != old
                && self.read_boot(file, key, self.resize.backup_boot_offset)?
                    != self.resize.rewritten_boot
            {
                return Err(Failure::JournalMismatch);
            }
            return Ok(());
        }

        // During relocation no metadata has been touched yet.
        let current = Snapshot::read(file, &self.resize)?;
        if current.gpt != self.snapshot.gpt || current.user != self.snapshot.user {
            return Err(Failure::JournalMismatch);
        }
        // Old positions that nothing could have overwritten still hold the
        // same data, unless the console has written to the volume meanwhile.
        if self.shift() != 0 {
            let lowest_target = moves[self.batch_end(progress.moved) - 1].target_sector;
            for relocation in moves[..progress.moved]
                .iter()
                .rev()
                .take_while(|item| item.source_sector + USER_CLUSTER_SECTORS <= lowest_target)
            {
                if self.read_cluster(file, key, relocation.source_sector)?
                    != self.read_cluster(file, key, relocation.target_sector)?
                {
                    return Err(Failure::JournalMismatch);
                }
            }
        }
        Ok(())
    }

    fn create_journal(&mut self, file: &mut File) -> Result<(), Failure> {
        let offset = header_offset(self.capacity).ok_or(Failure::GrowthTooSmall)?;
        let start = self
            .snapshot
            .start_lba(self.capacity)
            .ok_or(Failure::GrowthTooSmall)?
            * LOGICAL_SECTOR_BYTES;
        // Header last: a valid one guarantees a durable snapshot and no stale
        // progress.
        write_verified(file, offset, &[0; SECTOR * (1 + PROGRESS_SLOTS as usize)])?;
        sync_fixture(file)?;
        write_verified(file, start, &self.snapshot.gpt)?;
        write_verified(
            file,
            start + self.snapshot.gpt.len() as u64,
            &self.snapshot.user,
        )?;
        sync_fixture(file)?;
        let (header, id) = sealed_sector(&[
            self.capacity,
            self.snapshot.user_offset,
            self.snapshot.gpt.len() as u64,
            self.snapshot.user.len() as u64,
            u64::from(self.snapshot.crc()),
            self.resize.relocations.len() as u64,
            self.batch as u64,
        ]);
        write_verified(file, offset, &header)?;
        sync_fixture(file)?;
        self.id = id;
        Ok(())
    }

    /// Moves one batch and records it. Both steps are durable on return.
    fn move_batch(&mut self, file: &mut File, key: &BisKey) -> Result<(), Failure> {
        let start = self.moved;
        let end = self.batch_end(start);
        let mut hasher = Hasher::new();
        for relocation in &self.resize.relocations[start..end] {
            let cluster = self.read_cluster(file, key, relocation.source_sector)?;
            hasher.update(&cluster);
            if relocation.source_sector == relocation.target_sector {
                continue;
            }
            write_user_plain_to_fixture(
                file,
                self.resize.user_offset,
                self.resize.target_user_byte_len,
                key,
                relocation.target_sector * LOGICAL_SECTOR_BYTES,
                &cluster,
            )?;
            if self.read_cluster(file, key, relocation.target_sector)? != cluster {
                return Err(Failure::VerificationMismatch);
            }
        }
        sync_fixture(file)?;

        let (sector, _) = sealed_sector(&[
            u64::from(self.id),
            end as u64,
            start as u64,
            u64::from(hasher.finalize()),
        ]);
        let mut slot_moved = [0_u64; PROGRESS_SLOTS as usize];
        let header = header_offset(self.capacity).ok_or(Failure::GrowthTooSmall)?;
        for (index, moved) in slot_moved.iter_mut().enumerate() {
            let mut current = [0; SECTOR];
            read_fixture_at(
                file,
                header + (index as u64 + 1) * LOGICAL_SECTOR_BYTES,
                &mut current,
            )?;
            if is_sealed(&current) {
                [_, *moved] = fields(&current);
            }
        }
        // Overwrite the older record; the newer one survives a torn write.
        let slot = u64::from(slot_moved[0] > slot_moved[1]) + 1;
        write_verified(file, header + slot * LOGICAL_SECTOR_BYTES, &sector)?;
        sync_fixture(file)?;
        self.moved = end;
        Ok(())
    }

    /// Runs or continues the expansion. A cancellation or an error leaves a
    /// journal, and the next in-place run continues from it.
    pub(super) fn run(
        &mut self,
        file: &mut File,
        key: &BisKey,
        observer: &mut impl RestoreDeviceObserver,
    ) -> Result<RestoreDeviceReport, RestoreDeviceError> {
        let cluster = self.resize.cluster_byte_len as u64;
        let total = self.resize.relocations.len() as u64 * cluster;
        let mut proceed = observer.on_progress(RestoreDeviceProgress {
            phase: RestoreDevicePhase::RelocatingUser,
            processed_bytes: self.moved as u64 * cluster,
            total_bytes: total,
        });
        if proceed && !self.resuming {
            self.create_journal(file).map_err(device_error)?;
        }
        while proceed && self.moved < self.resize.relocations.len() {
            self.move_batch(file, key).map_err(device_error)?;
            proceed = observer.on_progress(RestoreDeviceProgress {
                phase: RestoreDevicePhase::RelocatingUser,
                processed_bytes: self.moved as u64 * cluster,
                total_bytes: total,
            });
        }
        if !proceed {
            return Ok(cancelled_device_report(
                RestoreDevicePhase::RelocatingUser,
                self.moved as u64 * cluster,
                0,
            ));
        }

        let report = commit_device_resize_metadata(file, &self.resize, key, 0, observer)?;
        if report.status == RestoreDeviceStatus::Completed {
            // The new primary boot sector already disables the journal, so a
            // failure here does not turn a verified result into an error.
            let _ = discard_journal(file, self.capacity);
        }
        Ok(report)
    }
}

fn device_error(error: Failure) -> RestoreDeviceError {
    match error {
        Failure::VerificationMismatch => RestoreDeviceError::ResizeVerificationFailed,
        _ => RestoreDeviceError::ResizeWriteFailed,
    }
}

#[cfg(test)]
mod tests;
