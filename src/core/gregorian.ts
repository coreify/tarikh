import type { DateParseFormat } from "../types";
import {
  createLocalDate,
  createUtcDate,
  daysInMonth,
  isSupportedTimestamp
} from "./civil";
import { findGregorianMonth } from "./months";

const YMD_PATTERN = /^([+-]\d{6}|\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/;
const ISO_PATTERN =
  /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?(Z|[+-]\d{2}:?\d{2})?$/;
const DMY_PATTERN =
  /^(\d{1,2})(?:st|nd|rd|th|লা|রা|ঠা|ই|শে)?(?:\s+|-)(\S+)(?:\s+|-)([+-]\d{6}|\d{4}|\d{2})$/i;
const MONTH_FIRST_PATTERN =
  /^(\S+)\s+(\d{1,2})(?:st|nd|rd|th|লা|রা|ঠা|ই|শে)?,?\s+([+-]\d{6}|\d{4}|\d{2})$/i;

export interface GregorianMatch {
  format: DateParseFormat;
  strict: boolean;
  date: Date | null;
}

function buildLocalDate(
  year: number,
  monthIndex: number,
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  millisecond = 0
): Date | null {
  if (!isValidClock(year, monthIndex, day, hour, minute, second)) return null;

  const local = createLocalDate(
    year,
    monthIndex,
    day,
    hour,
    minute,
    second,
    millisecond
  );
  if (isSupportedTimestamp(local.getTime())) return local;

  const utc = createUtcDate(
    year,
    monthIndex,
    day,
    hour,
    minute,
    second,
    millisecond
  );
  return isSupportedTimestamp(utc.getTime()) ? utc : null;
}

function isValidClock(
  year: number,
  monthIndex: number,
  day: number,
  hour: number,
  minute: number,
  second: number
): boolean {
  return (
    monthIndex >= 0 &&
    monthIndex <= 11 &&
    day >= 1 &&
    day <= daysInMonth(year, monthIndex) &&
    hour <= 23 &&
    minute <= 59 &&
    second <= 59
  );
}

function parseOffsetMinutes(timezone: string): number | null {
  if (timezone === "Z") return 0;

  const hours = Number(timezone.slice(1, 3));
  const minutes = Number(timezone.slice(-2));
  if (hours > 23 || minutes > 59) return null;

  return (timezone.startsWith("-") ? -1 : 1) * (hours * 60 + minutes);
}

function buildIsoDate(match: RegExpMatchArray): Date | null {
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6] ?? 0);
  const millisecond = Number((match[7] ?? "").slice(0, 3).padEnd(3, "0"));
  const timezone = match[8];

  if (timezone === undefined) {
    return buildLocalDate(
      year,
      monthIndex,
      day,
      hour,
      minute,
      second,
      millisecond
    );
  }

  const offset = parseOffsetMinutes(timezone);
  if (
    offset === null ||
    !isValidClock(year, monthIndex, day, hour, minute, second)
  ) {
    return null;
  }

  const date = createUtcDate(
    year,
    monthIndex,
    day,
    hour,
    minute - offset,
    second,
    millisecond
  );
  return isSupportedTimestamp(date.getTime()) ? date : null;
}

function expandYear(yearToken: string): number {
  const year = Number(yearToken);
  if (yearToken.length !== 2) return year;
  return year + (year >= 50 ? 1900 : 2000);
}

function matchNamedMonth(
  format: DateParseFormat,
  dayToken: string,
  monthToken: string,
  yearToken: string
): GregorianMatch | null {
  const month = findGregorianMonth(monthToken);
  if (month === undefined) return null;

  return {
    format,
    strict: month.canonical && yearToken.length !== 2,
    date: buildLocalDate(expandYear(yearToken), month.index, Number(dayToken))
  };
}

export function hasTimeComponent(input: string): boolean {
  return ISO_PATTERN.test(input);
}

export function matchGregorian(input: string): GregorianMatch | null {
  const ymd = input.match(YMD_PATTERN);
  if (ymd) {
    return {
      format: "ymd",
      strict: ymd[3]!.length === 2 && ymd[4]!.length === 2,
      date: buildLocalDate(Number(ymd[1]), Number(ymd[3]) - 1, Number(ymd[4]))
    };
  }

  const iso = input.match(ISO_PATTERN);
  if (iso) {
    return { format: "iso_datetime", strict: true, date: buildIsoDate(iso) };
  }

  const dmy = input.match(DMY_PATTERN);
  if (dmy) {
    return matchNamedMonth("day_month_year", dmy[1]!, dmy[2]!, dmy[3]!);
  }

  const monthFirst = input.match(MONTH_FIRST_PATTERN);
  if (monthFirst) {
    return matchNamedMonth(
      "month_day_year",
      monthFirst[2]!,
      monthFirst[1]!,
      monthFirst[3]!
    );
  }

  return null;
}
