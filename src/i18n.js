export const DEFAULT_LOCALE = 'en';
const STORAGE_KEY = 'nandunx.locale';

export const locales = {
  en: { label: 'English', short: 'EN', intl: 'en-US' },
  pl: { label: 'Polski', short: 'PL', intl: 'pl-PL' },
};

const en = {
  language: 'Language',
  steps: { label: 'Steps', setup: 'Set up', review: 'Review', write: 'Write' },
  window: { minimize: 'Minimize', maximize: 'Maximize or restore', close: 'Close', locked: 'You can close the window when writing ends' },
  editions: { windows: 'Windows', linux: 'Linux', docker: 'Docker', web: 'Web' },

  mode: {
    restore: 'Restore',
    restore_and_expand_user: 'Restore and expand',
    expand_user_in_place: 'Expand only',
    restoreHint: 'Writes the backup to the device. USER keeps its size.',
    restore_and_expand_userHint: 'Writes the backup and gives USER all the extra space.',
    expand_user_in_placeHint: 'The backup is already on the device. USER takes the free space, your data stays.',
  },

  setup: {
    title: 'What do you want to do?',
    files: 'Files',
    device: 'Device',
    backup: 'NAND backup',
    backupHintDesktop: 'RAWNAND or FULL NAND. For a split backup, pick the first part.',
    backupHintWeb: 'RAWNAND or FULL NAND. For a split backup, select all parts.',
    keyset: 'Console keys',
    keysetHint: 'prod.keys from the same console',
    keysetHintOptional: 'Optional. Checks that prod.keys matches the backup.',
    bootToggle: 'Check BOOT0 and BOOT1 files too',
    bootHint: 'The files are only checked. NANDuNX does not write them.',
    choose: 'Choose',
    change: 'Change',
    remove: 'Remove {name}',
    parts: '{count} parts',
    uploading: 'Uploading {received} of {total}',
    uploadingPart: 'part {part} of {parts}',
    privacy: 'Files stay on the machine running NANDuNX and are deleted when it stops.',
    refresh: 'Refresh',
    loading: 'Looking for devices…',
    noDevices: 'No devices found. Connect the storage and refresh.',
    readOnly: 'read-only',
    removable: 'removable',
    missing: 'Still needed: {items}',
    missingBackup: 'backup',
    missingKeyset: 'keys',
    missingDevice: 'device',
    missingBoot: 'the second BOOT file',
    waitUpload: 'Wait for the upload to finish.',
    readOnlyNote: 'Checking does not write anything.',
    check: 'Check',
    checking: 'Checking…',
  },

  map: {
    system: 'System', user: 'USER', gained: 'Added to USER', free: 'Unused',
  },

  review: {
    title: { restore: 'Ready to restore', restore_and_expand_user: 'Ready to restore and expand', expand_user_in_place: 'Ready to expand', resume: 'Ready to continue' },
    userGrows: 'USER grows from {from} to {to}.',
    userStays: 'USER stays at {size}.',
    overwrite: 'Everything on {device} will be erased.',
    keepBackup: 'Your data stays in place. Keep a separate backup until you have checked the result.',
    resume: 'An earlier expansion of this device was interrupted. {done} of {total} data blocks are already moved, the rest will follow.',
    boot: 'BOOT0 and BOOT1 are not written. If this storage is new, restore them in Hekate afterwards.',
    confirm: 'Type {path} to confirm',
    back: 'Back',
    start: { restore: 'Erase and restore', restore_and_expand_user: 'Erase, restore and expand', expand_user_in_place: 'Expand USER', resume: 'Continue expanding' },
    starting: 'Checking once more…',
    details: 'Technical details',
  },

  detail: {
    device: 'Device', format: 'Backup format', image: 'RAWNAND size', parts: 'Backup parts', gpt: 'Backup GPT', partitions: 'Partitions',
    boot: 'BOOT0 / BOOT1', bootSource: { absent: 'not included', embedded: 'in the backup', supplied: 'separate file, valid' },
    user: 'USER range', keys: 'Keys', keysValid: 'match USER', keysNotChecked: 'not checked',
    clusters: 'USER clusters', clustersValue: '{allocated} used · {free} free · {bad} bad',
    chains: 'File chains', fat: 'FAT size', fatValue: '{from} → {to} sectors', shift: 'Data shift', sectors: '{count} sectors', moved: 'Clusters to move',
  },

  run: {
    step: { copy: 'Copy the backup', verify: 'Verify the copy', move: 'Move USER data', finish: 'Write the new layout', finishPlain: 'Write the partition table', check: 'Check the result' },
    amount: '{done} of {total}',
    minutes: 'about {count} min left',
    seconds: 'less than a minute left',
    keepConnected: 'Keep the device connected.',
    cancel: 'Stop',
    stopping: 'Stopping…',
    stopTitle: 'Stop writing?',
    stopRestore: 'The device will be left with an incomplete copy. You will have to restore it again.',
    stopInPlace: 'You can continue later. Until then, do not start the console with this storage.',
    stopConfirm: 'Stop writing',
    stopDismiss: 'Keep going',
    reconnecting: 'No answer about the progress. Trying again…',
  },

  done: {
    title: { restore: 'Backup restored', restore_and_expand_user: 'Backup restored, USER expanded', expand_user_in_place: 'USER expanded' },
    verified: '{size} written and verified.',
    size: 'USER now has {size}.',
    bootNext: 'If this storage is new, restore BOOT0 and BOOT1 in Hekate before the first start.',
    keepBackup: 'Start the console and check your data before you delete the backup.',
    cancelled: 'Stopped',
    failed: 'Writing failed',
    againRestore: 'The device holds an incomplete copy. Restore it again before using it.',
    againInPlace: 'Do not start the console with this storage yet. Check this device again and NANDuNX will continue where it stopped.',
    again: 'Check again',
    fresh: 'New operation',
  },

  log: {
    title: 'Session log', close: 'Close', empty: 'Nothing has happened yet.',
    checkStarted: 'Check started', checkPassed: 'Check passed', checkFailed: 'Check failed',
    startRequested: 'Write requested', started: 'Writing started', startFailed: 'Writing did not start',
    cancelRequested: 'Stop requested', cancelled: 'Stopped', completed: 'Finished and verified', failed: 'Writing failed',
    engine: 'engine {version}',
  },

  phase: {
    copying_payload: 'Copying the backup', verifying_payload: 'Verifying the copy', committing_primary_metadata: 'Writing the primary GPT', verifying_primary_metadata: 'Verifying the primary GPT',
    relocating_user: 'Moving USER data', writing_fat_mirrors: 'Writing both FAT copies', committing_backup_gpt: 'Writing the backup GPT', committing_primary_gpt: 'Writing the primary GPT',
    committing_backup_boot_sector: 'Writing the backup boot sector', committing_primary_boot_sector: 'Writing the primary boot sector', verifying_expanded_user: 'Checking the expanded USER',
  },

  errors: {
    offline: 'NANDuNX is not responding. Check that it is still running.',
    request: 'The request failed.',
    upload: 'The upload failed. Select the files again.',
    uploadInterrupted: 'The upload was interrupted. Select the files again.',
  },
};

