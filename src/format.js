const UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];
const SECTOR = 512;

export function formatBytes(value, locale) {
  if (value === undefined || value === null) return '—';
  const index = value ? Math.min(Math.floor(Math.log(value) / Math.log(1024)), UNITS.length - 1) : 0;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: index ? 1 : 0 }).format(value / 1024 ** index);
  return `${number}\u00a0${UNITS[index]}`;
}

export const formatCount = (value, locale) => new Intl.NumberFormat(locale).format(value);

export const sectorsToBytes = (sectors) => sectors * SECTOR;

export const partitionBytes = ({ first_lba: first, last_lba: last }) => sectorsToBytes(last - first + 1);
