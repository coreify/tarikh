import type {
  BanglaCalendarDaySpokenVariant,
  BanglaCalendarDayFormat,
  BanglaDayFormatOptions,
  BanglaCalendarFormatOptions,
  DateFormatOptions,
  DateInput,
  FormatMode,
  HijriCalendarFormatOptions,
  HybridDateFormatOptions,
  ResolvableFormatOptions
} from "../types";
import { toBanglaCalendar } from "./calendar";
import { getDefaults } from "./defaults";
import { toBanglaDigits, toEnglishDigits } from "./digits";
import { toHijriCalendar } from "./hijri";
import {
  BANGLA_CALENDAR_MONTHS,
  BANGLA_MONTHS_FULL,
  BANGLA_MONTHS_SHORT,
  BANGLA_WEEKDAYS_FULL,
  BANGLA_WEEKDAYS_SHORT,
  ENGLISH_MONTHS_FULL,
  ENGLISH_MONTHS_SHORT,
  ENGLISH_WEEKDAYS_FULL,
  ENGLISH_WEEKDAYS_SHORT
} from "./constants";
import { toDate } from "./utils";

const PATTERN_TOKENS =
  /dddd|ddd|MMMM|MMM|MM|M|DD|D|YYYY|YY|HH|H|hh|h|mm|m|ss|s|A|a/g;

function banglaDayOrdinal(day: number): string {
  const digits = toBanglaDigits(day);

  if (day === 1) return `${digits}লা`;
  if (day === 2 || day === 3) return `${digits}রা`;
  if (day === 4) return `${digits}ঠা`;
  if (day >= 19) return `${digits}শে`;
  return `${digits}ই`;
}