const pl = {
  language: 'Język',
  steps: { label: 'Kroki', setup: 'Ustawienia', review: 'Sprawdzenie', write: 'Zapis' },
  window: { minimize: 'Minimalizuj', maximize: 'Maksymalizuj lub przywróć', close: 'Zamknij', locked: 'Okno można zamknąć po zakończeniu zapisu' },
  editions: { windows: 'Windows', linux: 'Linux', docker: 'Docker', web: 'Web' },

  mode: {
    restore: 'Przywróć',
    restore_and_expand_user: 'Przywróć i powiększ',
    expand_user_in_place: 'Tylko powiększ',
    restoreHint: 'Zapisuje backup na urządzeniu. Rozmiar USER się nie zmienia.',
    restore_and_expand_userHint: 'Zapisuje backup i oddaje USER całe dodatkowe miejsce.',
    expand_user_in_placeHint: 'Backup jest już na urządzeniu. USER zajmie wolne miejsce, a dane zostaną.',
  },

  setup: {
    title: 'Co chcesz zrobić?',
    files: 'Pliki',
    device: 'Urządzenie',
    backup: 'Backup NAND',
    backupHintDesktop: 'RAWNAND lub FULL NAND. Jeśli jest podzielony, wskaż pierwszą część.',
    backupHintWeb: 'RAWNAND lub FULL NAND. Jeśli jest podzielony, zaznacz wszystkie części.',
    keyset: 'Klucze konsoli',
    keysetHint: 'prod.keys z tej samej konsoli',
    keysetHintOptional: 'Opcjonalnie. Sprawdza, czy prod.keys pasuje do backupu.',
    bootToggle: 'Sprawdź też pliki BOOT0 i BOOT1',
    bootHint: 'Pliki są tylko sprawdzane. NANDuNX ich nie zapisuje.',
    choose: 'Wybierz',
    change: 'Zmień',
    remove: 'Usuń {name}',
    parts: 'części: {count}',
    uploading: 'Przesyłanie: {received} z {total}',
    uploadingPart: 'część {part} z {parts}',
    privacy: 'Pliki zostają na komputerze z NANDuNX i znikają po jego zatrzymaniu.',
    refresh: 'Odśwież',
    loading: 'Szukam urządzeń…',
    noDevices: 'Brak urządzeń. Podłącz pamięć i odśwież listę.',
    readOnly: 'tylko do odczytu',
    removable: 'wymienne',
    missing: 'Brakuje: {items}',
    missingBackup: 'backup',
    missingKeyset: 'klucze',
    missingDevice: 'urządzenie',
    missingBoot: 'drugi plik BOOT',
    waitUpload: 'Poczekaj na koniec przesyłania.',
    readOnlyNote: 'Sprawdzanie niczego nie zapisuje.',
    check: 'Sprawdź',
    checking: 'Sprawdzam…',
  },

  map: {
    system: 'System', user: 'USER', gained: 'Dodane do USER', free: 'Nieużywane',
  },

  review: {
    title: { restore: 'Można przywracać', restore_and_expand_user: 'Można przywracać i powiększać', expand_user_in_place: 'Można powiększać', resume: 'Można dokończyć' },
    userGrows: 'USER urośnie z {from} do {to}.',
    userStays: 'USER zachowa rozmiar {size}.',
    overwrite: 'Cała zawartość {device} zostanie skasowana.',
    keepBackup: 'Dane zostają na miejscu. Zachowaj osobny backup, dopóki nie sprawdzisz wyniku.',
    resume: 'Poprzednie powiększanie tego urządzenia zostało przerwane. Przeniesiono już {done} z {total} bloków danych, reszta zostanie dokończona.',
    boot: 'BOOT0 i BOOT1 nie są zapisywane. Jeśli to nowa pamięć, przywróć je potem w Hekate.',
    confirm: 'Wpisz {path}, aby potwierdzić',
    back: 'Wróć',
    start: { restore: 'Skasuj i przywróć', restore_and_expand_user: 'Skasuj, przywróć i powiększ', expand_user_in_place: 'Powiększ USER', resume: 'Dokończ powiększanie' },
    starting: 'Sprawdzam jeszcze raz…',
    details: 'Szczegóły techniczne',
  },

  detail: {
    device: 'Urządzenie', format: 'Format backupu', image: 'Rozmiar RAWNAND', parts: 'Części backupu', gpt: 'Zapasowy GPT', partitions: 'Partycje',
    boot: 'BOOT0 / BOOT1', bootSource: { absent: 'brak', embedded: 'w backupie', supplied: 'osobny plik, poprawny' },
    user: 'Zakres USER', keys: 'Klucze', keysValid: 'pasują do USER', keysNotChecked: 'niesprawdzone',
    clusters: 'Klastry USER', clustersValue: 'zajęte: {allocated} · wolne: {free} · uszkodzone: {bad}',
    chains: 'Łańcuchy plików', fat: 'Rozmiar FAT', fatValue: 'sektory: {from} → {to}', shift: 'Przesunięcie danych', sectors: 'sektory: {count}', moved: 'Klastry do przeniesienia',
  },

  run: {
    step: { copy: 'Kopiowanie backupu', verify: 'Weryfikacja kopii', move: 'Przenoszenie danych USER', finish: 'Zapis nowego układu', finishPlain: 'Zapis tablicy partycji', check: 'Sprawdzenie wyniku' },
    amount: '{done} z {total}',
    minutes: 'zostało około {count} min',
    seconds: 'została niecała minuta',
    keepConnected: 'Nie odłączaj urządzenia.',
    cancel: 'Przerwij',
    stopping: 'Przerywam…',
    stopTitle: 'Przerwać zapis?',
    stopRestore: 'Na urządzeniu zostanie niepełna kopia. Trzeba będzie przywrócić backup od nowa.',
    stopInPlace: 'Możesz dokończyć później. Do tego czasu nie uruchamiaj konsoli z tą pamięcią.',
    stopConfirm: 'Przerwij zapis',
    stopDismiss: 'Kontynuuj',
    reconnecting: 'Brak odpowiedzi o postępie. Próbuję ponownie…',
  },

  done: {
    title: { restore: 'Backup przywrócony', restore_and_expand_user: 'Backup przywrócony, USER powiększony', expand_user_in_place: 'USER powiększony' },
    verified: 'Zapisano i zweryfikowano {size}.',
    size: 'USER ma teraz {size}.',
    bootNext: 'Jeśli to nowa pamięć, przed pierwszym uruchomieniem przywróć BOOT0 i BOOT1 w Hekate.',
    keepBackup: 'Uruchom konsolę i sprawdź dane, zanim usuniesz backup.',
    cancelled: 'Przerwano',
    failed: 'Zapis nie powiódł się',
    againRestore: 'Na urządzeniu jest niepełna kopia. Przed użyciem przywróć backup jeszcze raz.',
    againInPlace: 'Nie uruchamiaj jeszcze konsoli z tą pamięcią. Sprawdź urządzenie ponownie, a NANDuNX dokończy od miejsca przerwania.',
    again: 'Sprawdź ponownie',
    fresh: 'Nowa operacja',
  },

  log: {
    title: 'Dziennik sesji', close: 'Zamknij', empty: 'Jeszcze nic się nie wydarzyło.',
    checkStarted: 'Rozpoczęto sprawdzanie', checkPassed: 'Sprawdzanie zakończone pomyślnie', checkFailed: 'Sprawdzanie nie powiodło się',
    startRequested: 'Zlecono zapis', started: 'Rozpoczęto zapis', startFailed: 'Zapis się nie rozpoczął',
    cancelRequested: 'Zlecono przerwanie', cancelled: 'Przerwano', completed: 'Zakończono i zweryfikowano', failed: 'Zapis nie powiódł się',
    engine: 'silnik {version}',
  },

  phase: {
    copying_payload: 'Kopiowanie backupu', verifying_payload: 'Weryfikacja kopii', committing_primary_metadata: 'Zapis głównego GPT', verifying_primary_metadata: 'Weryfikacja głównego GPT',
    relocating_user: 'Przenoszenie danych USER', writing_fat_mirrors: 'Zapis obu kopii FAT', committing_backup_gpt: 'Zapis zapasowego GPT', committing_primary_gpt: 'Zapis głównego GPT',
    committing_backup_boot_sector: 'Zapis zapasowego boot sectora', committing_primary_boot_sector: 'Zapis głównego boot sectora', verifying_expanded_user: 'Sprawdzanie powiększonego USER',
  },

  errors: {
    offline: 'NANDuNX nie odpowiada. Sprawdź, czy nadal działa.',
    request: 'Żądanie nie powiodło się.',
    upload: 'Przesyłanie nie powiodło się. Wybierz pliki ponownie.',
    uploadInterrupted: 'Przesyłanie zostało przerwane. Wybierz pliki ponownie.',
  },
};

const catalogs = { en, pl };
const lookup = (catalog, key) => key.split('.').reduce((value, part) => value?.[part], catalog);

export function translate(locale, key, values = {}) {
  const message = lookup(catalogs[locale], key) ?? lookup(en, key) ?? key;
  return message.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? match);
}

export function initialLocale() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return locales[stored] ? stored : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function rememberLocale(locale) {
  try { window.localStorage.setItem(STORAGE_KEY, locale); } catch { /* Storage is optional. */ }
}
