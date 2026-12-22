import vm from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  BANGLA_CALENDAR_MONTHS,
  BANGLA_CALENDAR_MONTH_DAYS,
  BANGLA_MONTHS_FULL,
  BANGLA_MONTHS_SHORT,
  addDays,
  addMonths,
  format,
  formatBanglaCalendarDay,
  fromBanglaCalendar,
  fromNow,
  getBanglaMonth,
  parseDate,
  parseDateDetailed,
  setDefaults,
  toBanglaCalendar,
  toDate,
  toHijriCalendar
} from "../src";
import { Tarikh } from "../src/react";

function composeNukta(text: string): string {
  return text
    .replace(/\u09AF\u09BC/g, "\u09DF")
    .replace(/\u09A1\u09BC/g, "\u09DC")
    .replace(/\u09A2\u09BC/g, "\u09DD");
}

afterEach(() => {
  vi.unstubAllEnvs();
  setDefaults({ locale: null, mode: null, month: null });
});

describe("Bangladesh calendar revision", () => {
  it.each([
    ["2019-10-16", "31st Ashshin 1426"],
    ["2019-10-17", "1st Kartik 1426"],
    ["2020-02-14", "1st Falgun 1426"],
    ["2020-02-29", "16th Falgun 1426"],
    ["2020-03-14", "30th Falgun 1426"],
    ["2026-02-21", "8th Falgun 1432"],
    ["2026-03-26", "12th Chaitra 1432"],
    ["2026-12-16", "1st Poush 1433"],
    ["2018-12-16", "2nd Poush 1425"],
    ["2019-02-13", "1st Falgun 1425"]
  ])("formats %s as %s", (input, expected) => {
    expect(format(input, { mode: "bangla" })).toBe(expected);
  });

  it("covers a full year", () => {
    const total = BANGLA_CALENDAR_MONTH_DAYS.reduce<number>(
      (sum, days) => sum + days,
      0
    );
    expect(total).toBe(365);
  });

  it("advances one day at a time and round-trips", () => {
    for (const startYear of [1, 95, 1899, 2016, 2095]) {
      const cursor = new Date(2000, 0, 1, 12);
      cursor.setFullYear(startYear, 0, 1);
      let previous = toBanglaCalendar(cursor);
      for (let index = 0; index < 366 * 5; index += 1) {
        cursor.setDate(cursor.getDate() + 1);
        const current = toBanglaCalendar(cursor);
        const continues =
          current.day === previous.day + 1 &&
          current.monthIndex === previous.monthIndex;
        expect(continues || current.day === 1).toBe(true);
        const restored = fromBanglaCalendar(
          current.day,
          current.monthIndex,
          current.year
        );
        expect(restored.toDateString()).toBe(cursor.toDateString());
        previous = current;
      }
    }
  });
});

describe("time zones", () => {
  it("moves skipped local times forward", () => {
    vi.stubEnv("TZ", "America/New_York");
    expect(parseDate("2026-03-08T02:30:00")!.toISOString()).toBe(
      "2026-03-08T07:30:00.000Z"
    );
  });

  it("keeps the calendar day when midnight does not exist", () => {
    vi.stubEnv("TZ", "America/Sao_Paulo");
    expect(format("2018-11-04")).toBe("4th Nov 2018");
  });

  it.each(["Asia/Tokyo", "Pacific/Kiritimati", "America/Los_Angeles", "UTC"])(
    "keeps date-only Hijri output stable in %s",
    (zone) => {
      vi.stubEnv("TZ", zone);
      expect(format("2026-03-31", { mode: "hijri" })).toBe(
        "12th Shawwal 1447 AH"
      );
      expect(toHijriCalendar("2026-03-31", { timeZone: "UTC" }).day).toBe(12);
    }
  );

  it("still applies the Hijri time zone to timestamps", () => {
    const input = "2026-03-30T18:00:00Z";
    expect(toHijriCalendar(input).day).toBe(12);
    expect(toHijriCalendar(input, { timeZone: "UTC" }).day).toBe(11);
  });
});

