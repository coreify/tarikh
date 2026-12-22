import type {
  DateInput,
  DateParseDetailedResult,
  DateParseFailureReason,
  DateParseFormat,
  DateParseOptions
} from "../types";
import { fromBanglaCalendar } from "./calendar";
import { isSupportedTimestamp } from "./civil";
import { matchGregorian } from "./gregorian";
import { findBanglaMonth } from "./months";
import { isDateObject, normalizeDateText } from "./utils";

const SPOKEN_DAYS: ReadonlyMap<string, number> = new Map([
  ["পহেলা", 1],
  ["প\u09AF\u09BCলা", 1],
  ["দোসরা", 2],
  ["তেসরা", 3],
  ["চৌঠা", 4]
]);
const BANGLA_DATE_PATTERN = /^(\S+)\s+(\S+)\s+(\d+)$/;
const BANGLA_DAY_PATTERN = /^(\d{1,2})(?:লা|রা|ঠা|ই|শে|st|nd|rd|th)?$/i;

function parseBanglaCalendarDayToken(token: string): number | null {
  const spokenDay = SPOKEN_DAYS.get(token.normalize("NFC"));
  if (spokenDay !== undefined) return spokenDay;

  const match = token.match(BANGLA_DAY_PATTERN);
  return match ? Number(match[1]) : null;
}

function success(
  input: DateInput,
  normalizedInput: string | number | null,
  calendar: "gregorian" | "bangla",
  strict: boolean,
  format: DateParseFormat,
  date: Date
): DateParseDetailedResult {
  return {
    success: true,
    input,
    normalizedInput,
    calendar,
    strict,
    format,
    date
  };
}

function failure(
  input: DateInput,
  normalizedInput: string | number | null,
  calendar: "gregorian" | "bangla",
  strict: boolean,
  reason: DateParseFailureReason,
  message: string
): DateParseDetailedResult {
  return {
    success: false,
    input,
    normalizedInput,
    calendar,
    strict,
    reason,
    message,
    date: null
  };
}

function parseGregorianDetailed(
  input: DateInput,
  normalized: string,
  strict: boolean
): DateParseDetailedResult {
  const match = matchGregorian(normalized);

  if (match === null) {
    return failure(
      input,
      normalized,
      "gregorian",
      strict,
      "invalid_string",
      "Input does not match a supported Gregorian date format."
    );
  }

  if (match.date === null) {
    return failure(
      input,
      normalized,
      "gregorian",
      strict,
      "invalid_string",
      "Input matches a Gregorian date shape but is not a valid calendar date."
    );
  }

  if (strict && !match.strict) {
    return failure(
      input,
      normalized,
      "gregorian",
      true,
      "strict_mismatch",
      "Input matches a supported loose Gregorian format but fails strict parsing."
    );
  }

  return success(
    input,
    normalized,
    "gregorian",
    strict,
    match.format,
    match.date
  );
}

function parseBanglaCalendarDetailed(
  input: DateInput,
  normalized: string,
  strict: boolean
): DateParseDetailedResult {
  const match = normalized.match(BANGLA_DATE_PATTERN);
  if (!match) {
    return failure(
      input,
      normalized,
      "bangla",
      strict,
      "invalid_string",
      "Input does not match a supported Bangla calendar date format."
    );
  }

  const day = parseBanglaCalendarDayToken(match[1]!.replace(/,$/, ""));
  if (day === null) {
    return failure(
      input,
      normalized,
      "bangla",
      strict,
      "invalid_string",
      "Bangla calendar day is invalid."
    );
  }

  const month = findBanglaMonth(match[2]!);
  if (month === undefined) {
    return failure(
      input,
      normalized,
      "bangla",
      strict,
      "invalid_string",
      "Bangla calendar month is invalid."
    );
  }

  if (strict && !month.canonical) {
    return failure(
      input,
      normalized,
      "bangla",
      true,
      "strict_mismatch",
      "Input uses a legacy Bangla month alias that is rejected in strict mode."
    );
  }

  const year = Number(match[3]);
  try {
    return success(
      input,
      normalized,
      "bangla",
      strict,
      "bangla_calendar",
      fromBanglaCalendar(day, month.index + 1, year)
    );
  } catch (error) {
    return failure(
      input,
      normalized,
      "bangla",
      strict,
      "invalid_bangla_calendar_date",
      error instanceof Error
        ? error.message
        : "Bangla calendar date is invalid."
    );
  }
}

export function parseDateDetailed(
  input: DateInput,
  options?: DateParseOptions
): DateParseDetailedResult {
  const calendar = options?.calendar ?? "gregorian";
  const strict = options?.strict ?? false;

  if (isDateObject(input)) {
    if (Number.isNaN(input.getTime())) {
      return failure(
        input,
        null,
        calendar,
        strict,
        "invalid_date_object",
        "Date object is invalid."
      );
    }

    return success(
      input,
      null,
      calendar,
      strict,
      "date_object",
      new Date(input.getTime())
    );
  }

  if (typeof input === "number") {
    if (!Number.isFinite(input)) {
      return failure(
        input,
        input,
        calendar,
        strict,
        "invalid_timestamp",
        "Timestamp is invalid."
      );
    }

    const date = new Date(input);
    if (Number.isNaN(date.getTime())) {
      const isOutOfRange = !isSupportedTimestamp(input);
      return failure(
        input,
        input,
        calendar,
        strict,
        isOutOfRange ? "out_of_range" : "invalid_timestamp",
        isOutOfRange
          ? "Timestamp is outside the supported Date range."
          : "Timestamp is invalid."
      );
    }

    return success(input, input, calendar, strict, "timestamp", date);
  }

  const normalized = normalizeDateText(input);
  if (normalized.length === 0) {
    return failure(
      input,
      normalized,
      calendar,
      strict,
      "invalid_string",
      "Input is empty."
    );
  }

  if (calendar === "bangla") {
    return parseBanglaCalendarDetailed(input, normalized, strict);
  }

  return parseGregorianDetailed(input, normalized, strict);
}

export function parseDate(
  input: DateInput,
  options?: DateParseOptions
): Date | null {
  const result = parseDateDetailed(input, options);
  return result.success ? result.date : null;
}
