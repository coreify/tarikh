import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import * as tarikh from "../src";

const root = new URL("../", import.meta.url);
const readme = await readFile(new URL("README.md", root), "utf8");
const repositoryFile =
  /https:\/\/(?:raw\.githubusercontent\.com\/coreify\/tarikh\/main|github\.com\/coreify\/tarikh\/blob\/main)\/([^)"\s]+)/g;

function evaluate(expression: string): unknown {
  const names = Object.keys(tarikh);
  const run = new Function(...names, `return (${expression})`) as (
    ...values: unknown[]
  ) => unknown;
  return run(...Object.values(tarikh));
}

function findExamples(): [string, string][] {
  return [...readme.matchAll(/```ts\n([\s\S]*?)```/g)].flatMap(([, block]) =>
    block!
      .split(/\n\n/)
      .map((part) => part.match(/^([\s\S]+?);\n\/\/ (.+)\s*$/))
      .filter((match) => match !== null)
      .map((match): [string, string] => [
        match[1]!.replace(/\)!/g, ")"),
        match[2]!
      ])
  );
}

describe("README", () => {
  it("has examples to check", () => {
    expect(findExamples()).toHaveLength(5);
  });

  it.each(findExamples())("%s gives %s", (expression, expected) => {
    expect(evaluate(expression)).toEqual(evaluate(expected));
  });

  it("states the real defaults", () => {
    for (const [name, value] of Object.entries(tarikh.getDefaults())) {
      const row = readme.match(new RegExp(`^\\| \`${name}\` .*$`, "m"))?.[0];
      expect(row).toBeDefined();
      if (value !== undefined) expect(row).toContain(`\`"${value}"\``);
    }
  });

  it("links to repository files that exist", async () => {
    const files = [...readme.matchAll(repositoryFile)].map(
      (match) => match[1]!
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      await expect(readFile(new URL(file, root))).resolves.toBeTruthy();
    }
  });
});
