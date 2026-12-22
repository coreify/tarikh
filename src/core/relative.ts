import type {
  DateInput,
  RelativeTimeOptions,
  RelativeTimeThresholdOptions
} from "../types";
import { localDayNumber, shiftMonths } from "./civil";
import { RELATIVE_TIME_BN, RELATIVE_TIME_EN } from "./constants";
import { toBanglaDigits } from "./digits";
import { getDefaults } from "./defaults";
import { toDate } from "./utils";

const SECOND = 1_000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

interface TimeUnit {
  threshold: number;
  size: number;
  singular: "second" | "minute" | "hour" | "day" | "week" | "month" | "year";
  plural:
    | "seconds"
    | "minutes"
    | "hours"
    | "days"
    | "weeks"
    | "months"
    | "years";
}

const SHORT_LABELS_EN = {
  second: "s",
  seconds: "s",
  minute: "m",
  minutes: "m",
  hour: "h",
  hours: "h",
  day: "d",
  days: "d",
  week: "wk",
  weeks: "wk",
  month: "mo",
  months: "mo",
  year: "y",
  years: "y",
  ago: "ago",
  in: "in",
  justNow: "now"
} as const;

const SHORT_LABELS_BN = {
  second: "সে.",
  seconds: "সে.",
  minute: "মি.",
  minutes: "মি.",
  hour: "ঘ.",
  hours: "ঘ.",
  day: "দিন",
  days: "দিন",
  week: "সপ্তা.",
  weeks: "সপ্তা.",
  month: "মাস",
  months: "মাস",
  year: "বছ.",
  years: "বছ.",
  ago: "আগে",
  in: "",
  justNow: "এখন"
} as const;

const DEFAULT_THRESHOLDS: Required<RelativeTimeThresholdOptions> = {
  justNow: SECOND,
  minute: MINUTE,
  hour: HOUR,
  day: DAY,
  week: WEEK,
  month: MONTH,
  year: YEAR
};

const THRESHOLD_LABELS = [
  "justNow",
  "minute",
  "hour",
  "day",
  "week",
  "month",
  "year"
] as const;

function calendarMonthNumber(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

function elapsedMonths(later: Date, earlier: Date): number {
  const months = calendarMonthNumber(later) - calendarMonthNumber(earlier);
  return shiftMonths(earlier, months) > later ? months - 1 : months;
}

function isAdjacent(
  unit: "day" | "month" | "year",
  later: Date,
  earlier: Date
): boolean {
  if (unit === "day") {
    return localDayNumber(later) - localDayNumber(earlier) === 1;
  }
  if (unit === "month") {
    return calendarMonthNumber(later) - calendarMonthNumber(earlier) === 1;
  }
  return later.getFullYear() - earlier.getFullYear() === 1;
}

function assertFiniteThreshold(
  value: number,
  label: keyof RelativeTimeThresholdOptions
): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(
      `Invalid relative time threshold for ${label}: ${value}`
    );
  }
}

function resolveThresholds(
  input?: RelativeTimeThresholdOptions
): Required<RelativeTimeThresholdOptions> {
  if (input === undefined) return DEFAULT_THRESHOLDS;

  const thresholds = { ...DEFAULT_THRESHOLDS };
  for (const label of THRESHOLD_LABELS) {
    const value = input[label];
    if (value === undefined) continue;
    assertFiniteThreshold(value, label);
    thresholds[label] = value;
  }

  const ordered = THRESHOLD_LABELS.map((label) => thresholds[label]);

  for (let index = 1; index < ordered.length; index += 1) {
    if (ordered[index]! < ordered[index - 1]!) {
      throw new RangeError(
        "Relative time thresholds must be non-decreasing from justNow to year"
      );
    }
  }

  return thresholds;
}

function resolveLabels(locale: "en-BD" | "bn-BD", style: "long" | "short") {
  if (style === "short") {
    return locale === "bn-BD" ? SHORT_LABELS_BN : SHORT_LABELS_EN;
  }

  return locale === "bn-BD" ? RELATIVE_TIME_BN : RELATIVE_TIME_EN;
}

