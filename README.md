# NANDuNX

NANDuNX helps restore your own Nintendo Switch NAND backup to a larger storage device and automatically expand the `USER` partition while preserving its data. The Linux edition runs locally as a desktop app or a Web UI. A Windows desktop build is also available; broader hardware validation and release packaging remain in progress.

## Why NANDuNX

[NxNandManager](https://github.com/eliboa/NxNandManager) inspired this project. NANDuNX focuses on making one of its tasks easier: restoring a backup to a larger device and using the extra space for `USER` without formatting that partition. NANDuNX calculates the target size, shows an operation plan and read-only checks before writing, and reports progress. It can also expand `USER` on a device that already contains the backup.

## Operations

- **RAWNAND restore:** copies a backup to the selected device. No keyset is needed.
- **Restore and expand `USER`:** restores a backup and uses the additional device capacity. Requires BIS Key 2 from your own keyset.
- **Expand `USER` in place:** works on an existing device and requires a separate, retained backup and BIS Key 2. If it is interrupted, check the same device again and NANDuNX continues where it stopped. Do not start the console with that storage before it finishes.

NANDuNX accepts a single RAWNAND file or a split backup. It also recognizes an explicit FULL NAND image containing BOOT0, BOOT1, then RAWNAND. NANDuNX does not write BOOT0 or BOOT1 to the device; restore them separately with Hekate when needed.

Windows restore and restore+expand accept an uninitialized target without GPT; do not initialize or format it first. The backup supplies the partition layout. The adapter must still expose a PnP identity and serial number, and Windows must report a readable basic disk layout. In-place expansion requires valid GPT and USER data already on the target.

## Before writing

1. Keep an independent backup and check that you selected the intended device. Writing replaces its existing contents.
2. Select the operation, backup file or parts, and the whole target device. Select your keyset for either expansion mode.
3. Select **Check**. NANDuNX reads the partition layout, source, target, and device availability without writing, then shows what will change.
4. Type the full target-device path to confirm the write. NANDuNX repeats its checks immediately before starting.
5. Watch progress and leave the device connected until the operation ends. **Stop** takes effect at a safe boundary before the final metadata commit. A stopped restore has to be repeated; a stopped in-place expansion can be continued.

The interface defaults to English and includes Polish as a selectable, remembered language. Its translations are isolated from write logic so additional languages can be added without changing the NAND workflow. The three screens are **Set up**, **Review**, and **Write**; the light or dark appearance follows the system. Use your retained backup for recovery. Check the resulting data on the console after completion.

## Editions and installation

- **Linux desktop:** install the `.deb` package from a project release. The operating system must grant access to the block device; NANDuNX does not run `sudo`.
- **Linux headless:** a local Web UI can run as a systemd service. It listens only on `127.0.0.1:4321`. Use an SSH tunnel from another computer. See [development and source-build instructions](docs/DEVELOPMENT.md).
- **Docker / TrueNAS SCALE:** follow the [deployment guide](docs/DOCKER.md). Its configuration passes through exactly one whole target device.
- **Windows desktop preview:** tagged releases include an unsigned NSIS `.exe` installer with the same three operations and administrator access through UAC. Use it only with an independent backup and a device you are authorized to modify. Broader reader, recovery, signing, and hardware validation remain open; see the [roadmap](ROADMAP.md) and [Windows test report](docs/W6-RAPORT.md).

The Web UI uploads selected files to a private session directory on the machine running NANDuNX. The desktop edition uses files in their existing locations. Do not put backups or keysets in the project directory, and use only data and devices you are authorized to access.

Windows release builds open only the GUI, without an additional console window. Debug builds retain the console for development diagnostics.

## License and further information

NANDuNX is available under **GNU GPL version 3 or later**; see [LICENSE](LICENSE).

The [roadmap](ROADMAP.md) tracks current status and support limits. Technical assumptions and limitations are in [docs/ZAŁOŻENIA.md](docs/ZAŁOŻENIA.md).
