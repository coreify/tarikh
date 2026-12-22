import {
  BANGLA_CALENDAR_MONTHS,
  BANGLA_CALENDAR_MONTHS_EN,
  BANGLA_MONTHS_FULL,
  BANGLA_MONTHS_SHORT,
  ENGLISH_MONTHS_FULL,
  ENGLISH_MONTHS_SHORT
} from "./constants";

const GREGORIAN_MONTH_ALIASES: Readonly<Record<string, number>> = {
  jan: 0,
  "jan.": 0,
  january: 0,
  feb: 1,
  "feb.": 1,
  february: 1,
  mar: 2,
  "mar.": 2,
  march: 2,
  apr: 3,
  "apr.": 3,
  april: 3,
  may: 4,
  jun: 5,
  "jun.": 5,
  june: 5,
  jul: 6,
  "jul.": 6,
  july: 6,
  aug: 7,
  "aug.": 7,
  august: 7,
  sep: 8,
  sept: 8,
  "sep.": 8,
  "sept.": 8,
  september: 8,
  oct: 9,
  "oct.": 9,
  october: 9,
  nov: 10,
  "nov.": 10,
  november: 10,
  dec: 11,
  "dec.": 11,
  december: 11,
  জানুয়ারি: 0,
  জানুয়ারি: 0,
  ফেব্রুয়ারি: 1,
  ফেব্রুয়ারি: 1,
  মার্চ: 2,
  এপ্রিল: 3,
  মে: 4,
  জুন: 5,
  জুলাই: 6,
  আগস্ট: 7,
  অগাস্ট: 7,
  সেপ্টেম্বর: 8,
  সেপ্টেম্বার: 8,
  অক্টোবর: 9,
  নভেম্বর: 10,
  নভেম্বার: 10,
  ডিসেম্বর: 11,
  ডিসেম্বার: 11
};

const BANGLA_CALENDAR_EN_ALIASES: Readonly<Record<string, number>> = {
  baishakh: 1,
  boishakh: 1,
  boishak: 1,
  boisakh: 1,
  jaishtho: 2,
  jaishtha: 2,
  jaistha: 2,
  joishtho: 2,
  jyoishtho: 2,
  jyoistho: 2,
  jyeshtho: 2,
  ashar: 3,
  asadh: 3,
  asharh: 3,
  srabon: 4,
  shraban: 4,
  shrabon: 4,
  sraban: 4,
  bhadro: 5,
  ashin: 6,
  ashwin: 6,
  ashshin: 6,
  kartik: 7,
  ograyon: 8,
  ograyan: 8,
  ogrohayon: 8,
  ograhayon: 8,
  agrahayan: 8,
  aghrayan: 8,
  pous: 9,
  poush: 9,
  mag: 10,
  magh: 10,
  falgoon: 11,
  falgun: 11,
  choitra: 12,
  chaitra: 12,
  choitro: 12
};

const BANGLA_CALENDAR_BN_ALIASES: Readonly<Record<string, number>> = {
  বৈশাখ: 1,
  জ্যৈষ্ঠ: 2,
  জৈষ্ঠ: 2,
  আষাঢ়: 3,
  আষাঢ: 3,
  শ্রাবণ: 4,
  ভাদ্র: 5,
  আশ্বিন: 6,
  কার্তিক: 7,
  অগ্রহায়ণ: 8,
  অগ্রহায়ণ: 8,
  অঘ্রাণ: 8,
  অগ্রায়ণ: 8,
  অগ্রায়ণ: 8,
  পৌষ: 9,
  পৌস: 9,
  মাঘ: 10,
  ফাল্গুন: 11,
  চৈত্র: 12
};

export interface MonthMatch {
  index: number;
  canonical: boolean;
}

type MonthLookup = ReadonlyMap<string, MonthMatch>;

let gregorianLookup: MonthLookup | undefined;
let banglaLookup: MonthLookup | undefined;

function normalizeMonthName(name: string): string {
  return name.replace(/,$/, "").toLowerCase().normalize("NFC");
}

function buildLookup(
  canonicalLists: readonly (readonly string[])[],
  aliases: readonly Readonly<Record<string, number>>[],
  aliasBase: number
): MonthLookup {
  const lookup = new Map<string, MonthMatch>();

  for (const names of canonicalLists) {
    names.forEach((name, index) => {
      lookup.set(normalizeMonthName(name), { index, canonical: true });
    });
  }

  for (const group of aliases) {
    for (const [name, value] of Object.entries(group)) {
      const key = normalizeMonthName(name);
      if (!lookup.has(key)) {
        lookup.set(key, { index: value - aliasBase, canonical: false });
      }
    }
  }

  return lookup;
}

export function findGregorianMonth(name: string): MonthMatch | undefined {
  gregorianLookup ??= buildLookup(
    [
      ENGLISH_MONTHS_FULL,
      ENGLISH_MONTHS_SHORT,
      BANGLA_MONTHS_FULL,
      BANGLA_MONTHS_SHORT
    ],
    [GREGORIAN_MONTH_ALIASES],
    0
  );
  return gregorianLookup.get(normalizeMonthName(name));
}

export function findBanglaMonth(name: string): MonthMatch | undefined {
  banglaLookup ??= buildLookup(
    [BANGLA_CALENDAR_MONTHS, BANGLA_CALENDAR_MONTHS_EN],
    [BANGLA_CALENDAR_BN_ALIASES, BANGLA_CALENDAR_EN_ALIASES],
    1
  );
  return banglaLookup.get(normalizeMonthName(name));
}