function relativeValue(
  count: number,
  singular: string,
  plural: string,
  isPast: boolean,
  locale: "en-BD" | "bn-BD",
  style: "long" | "short"
): string {
  const isBn = locale === "bn-BD";
  const countStr = isBn ? toBanglaDigits(count) : String(count);
  const label = count === 1 ? singular : plural;
  const countAndLabel =
    style === "short" && locale === "en-BD"
      ? `${countStr}${label}`
      : `${countStr} ${label}`;

  if (isBn) {
    return isPast ? `${countAndLabel} আগে` : `${countAndLabel} পরে`;
  }

  return isPast ? `${countAndLabel} ago` : `in ${countAndLabel}`;
}

function naturalRelative(
  unit: "day" | "week" | "month" | "year",
  isPast: boolean,
  locale: "en-BD" | "bn-BD"
): string {
  if (locale === "bn-BD") {
    if (unit === "day") return isPast ? "গতকাল" : "আগামীকাল";
    if (unit === "week") return isPast ? "গত সপ্তাহে" : "আগামী সপ্তাহে";
    if (unit === "month") return isPast ? "গত মাসে" : "আগামী মাসে";
    return isPast ? "গত বছর" : "আগামী বছর";
  }

  if (unit === "day") return isPast ? "yesterday" : "tomorrow";
  if (unit === "week") return isPast ? "last week" : "next week";
  if (unit === "month") return isPast ? "last month" : "next month";
  return isPast ? "last year" : "next year";
}

function todayWord(locale: "en-BD" | "bn-BD"): string {
  return locale === "bn-BD" ? "আজ" : "today";
}

export function fromNow(
  input: DateInput,
  options?: RelativeTimeOptions
): string {
  const defaults = getDefaults();
  const date = toDate(input);
  const locale = options?.locale ?? defaults.locale;
  const numeric = options?.numeric ?? "always";
  const style = options?.style ?? "long";
  const thresholds = resolveThresholds(options?.threshold);
  const baseDate =
    options?.baseDate === undefined ? new Date() : toDate(options.baseDate);
  const labels = resolveLabels(locale, style);

  const diff = baseDate.getTime() - date.getTime();
  const absDiff = Math.abs(diff);
  const isPast = diff > 0;
  const later = isPast ? baseDate : date;
  const earlier = isPast ? date : baseDate;

  if (absDiff < thresholds.justNow) {
    return labels.justNow;
  }

  if (numeric === "auto" && localDayNumber(date) === localDayNumber(baseDate)) {
    return todayWord(locale);
  }

  const months = elapsedMonths(later, earlier);
  const years = Math.floor(months / 12);
  if (years >= 1 && absDiff >= thresholds.year) {
    if (
      numeric === "auto" &&
      years === 1 &&
      isAdjacent("year", later, earlier)
    ) {
      return naturalRelative("year", isPast, locale);
    }
    return relativeValue(
      years,
      labels.year,
      labels.years,
      isPast,
      locale,
      style
    );
  }

  if (months >= 1 && absDiff >= thresholds.month) {
    if (
      numeric === "auto" &&
      months === 1 &&
      isAdjacent("month", later, earlier)
    ) {
      return naturalRelative("month", isPast, locale);
    }
    return relativeValue(
      months,
      labels.month,
      labels.months,
      isPast,
      locale,
      style
    );
  }

  const units: TimeUnit[] = [
    {
      threshold: thresholds.week,
      size: WEEK,
      singular: "week",
      plural: "weeks"
    },
    { threshold: thresholds.day, size: DAY, singular: "day", plural: "days" },
    {
      threshold: thresholds.hour,
      size: HOUR,
      singular: "hour",
      plural: "hours"
    },
    {
      threshold: thresholds.minute,
      size: MINUTE,
      singular: "minute",
      plural: "minutes"
    },
    { threshold: SECOND, size: SECOND, singular: "second", plural: "seconds" }
  ];

  const unit = units.find((entry) => absDiff >= entry.threshold);
  if (unit === undefined) return labels.justNow;

  const count = Math.max(1, Math.floor(absDiff / unit.size));
  if (numeric === "auto" && count === 1) {
    if (unit.singular === "week") {
      return naturalRelative("week", isPast, locale);
    }
    if (unit.singular === "day" && isAdjacent("day", later, earlier)) {
      return naturalRelative("day", isPast, locale);
    }
  }

  return relativeValue(
    count,
    labels[unit.singular],
    labels[unit.plural],
    isPast,
    locale,
    style
  );
}