function englishDayOrdinal(day: number): string {
  const mod100 = day % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${day}th`;

  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function banglaDaySpoken(
  day: number,
  variant: "pohela" | "poyla" = "pohela"
): string {
  switch (day) {
    case 1:
      return variant === "poyla" ? "পয়লা" : "পহেলা";
    case 2:
      return "দোসরা";
    case 3:
      return "তেসরা";
    case 4:
      return "চৌঠা";
    default:
      return banglaDayOrdinal(day);
  }
}

function hijriBanglaDayOrdinal(day: number): string {
  const digits = toBanglaDigits(day);

  if (day === 1) return `${digits}লা`;
  if (day === 2) return `${digits}রা`;
  return `${digits}ই`;
}

export function formatBanglaCalendarDay(
  day: number,
  options?: BanglaDayFormatOptions
): string {
  const dayFormat: BanglaCalendarDayFormat = options?.format ?? "ordinal";

  if (dayFormat === "spoken") {
    return banglaDaySpoken(day, options?.variant);
  }

  return banglaDayOrdinal(day);
}

function formatNumericValue(
  value: number,
  format: "numeric" | "2-digit"
): string {
  return format === "2-digit" ? String(value).padStart(2, "0") : String(value);
}

function formatPatternNumericValue(
  value: number,
  locale: "en-BD" | "bn-BD",
  format: "numeric" | "2-digit"
): string {
  const formatted = formatNumericValue(value, format);
  return locale === "bn-BD" ? toBanglaDigits(formatted) : formatted;
}

function assertAllowedValue<T extends string>(
  value: string,
  allowedValues: readonly T[],
  optionLabel: string
): asserts value is T {
  if (!allowedValues.includes(value as T)) {
    throw new TypeError(`Invalid ${optionLabel}: ${value}`);
  }
}

function getMeridiem(
  hours24: number,
  locale: "en-BD" | "bn-BD",
  lowercase: boolean
): string {
  if (locale === "bn-BD") {
    return hours24 < 12 ? "পূর্বাহ্ণ" : "অপরাহ্ণ";
  }

  const meridiem = hours24 < 12 ? "AM" : "PM";
  return lowercase ? meridiem.toLowerCase() : meridiem;
}

export function formatExpandedYear(year: number): string {
  if (year >= 0 && year <= 9_999) {
    return String(year).padStart(4, "0");
  }

  const sign = year >= 0 ? "+" : "-";
  return `${sign}${String(Math.abs(year)).padStart(6, "0")}`;
}

function formatIsoLike(input: DateInput, locale: "en-BD" | "bn-BD"): string {
  const date = toDate(input);
  const raw = `${formatExpandedYear(date.getFullYear())}-${String(
    date.getMonth() + 1
  ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")} ${String(
    date.getHours()
  ).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}:${String(
    date.getSeconds()
  ).padStart(2, "0")}`;

  return locale === "bn-BD" ? toBanglaDigits(raw) : raw;
}

function normalizeStandardOptions(
  options: DateFormatOptions | undefined
): DateFormatOptions {
  if (options?.preset === "dateTime") {
    return {
      ...options,
      hour: options.hour ?? "2-digit",
      minute: options.minute ?? "2-digit"
    };
  }

  return options ?? {};
}

function formatDateCore(input: DateInput, options?: DateFormatOptions): string {
  const defaults = getDefaults();
  const locale = options?.locale ?? defaults.locale;

  if (options?.preset === "isoLike") {
    return formatIsoLike(input, locale);
  }

  const normalizedOptions = normalizeStandardOptions(options);
  const date = toDate(input);
  const monthFormat =
    normalizedOptions.month ??
    defaults.month ??
    (locale === "bn-BD" ? "long" : "short");
  const yearFormat = normalizedOptions.year ?? "numeric";
  const dayFormat = normalizedOptions.day ?? "numeric";
  const weekdayFormat = normalizedOptions.weekday;
  const hourFormat = normalizedOptions.hour;
  const minuteFormat = normalizedOptions.minute;
  const secondFormat = normalizedOptions.second;
  const shouldIncludeTime =
    hourFormat !== undefined ||
    minuteFormat !== undefined ||
    secondFormat !== undefined;
  const isBn = locale === "bn-BD";

  assertAllowedValue(
    monthFormat,
    ["short", "long"],
    "month format for standard mode"
  );
  assertAllowedValue(
    yearFormat,
    ["numeric", "2-digit"],
    "year format for standard mode"
  );
  assertAllowedValue(
    dayFormat,
    ["numeric", "2-digit"],
    "day format for standard mode"
  );
  if (weekdayFormat !== undefined) {
    assertAllowedValue(
      weekdayFormat,
      ["short", "long"],
      "weekday format for standard mode"
    );
  }
  if (hourFormat !== undefined) {
    assertAllowedValue(
      hourFormat,
      ["numeric", "2-digit"],
      "hour format for standard mode"
    );
  }
  if (minuteFormat !== undefined) {
    assertAllowedValue(
      minuteFormat,
      ["numeric", "2-digit"],
      "minute format for standard mode"
    );
  }
  if (secondFormat !== undefined) {
    assertAllowedValue(
      secondFormat,
      ["numeric", "2-digit"],
      "second format for standard mode"
    );
  }

  const day = date.getDate();
  const monthIndex = date.getMonth();
  const year = date.getFullYear();
  const yearSuffix = isBn ? " খ্রিস্টাব্দ" : "";

  const dayStr =
    dayFormat === "2-digit"
      ? String(day).padStart(2, "0")
      : isBn
        ? banglaDayOrdinal(day)
        : englishDayOrdinal(day);

  const monthNames = isBn
    ? monthFormat === "short"
      ? BANGLA_MONTHS_SHORT
      : BANGLA_MONTHS_FULL
    : monthFormat === "short"
      ? ENGLISH_MONTHS_SHORT
      : ENGLISH_MONTHS_FULL;
  const monthStr = monthNames[monthIndex]!;

  const yearStr =
    yearFormat === "2-digit" ? String(year).slice(-2) : String(year);

  const datePart = `${dayStr} ${monthStr} ${yearStr}${yearSuffix}`;
  const weekdayNames = isBn
    ? weekdayFormat === "short"
      ? BANGLA_WEEKDAYS_SHORT
      : BANGLA_WEEKDAYS_FULL
    : weekdayFormat === "short"
      ? ENGLISH_WEEKDAYS_SHORT
      : ENGLISH_WEEKDAYS_FULL;
  const weekdayPart =
    weekdayFormat !== undefined ? `${weekdayNames[date.getDay()]!}, ` : "";

  let timePart = "";
  if (shouldIncludeTime) {
    const useHour12 = normalizedOptions.hour12 ?? false;
    const hours24 = date.getHours();
    const hours = useHour12 ? hours24 % 12 || 12 : hours24;
    const resolvedHourFormat = hourFormat ?? "numeric";
    const resolvedMinuteFormat =
      minuteFormat ?? (secondFormat !== undefined ? "2-digit" : undefined);
    const hourStr = formatNumericValue(hours, resolvedHourFormat);
    const minuteStr =
      resolvedMinuteFormat !== undefined
        ? `:${formatNumericValue(date.getMinutes(), resolvedMinuteFormat)}`
        : "";
    const secondStr =
      secondFormat !== undefined
        ? `:${formatNumericValue(date.getSeconds(), secondFormat)}`
        : "";
    const meridiem = useHour12 ? ` ${getMeridiem(hours24, locale, false)}` : "";

    timePart = `${hourStr}${minuteStr}${secondStr}${meridiem}`;
  }

  const formatted = `${weekdayPart}${datePart}${timePart ? `, ${timePart}` : ""}`;
  return isBn ? toBanglaDigits(formatted) : formatted;
}

function formatPatternYear(year: number, locale: "en-BD" | "bn-BD"): string {
  const formatted =
    year >= 0 ? String(year).padStart(4, "0") : formatExpandedYear(year);
  return locale === "bn-BD" ? toBanglaDigits(formatted) : formatted;
}

function formatPatternCore(
  input: DateInput,
  template: string,
  locale: "en-BD" | "bn-BD" = "en-BD"
): string {
  const date = toDate(input);
  const isBn = locale === "bn-BD";

  const numeric = (value: number): string =>
    formatPatternNumericValue(value, locale, "numeric");
  const padded = (value: number): string =>
    formatPatternNumericValue(value, locale, "2-digit");

  const resolveToken = (token: string): string => {
    switch (token) {
      case "dddd":
        return (isBn ? BANGLA_WEEKDAYS_FULL : ENGLISH_WEEKDAYS_FULL)[
          date.getDay()
        ]!;
      case "ddd":
        return (isBn ? BANGLA_WEEKDAYS_SHORT : ENGLISH_WEEKDAYS_SHORT)[
          date.getDay()
        ]!;
      case "MMMM":
        return (isBn ? BANGLA_MONTHS_FULL : ENGLISH_MONTHS_FULL)[
          date.getMonth()
        ]!;
      case "MMM":
        return (isBn ? BANGLA_MONTHS_SHORT : ENGLISH_MONTHS_SHORT)[
          date.getMonth()
        ]!;
      case "MM":
        return padded(date.getMonth() + 1);
      case "M":
        return numeric(date.getMonth() + 1);
      case "DD":
        return padded(date.getDate());
      case "D":
        return numeric(date.getDate());
      case "YYYY":
        return formatPatternYear(date.getFullYear(), locale);
      case "YY":
        return padded(Math.abs(date.getFullYear()) % 100);
      case "HH":
        return padded(date.getHours());
      case "H":
        return numeric(date.getHours());
      case "hh":
        return padded(date.getHours() % 12 || 12);
      case "h":
        return numeric(date.getHours() % 12 || 12);
      case "mm":
        return padded(date.getMinutes());
      case "m":
        return numeric(date.getMinutes());
      case "ss":
        return padded(date.getSeconds());
      case "s":
        return numeric(date.getSeconds());
      default:
        return getMeridiem(date.getHours(), locale, token === "a");
    }
  };

  const replaceTokens = (segment: string): string =>
    segment.replace(PATTERN_TOKENS, resolveToken);

  let formatted = "";
  let cursor = 0;

  while (cursor < template.length) {
    const literalStart = template.indexOf("[", cursor);
    if (literalStart === -1) {
      formatted += replaceTokens(template.slice(cursor));
      break;
    }

    formatted += replaceTokens(template.slice(cursor, literalStart));
    const literalEnd = template.indexOf("]", literalStart + 1);
    if (literalEnd === -1) {
      formatted += template.slice(literalStart);
      break;
    }

    formatted += template.slice(literalStart + 1, literalEnd);
    cursor = literalEnd + 1;
  }

  return formatted;
}

function inferModeFromOptions(
  options: Exclude<ResolvableFormatOptions, { pattern: string }> | undefined,
  fallbackMode: FormatMode
): FormatMode {
  if (options === undefined) {
    return fallbackMode;
  }

  if ("mode" in options && options.mode !== undefined) {
    return options.mode;
  }

  const record = options as Record<string, unknown>;

  if (
    record.digits !== undefined ||
    record.monthFormat !== undefined ||
    record.month === "en" ||
    record.month === "bn" ||
    record.year === "en" ||
    record.year === "bn" ||
    record.day === "en" ||
    record.day === "bn"
  ) {
    return "hybrid";
  }

  if (record.timeZone !== undefined || record.hijriSystem !== undefined) {
    return "hijri";
  }

  if (record.format !== undefined || record.variant !== undefined) {
    return "bangla";
  }

  if (
    record.weekday !== undefined ||
    record.hour !== undefined ||
    record.minute !== undefined ||
    record.second !== undefined ||
    record.hour12 !== undefined ||
    record.preset !== undefined ||
    record.month === "short" ||
    record.month === "long" ||
    record.year === "numeric" ||
    record.year === "2-digit" ||
    record.day === "numeric" ||
    record.day === "2-digit"
  ) {
    return "standard";
  }

  return fallbackMode;
}

export function format(
  input: DateInput,
  options?: ResolvableFormatOptions
): string {
  if (options !== undefined) {
    if (
      options === null ||
      typeof options !== "object" ||
      Array.isArray(options)
    ) {
      throw new TypeError("format() expects an options object");
    }
  }

  const defaults = getDefaults();

  if (options && "pattern" in options && options.pattern !== undefined) {
    if ("mode" in options && options.mode !== undefined) {
      throw new TypeError(
        "Do not pass `mode` when `pattern` is provided. `pattern` formatting does not use mode."
      );
    }

    if (typeof options.pattern !== "string") {
      throw new TypeError("format() expects `pattern` to be a string");
    }

    const locale = options.locale ?? defaults.locale;
    return formatPatternCore(input, options.pattern, locale);
  }

  const resolvedMode = inferModeFromOptions(
    options as
      | Exclude<ResolvableFormatOptions, { pattern: string }>
      | undefined,
    defaults.mode
  );

  switch (resolvedMode) {
    case "standard":
      return formatDateCore(input, options as DateFormatOptions | undefined);
    case "bangla":
      return formatBanglaCalendarCore(
        input,
        options as BanglaCalendarFormatOptions | undefined
      );
    case "hijri":
      return formatHijriCalendarCore(
        input,
        options as HijriCalendarFormatOptions | undefined
      );
    case "hybrid":
      return formatHybridDateCore(
        input,
        options as HybridDateFormatOptions | undefined
      );
    default:
      throw new TypeError(`Invalid format mode: ${String(resolvedMode)}`);
  }
}

function formatBanglaCalendarCore(
  input: DateInput,
  options?: BanglaCalendarFormatOptions
): string {
  const locale = options?.locale ?? getDefaults().locale;
  const dayFormat: BanglaCalendarDayFormat = options?.format ?? "ordinal";
  const variant: BanglaCalendarDaySpokenVariant | undefined = options?.variant;
  const calendar = toBanglaCalendar(input, { locale: "en-BD" });

  if (locale === "bn-BD") {
    const monthIndex = calendar.monthIndex - 1;
    const dayOptions: BanglaDayFormatOptions = { format: dayFormat };
    if (variant !== undefined) {
      dayOptions.variant = variant;
    }
    return `${formatBanglaCalendarDay(calendar.day, dayOptions)} ${BANGLA_CALENDAR_MONTHS[monthIndex]!} ${toBanglaDigits(calendar.year)} বঙ্গাব্দ`;
  }

  return `${englishDayOrdinal(calendar.day)} ${calendar.month} ${calendar.year}`;
}

function formatHijriCalendarCore(
  input: DateInput,
  options?: HijriCalendarFormatOptions
): string {
  const locale = options?.locale ?? getDefaults().locale;

  if (locale === "bn-BD") {
    const calendar = toHijriCalendar(input, {
      locale: "bn-BD",
      ...(options?.timeZone !== undefined && { timeZone: options.timeZone }),
      ...(options?.hijriSystem !== undefined && {
        hijriSystem: options.hijriSystem
      })
    });
    const year = toBanglaDigits(calendar.year);
    const day = Number(toEnglishDigits(calendar.day));
    return `${hijriBanglaDayOrdinal(day)} ${calendar.month} ${year} হিজরি`;
  }

  const calendar = toHijriCalendar(input, {
    locale: "en-BD",
    ...(options?.timeZone !== undefined && { timeZone: options.timeZone }),
    ...(options?.hijriSystem !== undefined && {
      hijriSystem: options.hijriSystem
    })
  });
  return `${englishDayOrdinal(calendar.day)} ${calendar.month} ${calendar.year} AH`;
}

function formatHybridDateCore(
  input: DateInput,
  options?: HybridDateFormatOptions
): string {
  const date = toDate(input);
  const digitLang = options?.digits ?? "en";
  const monthLang = options?.month ?? "bn";
  const yearLang = options?.year ?? "en";
  const dayLang = options?.day ?? digitLang;
  const monthFormat = options?.monthFormat ?? "long";

  assertAllowedValue(
    digitLang,
    ["en", "bn"],
    "digits language for hybrid mode"
  );
  assertAllowedValue(monthLang, ["en", "bn"], "month language for hybrid mode");
  assertAllowedValue(yearLang, ["en", "bn"], "year language for hybrid mode");
  assertAllowedValue(dayLang, ["en", "bn"], "day language for hybrid mode");
  assertAllowedValue(
    monthFormat,
    ["short", "long"],
    "month format for hybrid mode"
  );

  const day = date.getDate();
  const monthIndex = date.getMonth();
  const year = date.getFullYear();

  const monthNames =
    monthLang === "bn"
      ? monthFormat === "short"
        ? BANGLA_MONTHS_SHORT
        : BANGLA_MONTHS_FULL
      : monthFormat === "short"
        ? ENGLISH_MONTHS_SHORT
        : ENGLISH_MONTHS_FULL;

  const dayStr = dayLang === "bn" ? toBanglaDigits(day) : String(day);
  const monthStr = monthNames[monthIndex]!;
  const yearStr = yearLang === "bn" ? toBanglaDigits(year) : String(year);

  return `${dayStr} ${monthStr} ${yearStr}`;
}