describe("relative time", () => {
  const baseDate = "2026-03-31T12:00:00";

  it("counts real units with custom thresholds", () => {
    expect(
      fromNow("2026-03-31T07:00:00", {
        baseDate,
        threshold: { hour: 7_200_000 }
      })
    ).toBe("5 hours ago");
    expect(
      fromNow("2026-03-31T11:58:20", {
        baseDate,
        threshold: { minute: 45_000 }
      })
    ).toBe("1 minute ago");
    expect(
      fromNow("2026-03-31T11:59:10", {
        baseDate,
        threshold: { minute: 45_000 }
      })
    ).toBe("1 minute ago");
  });

  it("uses natural words only when they match the calendar", () => {
    expect(
      fromNow("2026-03-29T23:00:00", {
        baseDate: "2026-03-31T10:00:00",
        numeric: "auto"
      })
    ).toBe("1 day ago");
    expect(
      fromNow("2024-03-15", { baseDate: "2026-02-15", numeric: "auto" })
    ).toBe("1 year ago");
    expect(
      fromNow("2025-12-15", { baseDate: "2026-02-10", numeric: "auto" })
    ).toBe("1 month ago");
    expect(
      fromNow("2025-02-15", { baseDate: "2026-02-15", numeric: "auto" })
    ).toBe("last year");
  });
});

describe("parsing", () => {
  it.each([false, true])(
    "accepts both Unicode forms of Bangla months (strict: %s)",
    (strict) => {
      for (const name of [...BANGLA_MONTHS_FULL, ...BANGLA_MONTHS_SHORT]) {
        expect(parseDate(`1 ${composeNukta(name)} 2026`, { strict })).toEqual(
          parseDate(`1 ${name} 2026`, { strict })
        );
        expect(parseDate(`1 ${name} 2026`, { strict })).not.toBeNull();
      }
      for (const name of BANGLA_CALENDAR_MONTHS) {
        expect(
          parseDate(`1 ${composeNukta(name)} 1432`, {
            calendar: "bangla",
            strict
          })
        ).not.toBeNull();
      }
    }
  );

  it.each(["1e1", "0x5", "+5", "5.0"])("rejects Bangla day %s", (day) => {
    expect(parseDate(`${day} Chaitra 1432`, { calendar: "bangla" })).toBeNull();
  });

  it("does not read object property names as months", () => {
    for (const name of ["constructor", "__proto__", "valueOf"]) {
      const result = parseDateDetailed(`1 ${name} 1432`, {
        calendar: "bangla",
        strict: true
      });
      expect(result).toMatchObject({
        success: false,
        reason: "invalid_string",
        message: "Bangla calendar month is invalid."
      });
    }
  });

  it("accepts uppercase ordinals", () => {
    expect(parseDate("1ST March 2026")).toEqual(new Date(2026, 2, 1));
  });

  it.each(["2026-02-29", "2026-13-01", "2026-00-10", "2026-01-01T24:00:00"])(
    "rejects %s",
    (input) => {
      expect(parseDate(input)).toBeNull();
    }
  );

  it("handles hostile input quickly", () => {
    const inputs = [
      `1 ${"-".repeat(100_000)}`,
      `1 ${" ".repeat(100_000)}x`,
      `${",".repeat(100_000)} a`
    ];
    const start = performance.now();
    for (const input of inputs) {
      expect(parseDate(input)).toBeNull();
      expect(parseDate(input, { calendar: "bangla" })).toBeNull();
    }
    expect(performance.now() - start).toBeLessThan(1_000);
  });

  it("shortens long input in errors", () => {
    expect(() => toDate("x".repeat(10_000))).toThrow(/^.{1,130}$/);
  });

  it("accepts Date objects from another realm", () => {
    const foreign = vm.runInNewContext("new Date(2026, 2, 31)") as Date;
    expect(foreign instanceof Date).toBe(false);
    expect(format(foreign)).toBe("31st Mar 2026");
  });
});

describe("argument checks", () => {
  it("rejects values that are not numbers", () => {
    expect(() => addDays("2026-03-10", "5" as never)).toThrow(TypeError);
    expect(() => addMonths("2026-03-10", NaN)).toThrow(TypeError);
    expect(() => getBanglaMonth(1.5)).toThrow("Invalid month number");
    expect(() => format("2026-03-10", { pattern: 5 as never })).toThrow(
      TypeError
    );
  });

  it("treats undefined options as missing", () => {
    expect(format("2026-03-31", { timeZone: undefined } as never)).toBe(
      "31st Mar 2026"
    );
  });

  it("keeps Bangla day words available", () => {
    expect(formatBanglaCalendarDay(1)).toBe("১লা");
  });
});

describe("React output", () => {
  const render = (value: string): string =>
    renderToStaticMarkup(createElement(Tarikh, { value }));

  it("keeps the time from Bangla-digit input", () => {
    expect(render("২০২৬-০৩-৩১ ১০:৩০")).toContain(
      `dateTime="${new Date(2026, 2, 31, 10, 30).toISOString()}"`
    );
  });

  it("pads early years", () => {
    expect(render("0500-01-01")).toContain('dateTime="0500-01-01"');
    expect(format("0500-01-01", { pattern: "YYYY-MM-DD" })).toBe("0500-01-01");
  });
});
