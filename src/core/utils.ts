import type { DateInput, MonthFormat } from "../types";
import { isSupportedTimestamp, localDayNumber, shiftMonths } from "./civil";
import { BANGLA_MONTHS_FULL, BANGLA_MONTHS_SHORT } from "./constants";
import { toEnglishDigits } from "./digits";
import { hasTimeComponent, matchGregorian } from "./gregorian";

const MAX_ECHO_LENGTH = 100;

function describeInput(input: unknown): string {
  const text = String(input);
  return text.length > MAX_ECHO_LENGTH
    ? `${text.slice(0, MAX_ECHO_LENGTH)}…`
    : text;
}

export function isDateObject(input: unknown): input is Date {
  return (
    input instanceof Date ||
    Object.prototype.toString.call(input) === "[object Date]"
  );
}

export function normalizeDateText(input: string): string {
  return toEnglishDigits(input).trim();
}

export function isDateOnlyInput(input: unknown): input is string {
  return (
    typeof input === "string" && !hasTimeComponent(normalizeDateText(input))
  );
}

export function assertDateRange(
  date: Date,
  input: unknown,
  context?: string
): Date {
  if (!isSupportedTimestamp(date.getTime())) {
    const prefix = context === undefined ? "Date input" : `${context} output`;
    throw new RangeError(
      `${prefix} is outside the supported range: ${describeInput(input)}`
    );
  }

  return date;
}

function assertAmount(amount: number, context: string): number {
  if (typeof amount !== "number" || !Number.isFinite(amount)) {
    throw new TypeError(
      `${context} expects a finite number, received: ${describeInput(amount)}`
    );
  }

  return Math.trunc(amount);
}

export function toDate(input: DateInput): Date {
  if (isDateObject(input)) {
    const time = input.getTime();
    if (Number.isNaN(time)) {
      throw new Error("Invalid date input: Invalid Date");
    }
    return new Date(time);
  }

  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      throw new Error(`Invalid date input: ${String(input)}`);
    }
    return assertDateRange(new Date(input), input);
  }

  const parsed = matchGregorian(normalizeDateText(input))?.date;
  if (!parsed) {
    throw new Error(`Invalid date input: ${describeInput(input)}`);
  }
  return parsed;
}

function isDaysFromToday(input: DateInput, offset: number): boolean {
  return localDayNumber(toDate(input)) - localDayNumber(new Date()) === offset;
}

export function isToday(input: DateInput): boolean {
  return isDaysFromToday(input, 0);
}

export function isYesterday(input: DateInput): boolean {
  return isDaysFromToday(input, -1);
}

export function isTomorrow(input: DateInput): boolean {
  return isDaysFromToday(input, 1);
}

export function startOfDay(input: DateInput): Date {
  const date = toDate(input);
  date.setHours(0, 0, 0, 0);
  return assertDateRange(date, input, "startOfDay()");
}

export function endOfDay(input: DateInput): Date {
  const date = toDate(input);
  date.setHours(23, 59, 59, 999);
  return assertDateRange(date, input, "endOfDay()");
}

function offsetDays(
  input: DateInput,
  days: number,
  direction: 1 | -1,
  context: string
): Date {
  const amount = assertAmount(days, context) * direction;
  const date = toDate(input);
  date.setDate(date.getDate() + amount);
  return assertDateRange(date, input, context);
}

function offsetMonths(
  input: DateInput,
  value: number,
  monthsPerUnit: number,
  context: string
): Date {
  const months = assertAmount(value, context) * monthsPerUnit;
  return assertDateRange(shiftMonths(toDate(input), months), input, context);
}

export function addDays(input: DateInput, days: number): Date {
  return offsetDays(input, days, 1, "addDays()");
}

export function subDays(input: DateInput, days: number): Date {
  return offsetDays(input, days, -1, "subDays()");
}

export function addMonths(input: DateInput, months: number): Date {
  return offsetMonths(input, months, 1, "addMonths()");
}

export function subMonths(input: DateInput, months: number): Date {
  return offsetMonths(input, months, -1, "subMonths()");
}

export function addYears(input: DateInput, years: number): Date {
  return offsetMonths(input, years, 12, "addYears()");
}

export function subYears(input: DateInput, years: number): Date {
  return offsetMonths(input, years, -12, "subYears()");
}

export function startOfMonth(input: DateInput): Date {
  const date = toDate(input);
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return assertDateRange(date, input, "startOfMonth()");
}

export function endOfMonth(input: DateInput): Date {
  const date = toDate(input);
  date.setMonth(date.getMonth() + 1, 0);
  date.setHours(23, 59, 59, 999);
  return assertDateRange(date, input, "endOfMonth()");
}

export function startOfYear(input: DateInput): Date {
  const date = toDate(input);
  date.setMonth(0, 1);
  date.setHours(0, 0, 0, 0);
  return assertDateRange(date, input, "startOfYear()");
}

export function endOfYear(input: DateInput): Date {
  const date = toDate(input);
  date.setMonth(11, 31);
  date.setHours(23, 59, 59, 999);
  return assertDateRange(date, input, "endOfYear()");
}

export function getBanglaMonth(
  month: number,
  format: MonthFormat = "long"
): string {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`Invalid month number: ${month}. Must be 1-12.`);
  }
  const index = month - 1;
  return format === "short"
    ? BANGLA_MONTHS_SHORT[index]!
    : BANGLA_MONTHS_FULL[index]!;
}
