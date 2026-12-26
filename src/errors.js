// The engine reports sanitized messages, mostly in Polish. This table translates them
// and replaces internal vocabulary with words used in the interface. Each row:
// engine message, English text, optional clearer Polish text. An unknown
// message is shown as received, never dropped.

const messages = [
  // Files
  ['Backup musi być zwykłym plikiem.', 'The backup has to be a regular file.'],
  ['Backup nie jest dostępny w tej sesji.', 'The backup is no longer available. Select it again.', 'Backup nie jest już dostępny. Wybierz go ponownie.'],
  ['Backup dzielony ma brakującą część.', 'A part of the split backup is missing.', 'Brakuje jednej z części backupu.'],
  ['Backup BOOT0 lub BOOT1 nie jest dostępny w tej sesji.', 'The BOOT0 or BOOT1 file is no longer available. Select it again.', 'Plik BOOT0 lub BOOT1 nie jest już dostępny. Wybierz go ponownie.'],
  ['BOOT0 nie jest dostępny w tej sesji.', 'The BOOT0 file is no longer available. Select it again.', 'Plik BOOT0 nie jest już dostępny. Wybierz go ponownie.'],
  ['BOOT1 nie jest dostępny w tej sesji.', 'The BOOT1 file is no longer available. Select it again.', 'Plik BOOT1 nie jest już dostępny. Wybierz go ponownie.'],
  ['BOOT0 i BOOT1 muszą być podane jako komplet.', 'Add both BOOT0 and BOOT1, or neither.', 'Dodaj oba pliki, BOOT0 i BOOT1, albo żadnego.'],
  ['BOOT0 i BOOT1 muszą mieć dokładnie po 4 MiB.', 'BOOT0 and BOOT1 have to be exactly 4 MiB each.'],
  ['Obraz FULL NAND zawiera już BOOT0 i BOOT1; nie dodawaj ich osobno.', 'A FULL NAND image already contains BOOT0 and BOOT1. Remove the separate files.', 'Obraz FULL NAND zawiera już BOOT0 i BOOT1. Usuń osobne pliki.'],
  ['Nie można odczytać obrazu.', 'The backup could not be read.', 'Nie udało się odczytać backupu.'],
  ['Obraz jest za mały, aby zawierać GPT.', 'This file is too small to be a NAND backup.', 'Ten plik jest za mały na backup NAND.'],
  ['W GPT nie znaleziono partycji USER.', 'No USER partition was found.', 'Nie znaleziono partycji USER.'],
  ['Wybierz niepusty, zwykły plik.', 'Select a regular file that is not empty.', 'Wybierz zwykły plik, który nie jest pusty.'],
  ['Wybrany plik jest pusty.', 'The selected file is empty.'],
  ['Wybrany plik nie jest już dostępny.', 'The selected file is no longer available. Select it again.', 'Wybrany plik nie jest już dostępny. Wybierz go ponownie.'],
  ['Wybrany plik BOOT0 nie jest już dostępny.', 'The BOOT0 file is no longer available. Select it again.'],
  ['Wybrany plik BOOT1 nie jest już dostępny.', 'The BOOT1 file is no longer available. Select it again.'],
  ['Plik nie jest już dostępny w tej sesji.', 'The file is no longer available. Select it again.', 'Plik nie jest już dostępny. Wybierz go ponownie.'],
  ['Plik przekracza limit 1 TiB.', 'The file is larger than 1 TiB.', 'Plik jest większy niż 1 TiB.'],
  ['Nie można odczytać wybranego pliku.', 'The selected file could not be read.'],
  ['Nie można odczytać wyboru plików.', 'The selected files could not be read. Select them again.', 'Nie udało się odczytać wybranych plików. Wybierz je ponownie.'],
  ['Nie można zapisać wyboru pliku.', 'The file could not be selected.', 'Nie udało się wybrać pliku.'],
  ['Nieprawidłowy wybór backupu.', 'Select the backup again.', 'Wybierz backup ponownie.'],
  ['Nieprawidłowy wybór keysetu.', 'Select the keys file again.', 'Wybierz plik z kluczami ponownie.'],
  ['Nieprawidłowy wybór BOOT0.', 'Select the BOOT0 file again.', 'Wybierz plik BOOT0 ponownie.'],
  ['Nieprawidłowy wybór BOOT1.', 'Select the BOOT1 file again.', 'Wybierz plik BOOT1 ponownie.'],

  // Keys
  ['Keyset nie jest dostępny w tej sesji.', 'The keys file is no longer available. Select it again.', 'Plik z kluczami nie jest już dostępny. Wybierz go ponownie.'],
  ['Keyset nie pasuje do USER albo boot sector FAT32 jest nieprawidłowy.', 'The keys do not match this USER partition, or its first sector is damaged.', 'Klucze nie pasują do tej partycji USER albo jej pierwszy sektor jest uszkodzony.'],
  ['Keyset nie przeszedł ponownej walidacji.', 'The keys file is not valid.', 'Plik z kluczami jest nieprawidłowy.'],
  ['Keyset nie przeszedł walidacji.', 'The keys file is not valid.', 'Plik z kluczami jest nieprawidłowy.'],
  ['Keyset nie zawiera BIS Key 2 wymaganego dla USER.', 'The keys file has no BIS key 2, which USER needs.', 'W pliku z kluczami brakuje BIS key 2, potrzebnego do USER.'],
  ['Keyset nie zawiera pełnego BIS Key 2 wymaganego dla USER.', 'The keys file has no complete BIS key 2, which USER needs.', 'W pliku z kluczami brakuje pełnego BIS key 2, potrzebnego do USER.'],
  ['Keyset powtarza część klucza BIS.', 'The keys file contains the same BIS key twice.', 'Plik z kluczami zawiera powtórzony klucz BIS.'],
  ['Keyset przekracza bezpieczny limit rozmiaru.', 'This file is too large to be a keys file.', 'Ten plik jest za duży na plik z kluczami.'],
  ['Keyset przekracza limit 1 MiB.', 'This file is too large to be a keys file.', 'Ten plik jest za duży na plik z kluczami.'],
  ['Keyset zawiera niepełny klucz BIS.', 'The keys file contains an incomplete BIS key.', 'Plik z kluczami zawiera niepełny klucz BIS.'],
  ['Keyset zawiera nieprawidłowy klucz BIS.', 'The keys file contains an invalid BIS key.', 'Plik z kluczami zawiera nieprawidłowy klucz BIS.'],
  ['Rozszerzenie USER wymaga keysetu w bieżącej sesji.', 'Expanding USER needs the keys file.', 'Do powiększenia USER potrzebny jest plik z kluczami.'],

  // Device
  ['Celem musi być główne fizyczne urządzenie blokowe.', 'Select a whole physical device, not a partition.', 'Wybierz całe urządzenie, a nie partycję.'],
  ['Docelowy nośnik jest mniejszy niż obraz backupu.', 'The device is smaller than the backup.', 'Urządzenie jest mniejsze niż backup.'],
  ['Docelowy nośnik nie daje dodatkowej przestrzeni dla USER.', 'The device has no extra space for USER.', 'Na urządzeniu nie ma dodatkowego miejsca dla USER.'],
  ['Docelowy nośnik nie pozostawia miejsca dla USER i zapasowego GPT.', 'The device is too small for USER and the backup partition table.', 'Na urządzeniu brakuje miejsca na USER i zapasową tablicę partycji.'],
  ['Nie można odczytać wyboru urządzenia.', 'Select the device again.', 'Wybierz urządzenie ponownie.'],
  ['Nie można otworzyć urządzenia do rozszerzenia USER.', 'The device could not be opened. Check access rights and close programs that use it.', 'Nie udało się otworzyć urządzenia. Sprawdź uprawnienia i zamknij programy, które z niego korzystają.'],
  ['Nie można otworzyć urządzenia docelowego do zapisu.', 'The device could not be opened for writing. Check access rights and close programs that use it.', 'Nie udało się otworzyć urządzenia do zapisu. Sprawdź uprawnienia i zamknij programy, które z niego korzystają.'],
  ['Nie można uzyskać wyłącznej blokady urządzenia.', 'Another program is using the device. Close it and try again.', 'Z urządzenia korzysta inny program. Zamknij go i spróbuj ponownie.'],
  ['Nie można zapisać listy urządzeń.', 'The device list could not be loaded.', 'Nie udało się wczytać listy urządzeń.'],
  ['Nie udało się odczytać listy urządzeń blokowych.', 'The device list could not be loaded.', 'Nie udało się wczytać listy urządzeń.'],
  ['Odśwież listę urządzeń i wybierz cel ponownie.', 'Refresh the device list and select the device again.', 'Odśwież listę i wybierz urządzenie ponownie.'],
  ['Parametry wybranego urządzenia zmieniły się od czasu preflightu.', 'The device changed after the check. Check again.', 'Urządzenie zmieniło się od sprawdzenia. Sprawdź je ponownie.'],
  ['Plan celu zmienił się od wyboru urządzenia.', 'The device changed after the check. Check again.', 'Urządzenie zmieniło się od sprawdzenia. Sprawdź je ponownie.'],
  ['Urządzenie docelowe zmieniło się od czasu potwierdzenia.', 'The device changed after the check. Check again.', 'Urządzenie zmieniło się od sprawdzenia. Sprawdź je ponownie.'],
  ['Urządzenie zmieniło się od czasu preflightu.', 'The device changed after the check. Check again.', 'Urządzenie zmieniło się od sprawdzenia. Sprawdź je ponownie.'],
  ['Potwierdzenie musi być dokładną, pełną ścieżką urządzenia.', 'Type the full device path exactly as shown.', 'Przepisz pełną ścieżkę urządzenia dokładnie tak, jak jest pokazana.'],
  ['Wpisz pełną ścieżkę urządzenia do potwierdzenia.', 'Type the full device path exactly as shown.', 'Przepisz pełną ścieżkę urządzenia dokładnie tak, jak jest pokazana.'],
  ['Urządzenie docelowe jest za małe.', 'The device is too small.', 'Urządzenie jest za małe.'],
  ['Wybrane urządzenie jest tylko do odczytu.', 'The device is read-only.', 'Urządzenie jest tylko do odczytu.'],
  ['Wybrane urządzenie lub jego partycja jest zamontowane.', 'The device or one of its partitions is mounted. Unmount it and try again.', 'Urządzenie lub jego partycja jest zamontowana. Odmontuj ją i spróbuj ponownie.'],
  ['Wybrane urządzenie nie jest dostępne.', 'The device is not connected. Refresh the list.', 'Urządzenie nie jest podłączone. Odśwież listę.'],
  ['Zapis na urządzeniu nie jest obsługiwany na tej platformie.', 'Writing to devices is not supported on this system.', 'Zapis na urządzeniach nie jest obsługiwany w tym systemie.'],
  ['Źródło backupu i cel wskazują to samo urządzenie.', 'The backup is stored on the selected device. Copy it elsewhere first.', 'Backup leży na wybranym urządzeniu. Najpierw skopiuj go w inne miejsce.'],
  ['Źródło backupu i urządzenie docelowe są takie same.', 'The backup is stored on the selected device. Copy it elsewhere first.', 'Backup leży na wybranym urządzeniu. Najpierw skopiuj go w inne miejsce.'],

  // Windows device protection reports in English
  ['Could not read the complete Windows disk and volume map.', 'Windows did not return a complete list of disks and volumes. Refresh and try again.', 'Windows nie zwrócił pełnej listy dysków i woluminów. Odśwież listę i spróbuj ponownie.'],
  ['The disk does not have an unambiguous hardware identity.', 'The adapter does not give this disk a unique serial number, so it cannot be used safely.', 'Przejściówka nie podaje unikalnego numeru seryjnego dysku, więc nie da się go bezpiecznie użyć.'],
  ['The disk changed after it was selected from the list.', 'The device changed. Refresh the list and select it again.', 'Urządzenie się zmieniło. Odśwież listę i wybierz je ponownie.'],
  ['The disk does not have supported 512/512e geometry.', 'Only disks with 512-byte sectors are supported.', 'Obsługiwane są tylko dyski z sektorami 512 bajtów.'],
  ['The disk has an unsupported LDM, RAID, or Storage Spaces layout.', 'Dynamic disks, RAID and Storage Spaces are not supported.', 'Dyski dynamiczne, RAID i Miejsca do magazynowania nie są obsługiwane.'],
  ['The target disk is read-only.', 'The device is read-only.', 'Urządzenie jest tylko do odczytu.'],
  ['The source or application file is on the target disk.', 'The backup, the keys or NANDuNX itself is stored on this device. Move it elsewhere first.', 'Na tym urządzeniu leży backup, plik z kluczami albo sam NANDuNX. Najpierw przenieś go w inne miejsce.'],
  ['The disk contains the Windows system.', 'Windows is installed on this disk.', 'Na tym dysku jest zainstalowany Windows.'],
  ['The disk contains a page file, or that cannot be ruled out.', 'Windows may keep its page file on this disk.', 'Na tym dysku może leżeć plik stronicowania Windows.'],
  ['A volume cannot be unambiguously assigned to the disk.', 'Windows could not tell which volumes belong to this disk.', 'Windows nie potrafi ustalić, które woluminy należą do tego dysku.'],
  ['The confirmation must be the exact, full disk path.', 'Type the full device path exactly as shown.', 'Przepisz pełną ścieżkę urządzenia dokładnie tak, jak jest pokazana.'],
  ['Exclusive protection of the disk and its volumes could not be maintained.', 'Another program is using the device. Close it and try again.', 'Z urządzenia korzysta inny program. Zamknij go i spróbuj ponownie.'],

  // Planning
  ['Nie można bezpiecznie zaplanować operacji Windows.', 'USER on this device cannot be expanded safely.', 'Nie da się bezpiecznie powiększyć USER na tym urządzeniu.'],
  ['Nie można bezpiecznie zaplanować rozszerzenia FAT32.', 'USER from this backup cannot be expanded safely.', 'Nie da się bezpiecznie powiększyć USER z tego backupu.'],
  ['Nie można bezpiecznie zaplanować rozszerzenia USER na tym urządzeniu.', 'USER on this device cannot be expanded safely.', 'Nie da się bezpiecznie powiększyć USER na tym urządzeniu.'],
  ['Nie można bezpiecznie zaplanować rozszerzenia USER.', 'USER cannot be expanded safely.', 'Nie da się bezpiecznie powiększyć USER.'],
  ['Plan nie przeszedł walidacji bezpieczeństwa.', 'This combination of files and device is not allowed.', 'Tego zestawu plików i urządzenia nie można użyć.'],
  ['Plan zmienił się lub BOOT0/BOOT1 nie są obsługiwane przez writer.', 'The files or the device changed after the check. Check again.', 'Pliki lub urządzenie zmieniły się od sprawdzenia. Sprawdź je ponownie.'],
  ['Preflight został przerwany.', 'The check was interrupted. Try again.', 'Sprawdzanie zostało przerwane. Spróbuj ponownie.'],
  ['Partycja USER jest za mała dla jednostki kryptograficznej.', 'The USER partition is too small to be valid.', 'Partycja USER jest za mała, aby była poprawna.'],
  ['Nie można odczytać zaszyfrowanej partycji USER.', 'The USER partition could not be read.', 'Nie udało się odczytać partycji USER.'],
  ['Przyrost miejsca jest zbyt mały, aby bezpiecznie rozszerzyć USER w miejscu.', 'There is too little extra space to expand USER in place.', 'Dodatkowego miejsca jest za mało, aby powiększyć USER bez przywracania backupu.'],
  ['Znaleziono przerwane rozszerzanie USER, ale zawartość urządzenia zmieniła się od tego czasu. Przywróć backup w trybie przywrócenia z rozszerzeniem USER.', 'An unfinished expansion was found, but the device has changed since. Use “Restore and expand” with your backup instead.', 'Znaleziono niedokończone powiększanie, ale zawartość urządzenia zmieniła się od tego czasu. Użyj trybu „Przywróć i powiększ” z backupem.'],

  // Writing
  ['Inna operacja jest już przygotowywana lub wykonywana.', 'Another operation is already running.', 'Inna operacja już trwa.'],
  ['Przygotowanie operacji zostało przerwane.', 'The operation did not start. Try again.', 'Operacja nie wystartowała. Spróbuj ponownie.'],
  ['Zapis danych na urządzeniu nie powiódł się.', 'Writing to the device failed.', 'Zapis na urządzeniu nie powiódł się.'],
  ['Zapis fazy rozszerzenia USER nie powiódł się.', 'Writing to the device failed while expanding USER.', 'Zapis nie powiódł się podczas powiększania USER.'],
  ['Weryfikacja zapisu na urządzeniu nie powiodła się.', 'The device returned different data than was written. Check the adapter and the storage.', 'Urządzenie zwróciło inne dane niż zapisane. Sprawdź przejściówkę i pamięć.'],
  ['Weryfikacja rozszerzonego USER nie powiodła się.', 'The final check of USER failed.', 'Końcowe sprawdzenie USER nie powiodło się.'],
  ['Weryfikacja zapisanej fazy restore+resize nie powiodła się.', 'The device returned different data than was written. Check the adapter and the storage.', 'Urządzenie zwróciło inne dane niż zapisane. Sprawdź przejściówkę i pamięć.'],
  ['Końcowa weryfikacja USER nie powiodła się.', 'The final check of USER failed.', 'Końcowe sprawdzenie USER nie powiodło się.'],
  ['Nie można odczytać danych do weryfikacji.', 'The written data could not be read back.', 'Nie udało się odczytać zapisanych danych.'],
  ['Nie udało się odczytać danych do weryfikacji.', 'The written data could not be read back.', 'Nie udało się odczytać zapisanych danych.'],
  ['Nie udało się odczytać danych celu.', 'The device could not be read.', 'Nie udało się odczytać urządzenia.'],
  ['Nie można odczytać raportu recovery z dysku.', 'The device could not be read.', 'Nie udało się odczytać urządzenia.'],
  ['Worker został przerwany. Zweryfikuj nośnik przed ponowną operacją.', 'Writing stopped unexpectedly.', 'Zapis został nieoczekiwanie przerwany.'],
  ['Nie można odczytać stanu operacji.', 'The state of the operation could not be read.', 'Nie udało się odczytać stanu operacji.'],
  ['Nie można zapisać stanu operacji.', 'The state of the operation could not be saved.', 'Nie udało się zapisać stanu operacji.'],
  ['Nieprawidłowy identyfikator operacji.', 'This operation no longer exists.', 'Ta operacja już nie istnieje.'],
  ['Operacja nie jest dostępna w tej sesji.', 'This operation no longer exists.', 'Ta operacja już nie istnieje.'],
  ['Operacja nie jest dostępna.', 'This operation no longer exists.', 'Ta operacja już nie istnieje.'],
  ['Writer nie przywraca jeszcze BOOT0/BOOT1; przywróć je osobno przez Hekate.', 'NANDuNX does not write BOOT0 and BOOT1. Restore them in Hekate.', 'NANDuNX nie zapisuje BOOT0 i BOOT1. Przywróć je w Hekate.'],
  ['Writer urządzenia obsługuje obecnie wyłącznie zwykłe odtworzenie.', 'This operation is not supported on this device.', 'Ta operacja nie jest obsługiwana na tym urządzeniu.'],

  // Upload
  ['Brak dostępnego miejsca na sesyjny upload backupu.', 'The server has no space left for the backup.', 'Na serwerze brakuje miejsca na backup.'],
  ['Nie udało się przetworzyć żądania.', 'The server could not complete the request.', 'Serwer nie wykonał żądania.'],
  ['Numer części uploadu jest nieprawidłowy.', 'The upload failed. Select the files again.', 'Przesyłanie nie powiodło się. Wybierz pliki ponownie.'],
  ['Przesyłanie pliku zostało przerwane.', 'The upload was interrupted. Select the files again.', 'Przesyłanie zostało przerwane. Wybierz pliki ponownie.'],
  ['Sesja uploadu nie jest dostępna.', 'The upload expired. Select the files again.', 'Przesyłanie wygasło. Wybierz pliki ponownie.'],
  ['Sesja uploadu nie przyjmuje już części.', 'The upload failed. Select the files again.', 'Przesyłanie nie powiodło się. Wybierz pliki ponownie.'],
  ['Ta część uploadu nie jest aktywna.', 'The upload failed. Select the files again.', 'Przesyłanie nie powiodło się. Wybierz pliki ponownie.'],
  ['Ta część uploadu została już wysłana.', 'The upload failed. Select the files again.', 'Przesyłanie nie powiodło się. Wybierz pliki ponownie.'],
  ['Ten typ artefaktu musi być pojedynczym plikiem.', 'Select a single file.', 'Wybierz jeden plik.'],
  ['Upload musi zawierać co najmniej jeden niepusty plik.', 'The selected file is empty.', 'Wybrany plik jest pusty.'],
  ['Upload nie został jeszcze w całości zapisany.', 'The upload is not complete. Select the files again.', 'Przesyłanie nie zostało ukończone. Wybierz pliki ponownie.'],
];

// Messages with a variable part. The detail is kept: it is what a bug report needs.
const prefixes = [
  ['Nieprawidłowy GPT: ', 'The partition table is not valid: ', 'Nieprawidłowa tablica partycji: '],
  ['Nie udało się odczytać listy urządzeń blokowych: ', 'The device list could not be loaded: ', 'Nie udało się wczytać listy urządzeń: '],
];

// The interface gives its own, more specific advice after a failure.
const ADVICE = ' Zweryfikuj nośnik przed ponowną próbą.';

const table = new Map(messages.map(([source, en, pl]) => [source, { en, pl: pl ?? source }]));

export function translateBackendMessage(locale, raw) {
  const message = raw.endsWith(ADVICE) ? raw.slice(0, -ADVICE.length) : raw;
  const known = table.get(message);
  if (known) return known[locale] ?? known.en;
  for (const [source, en, pl] of prefixes) {
    if (message.startsWith(source)) return (locale === 'pl' ? pl : en) + message.slice(source.length);
  }
  return message;
}
