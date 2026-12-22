import type {
  BanglaCalendarOptions,
  BanglaCalendarResult,
  DateInput,
  Locale
} from "../types";
import {
  createLocalDate,
  dayNumber,
  isLeapYear,
  localDayNumber
} from "./civil";
import {
  BANGLA_CALENDAR_MONTHS,
  BANGLA_CALENDAR_MONTHS_EN,
  BANGLA_CALENDAR_MONTH_DAYS,
  BOISHAKH_START_DAY,
  BOISHAKH_START_MONTH
} from "./constants";
import { toBanglaDigits } from "./digits";
import { assertDateRange, toDate } from "./utils";

const REVISED_CALENDAR_FIRST_YEAR = 1426;
const PRE_REVISION_MONTH_DAYS = [
  31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30, 30
] as const;
const FALGUN_INDEX = 10;
const GREGORIAN_YEAR_OFFSET = 593;

function getMonthDays(banglaYear: number): number[] {
  const days: number[] =
    banglaYear >= REVISED_CALENDAR_FIRST_YEAR
      ? [...BANGLA_CALENDAR_MONTH_DAYS]
      : [...PRE_REVISION_MONTH_DAYS];

  if (isLeapYear(banglaYear + GREGORIAN_YEAR_OFFSET + 1)) {
    days[FALGUN_INDEX]! += 1;
  }

  return days;
}

function validateBanglaCalendarDate(
  day: number,
  monthIndex: number,
  year: number
): number[] {
  if (
    !Number.isInteger(day) ||
    !Number.isInteger(monthIndex) ||
    !Number.isInteger(year)
  ) {
    throw new Error("Invalid Bangla calendar date.");
  }

  if (monthIndex < 1 || monthIndex > 12) {
    throw new Error("Invalid Bangla calendar month index. Must be 1-12.");
  }

  const monthDays = getMonthDays(year);
  const maxDay = monthDays[monthIndex - 1]!;
  if (day < 1 || day > maxDay) {
    throw new Error(
      `Invalid Bangla calendar day. Month ${monthIndex} of year ${year} has ${maxDay} days.`
    );
  }

  return monthDays;
}

export function toBanglaCalendar<
  TLocale extends Locale | undefined = undefined
>(
  input: DateInput,
  options?: BanglaCalendarOptions<TLocale>
): BanglaCalendarResult<TLocale> {
  const locale = options?.locale ?? "en-BD";
  const date = toDate(input);
  const gregorianYear = date.getFullYear();
  const today = localDayNumber(date);
  const newYearThisYear = dayNumber(
    gregorianYear,
    BOISHAKH_START_MONTH,
    BOISHAKH_START_DAY
  );
  const startYear = today < newYearThisYear ? gregorianYear - 1 : gregorianYear;
  const banglaYear = startYear - GREGORIAN_YEAR_OFFSET;
  const monthDays = getMonthDays(banglaYear);

  let remaining =
    today - dayNumber(startYear, BOISHAKH_START_MONTH, BOISHAKH_START_DAY) + 1;
  let monthIndex = 0;
  while (remaining > monthDays[monthIndex]!) {
    remaining -= monthDays[monthIndex]!;
    monthIndex += 1;
  }

  const monthIndexValue = monthIndex + 1;

  if (locale === "bn-BD") {
    return {
      day: toBanglaDigits(remaining),
      month: BANGLA_CALENDAR_MONTHS[monthIndex]!,
      monthIndex: monthIndexValue,
      year: toBanglaDigits(banglaYear)
    } as BanglaCalendarResult<TLocale>;
  }

  return {
    day: remaining,
    month: BANGLA_CALENDAR_MONTHS_EN[monthIndex]!,
    monthIndex: monthIndexValue,
    year: banglaYear
  } as BanglaCalendarResult<TLocale>;
}

export function fromBanglaCalendar(
  day: number,
  monthIndex: number,
  year: number
): Date {
  const monthDays = validateBanglaCalendarDate(day, monthIndex, year);
  const daysBeforeMonth = monthDays
    .slice(0, monthIndex - 1)
    .reduce((total, length) => total + length, 0);
  const result = createLocalDate(
    year + GREGORIAN_YEAR_OFFSET,
    BOISHAKH_START_MONTH,
    BOISHAKH_START_DAY + daysBeforeMonth + day - 1
  );

  return assertDateRange(
    result,
    `day ${day}, month ${monthIndex}, year ${year}`,
    "fromBanglaCalendar()"
  );
}
