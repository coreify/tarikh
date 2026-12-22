import type {
  DateInput,
  HijriCalendarOptions,
  HijriCalendarResult,
  HijriCalendarSystem,
  Locale
} from "../types";
import { HIJRI_TIME_ZONES } from "../types";
import { createUtcDate } from "./civil";
import { getDefaults } from "./defaults";
import { toBanglaDigits, toEnglishDigits } from "./digits";
import { isDateOnlyInput, toDate } from "./utils";

function hijriLocale(
  locale: "en-BD" | "bn-BD",
  hijriSystem: HijriCalendarSystem
): string {
  return `${locale}-u-ca-${hijriSystem}`;
}

function assertHijriTimeZone(
  timeZone: string
): asserts timeZone is (typeof HIJRI_TIME_ZONES)[number] {
  if (
    !HIJRI_TIME_ZONES.includes(timeZone as (typeof HIJRI_TIME_ZONES)[number])
  ) {
    throw new RangeError(
      `Unsupported Hijri time zone: ${timeZone}. Supported values: ${HIJRI_TIME_ZONES.join(", ")}`
    );
  }
}

function assertHijriSystem(
  hijriSystem: string
): asserts hijriSystem is HijriCalendarSystem {
  if (!["islamic-umalqura", "islamic-civil"].includes(hijriSystem)) {
    throw new RangeError(
      `Unsupported Hijri calendar system: ${hijriSystem}. Supported values: islamic-umalqura, islamic-civil`
    );
  }
}

type DateTimePartType = Intl.DateTimeFormatPart["type"];

function getPart(
  parts: Intl.DateTimeFormatPart[],
  type: DateTimePartType
): string {
  const part = parts.find((entry) => entry.type === type);
  if (part === undefined) {
    throw new Error(`Missing ${type} part while formatting Hijri date.`);
  }
  return part.value;
}

interface HijriFormatters {
  numeric: Intl.DateTimeFormat;
  named: Intl.DateTimeFormat;
}

const formatterCache = new Map<string, HijriFormatters>();

function getFormatters(
  locale: Locale,
  timeZone: string,
  hijriSystem: HijriCalendarSystem
): HijriFormatters {
  const intlLocale = hijriLocale(locale, hijriSystem);
  const key = `${intlLocale}|${timeZone}`;
  const cached = formatterCache.get(key);
  if (cached !== undefined) return cached;

  const formatters = {
    numeric: new Intl.DateTimeFormat(intlLocale, {
      day: "numeric",
      month: "numeric",
      year: "numeric",
      timeZone
    }),
    named: new Intl.DateTimeFormat(intlLocale, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone
    })
  };
  formatterCache.set(key, formatters);
  return formatters;
}

function calendarDayInstant(date: Date): Date {
  return createUtcDate(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

export function toHijriCalendar<TLocale extends Locale | undefined = undefined>(
  input: DateInput,
  options?: HijriCalendarOptions<TLocale>
): HijriCalendarResult<TLocale> {
  const defaults = getDefaults();
  const locale: Locale = options?.locale === "bn-BD" ? "bn-BD" : "en-BD";
  const timeZone = options?.timeZone ?? defaults.timeZone;
  const hijriSystem = options?.hijriSystem ?? defaults.hijriSystem;
  assertHijriTimeZone(timeZone);
  assertHijriSystem(hijriSystem);

  const date = toDate(input);
  const isCalendarDay = isDateOnlyInput(input);
  const formatters = getFormatters(
    locale,
    isCalendarDay ? "UTC" : timeZone,
    hijriSystem
  );
  const instant = isCalendarDay ? calendarDayInstant(date) : date;
  const numericParts = formatters.numeric.formatToParts(instant);
  const month = getPart(formatters.named.formatToParts(instant), "month");
  const day = toEnglishDigits(getPart(numericParts, "day"));
  const year = toEnglishDigits(getPart(numericParts, "year"));
  const monthIndex = Number(toEnglishDigits(getPart(numericParts, "month")));

  if (locale === "bn-BD") {
    return {
      day: toBanglaDigits(day),
      month,
      monthIndex,
      year: toBanglaDigits(year)
    } as HijriCalendarResult<TLocale>;
  }

  return {
    day: Number(day),
    month,
    monthIndex,
    year: Number(year)
  } as HijriCalendarResult<TLocale>;
}
