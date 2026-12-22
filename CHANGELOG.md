# Changelog

All notable changes to this package are documented in this file.

## 1.2.0 - 2026-12-23

### Changed output

- Bangla calendar now follows the revision Bangladesh adopted in 1426 (2019): Ashshin has 31 days and Falgun has 29, or 30 in leap years. Dates from mid-October to mid-March move back by one day, so 16 December 2026 is 1 Poush 1433. Years before 1426 keep the earlier rules. `BANGLA_CALENDAR_MONTH_DAYS` holds the revised lengths.
- Date-only strings now give the same Hijri date in every time zone. `timeZone` still applies to timestamps and `Date` objects.
- `fromNow()` with `numeric: "auto"` says "yesterday", "last month" or "last year" only when that is true on the calendar.
- `YYYY` pads years below 1000 to four digits.

### Fixed

- `setDefaults()` now reaches the components in `@coreify/tarikh/react`.
- `Tarikh.Bangla`, `Tarikh.Hijri` and `Tarikh.Relative` work in React Server Components. They were undefined there because the entry was marked `"use client"`.
- Custom `fromNow()` thresholds no longer change how units are counted.
- Local times skipped by daylight saving move forward instead of being read as UTC.
- Bangla calendar conversion works for Gregorian years below 100.
- `<time dateTime>` keeps the time when the value uses Bangla digits, and pads years below 1000.
- Bangla month names parse in both Unicode forms, in loose and strict mode.
- Bangla day values such as `1e1` and `0x5` are rejected.
- `addDays()` and the other arithmetic helpers throw a `TypeError` for non-numbers instead of returning a wrong date.
- `getBanglaMonth()` throws for non-integers, and `format()` throws for a `pattern` that is not a string.
- `Date` objects from other realms, such as iframes and test environments, are accepted.
- Error messages shorten long input.

### Performance and packaging

- Hijri formatting reuses its `Intl` formatters.
- The React entry shares its code with the main entry instead of bundling a second copy.
- CommonJS users get matching type declarations, and `prepack` now really builds before publishing.

## 1.1.0 - 2026-04-01

- Tightened `format()` contract for token patterns:
  - Passing both `pattern` and `mode` now throws at runtime.
  - `PatternFormatOptions` now disallows `mode` in TypeScript (`mode?: never`).
- Added pattern literal escaping with square brackets, for example:
  - `format(date, { pattern: "[Today at] h:mm a" })`.
- Hardened parsing and tests:
  - Strict timezone offset bounds validation.
  - Additional parser and React `<time dateTime>` contract coverage.
