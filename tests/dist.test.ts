import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, describe, expect, it } from "vitest";
import type * as coreSource from "../src";
import type * as reactSource from "../src/react";

type Core = typeof coreSource;
type ReactEntry = typeof reactSource;

const require = createRequire(import.meta.url);
const root = new URL("../", import.meta.url);
const distUrl = (file: string): string => new URL(`dist/${file}`, root).href;

const builds: [string, Core, ReactEntry][] = [
  [
    "ESM",
    (await import(distUrl("index.js"))) as Core,
    (await import(distUrl("react.js"))) as ReactEntry
  ],
  [
    "CommonJS",
    require("../dist/index.cjs") as Core,
    require("../dist/react.cjs") as ReactEntry
  ]
];

afterAll(() => {
  for (const [, core] of builds) core.setDefaults({ locale: null });
});

describe("built package", () => {
  it.each(builds)("shares defaults with React in %s", (_, core, react) => {
    core.setDefaults({ locale: "bn-BD" });
    expect(
      renderToStaticMarkup(createElement(react.Tarikh, { value: "2026-03-31" }))
    ).toContain("৩১শে মার্চ ২০২৬ খ্রিস্টাব্দ");
  });

  it.each(["react.js", "react.cjs"])(
    "keeps %s usable in server components",
    async (file) => {
      const content = await readFile(new URL(`dist/${file}`, root), "utf8");
      expect(content).not.toContain("use client");
      expect(content).not.toMatch(/\buse(State|Effect|Ref|Context)\b/);
    }
  );

  it("points every export at a real file", async () => {
    const manifest = JSON.parse(
      await readFile(new URL("package.json", root), "utf8")
    ) as { exports: Record<string, unknown> };
    const paths = JSON.stringify(manifest.exports).match(/\.\/[^"]+\.\w+/g)!;
    for (const path of paths) {
      await expect(readFile(new URL(path, root))).resolves.toBeTruthy();
    }
  });
});
