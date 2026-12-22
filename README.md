<div align="center">

<img src="https://raw.githubusercontent.com/coreify/tarikh/main/.github/images/icon.png" alt="" width="96" height="96">

# Tarikh

Tarikh (তারিখ) is Bangla for “date”.<br>
Format, convert and parse Bangla, Hijri and English dates in JavaScript, TypeScript and React.

[![npm](https://img.shields.io/npm/v/@coreify/tarikh?color=1aadeb&labelColor=10212c)](https://www.npmjs.com/package/@coreify/tarikh)
[![CI](https://img.shields.io/github/actions/workflow/status/coreify/tarikh/ci.yml?branch=main&label=tests&labelColor=10212c)](https://github.com/coreify/tarikh/actions/workflows/ci.yml)
[![License](https://img.shields.io/npm/l/@coreify/tarikh?color=1aadeb&labelColor=10212c)](https://github.com/coreify/tarikh/blob/main/LICENSE)

[Website](https://tarikh.js.org) · [Get started](https://tarikh.js.org/docs/getting-started) · [Examples](https://tarikh.js.org/docs/reference/examples) · [Changelog](https://github.com/coreify/tarikh/blob/main/CHANGELOG.md)

</div>

## One date, three calendars

Give Tarikh a date and get it in the Bangla, Hijri or English calendar, in Bangla or English text and digits.

<img src="https://raw.githubusercontent.com/coreify/tarikh/main/.github/images/calendars.png" alt="A calendar sheet showing 23 December 2026 as 8 Poush 1433 in Bangla, 14 Rajab in Hijri, and the code that produced it" width="800">

## Say how the date should read

Pick a mode, or write your own pattern. These results all come from 14 April 2026.

<img src="https://raw.githubusercontent.com/coreify/tarikh/main/.github/images/formats.png" alt="Five sets of format options next to the text each one produces, in English and Bangla" width="800">

## Quick start

```bash
npm install @coreify/tarikh
```

```ts
import { format, fromNow, parseDate, toBanglaCalendar } from "@coreify/tarikh";

format("2026-04-14", { mode: "bangla", locale: "bn-BD" });
// "১লা বৈশাখ ১৪৩৩ বঙ্গাব্দ"

format("2026-04-14", { mode: "hijri" });
// "26th Shawwal 1447 AH"

toBanglaCalendar("2026-04-14");
// { day: 1, month: "Baishakh", monthIndex: 1, year: 1433 }

fromNow("2026-04-13", {
  baseDate: "2026-04-14",
  numeric: "auto",
  locale: "bn-BD"
});
// "গতকাল"

format(parseDate("১৭ চৈত্র ১৪৩২", { calendar: "bangla" })!);
// "31st Mar 2026"
```

In React, import the components. Each one renders a `<time>` element and also works in server components.

```tsx
import { Tarikh } from "@coreify/tarikh/react";

<Tarikh value="2026-04-14" />
<Tarikh.Bangla value="2026-04-14" locale="bn-BD" />
<Tarikh.Hijri value="2026-04-14" locale="bn-BD" />
<Tarikh.Relative value="2026-04-13" baseDate="2026-04-14" />
```

## And the rest

| Feature               | Details                                                                                                                                                |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Parsing**           | Reads Bangla digits, Bangla months and mixed spellings. [Strict mode](https://tarikh.js.org/docs/utilities/parsing) tells you why it refused something |
| **Relative time**     | [`fromNow()`](https://tarikh.js.org/docs/utilities/relative-time) says yesterday, গতকাল or 2h ago                                                      |
| **Mixed languages**   | [Hybrid mode](https://tarikh.js.org/docs/formatting/hybrid-formatting) sets the language of the day, month and year separately                         |
| **Your own patterns** | [Tokens](https://tarikh.js.org/docs/formatting/pattern-formatting) such as `DD MMM YYYY`, with `[text]` kept as written                                |
| **Date helpers**      | [Add days, months or years](https://tarikh.js.org/docs/utilities/date-helpers), and find the start or end of a day, month or year                      |
| **Digits**            | [`toBanglaDigits()` and `toEnglishDigits()`](https://tarikh.js.org/docs/utilities/digits) change only the numbers                                      |
| **Types**             | The locale you pass decides whether [TypeScript](https://tarikh.js.org/docs/reference/types) gives you numbers or Bangla text                          |

Tarikh works in browsers and in Node.js 18 or higher, with `import` or `require`. It installs no other packages and makes no network requests.

## Settings

Set these once with `setDefaults()`, or pass them to a single call.

| Setting       | Default              | Purpose                                                                              |
| ------------- | -------------------- | ------------------------------------------------------------------------------------ |
| `locale`      | `"en-BD"`            | Language of the text. Use `"bn-BD"` for Bangla                                       |
| `mode`        | `"standard"`         | `"standard"`, `"bangla"`, `"hijri"` or `"hybrid"`                                    |
| `month`       | Depends on `locale`  | `"short"` or `"long"` month names in standard mode. English is short, Bangla is long |
| `timeZone`    | `"Asia/Dhaka"`       | Time zone for Hijri dates. `"UTC"` is the other choice                               |
| `hijriSystem` | `"islamic-umalqura"` | How Hijri dates are calculated. `"islamic-civil"` is the other choice                |

## Before you rely on it

- **Bangla dates** follow the calendar used in Bangladesh, with the month lengths it adopted in 1426 (2019). The calendar used in West Bengal can differ by a day.
- **Hijri dates** are calculated. They can differ by a day from the date announced after a local moon sighting.
- **On a server**, `setDefaults()` changes every visitor's dates. Call it once at startup, and pass `locale` to each call when it depends on the visitor.
- **`Tarikh.Relative`** needs a fixed `baseDate` when you render on a server, so the server and the browser show the same text.
- **`DD/MM/YYYY` text** is not parsed, because it cannot be told apart from `MM/DD/YYYY`.

## Links

[Website](https://tarikh.js.org) · [Report a bug](https://github.com/coreify/tarikh/issues) · [Contribute](https://github.com/coreify/tarikh/blob/main/CONTRIBUTING.md) · [MIT license](https://github.com/coreify/tarikh/blob/main/LICENSE)
