const MAX_SUPPORTED_TIMESTAMP = 8_640_000_000_000_000;
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export function isSupportedTimestamp(time: number): boolean {
  return Number.isFinite(time) && Math.abs(time) <= MAX_SUPPORTED_TIMESTAMP;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, monthIndex: number): number {
  if (monthIndex === 1 && isLeapYear(year)) return 29;
  return MONTH_LENGTHS[monthIndex] ?? 0;
}

export function dayNumber(
  year: number,
  monthIndex: number,
  day: number
): number {
  const shiftedYear = monthIndex < 2 ? year - 1 : year;
  const shiftedMonth = (monthIndex + 10) % 12;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear = Math.floor((153 * shiftedMonth + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 +
    Math.floor(yearOfEra / 4) -
    Math.floor(yearOfEra / 100) +
    dayOfYear;

  return era * 146_097 + dayOfEra;
}

export function localDayNumber(date: Date): number {
  return dayNumber(date.getFullYear(), date.getMonth(), date.getDate());
}

export function createLocalDate(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0
): Date {
  const date = new Date(0);
  date.setFullYear(year, monthIndex, day);
  date.setHours(hour, minute, second, millisecond);
  return date;
}

export function createUtcDate(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0
): Date {
  const date = new Date(0);
  date.setUTCFullYear(year, monthIndex, day);
  date.setUTCHours(hour, minute, second, millisecond);
  return date;
}

export function shiftMonths(date: Date, months: number): Date {
  const total = date.getMonth() + months;
  const year = date.getFullYear() + Math.floor(total / 12);
  const monthIndex = ((total % 12) + 12) % 12;
  const shifted = new Date(date.getTime());
  shifted.setFullYear(
    year,
    monthIndex,
    Math.min(date.getDate(), daysInMonth(year, monthIndex))
  );
  return shifted;
}
