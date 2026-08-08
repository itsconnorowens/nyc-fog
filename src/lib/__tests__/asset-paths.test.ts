import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guard: no root-absolute asset reference may bypass `asset()`.
 *
 * The site is served from a basePath (`/nyc-fog/` on GitHub Pages). `next/link` applies it;
 * a literal `src="/foo.svg"` does not, so the request 404s in production while the build,
 * CI and the page's own HTTP status all stay green. The template's logos shipped broken
 * exactly this way on the first deploy — found by loading the page, not by any check.
 *
 * `src={asset("/foo.svg")}` uses braces, so it does not match the flagged pattern.
 */

const SRC = join(process.cwd(), "src");
const OFFENDING = /\bsrc="\//;

function tsxFiles(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return entry === "__tests__" ? [] : tsxFiles(full);
    return entry.endsWith(".tsx") ? [full] : [];
  });
}

describe("asset paths respect basePath", () => {
  it("no .tsx file hardcodes a root-absolute src", () => {
    const offenders = tsxFiles(SRC)
      .filter((file) => OFFENDING.test(readFileSync(file, "utf8")))
      .map((file) => file.replace(process.cwd() + "/", ""));

    expect(offenders).toEqual([]);
  });

  it("the pattern actually matches the bug it exists to catch", () => {
    expect(OFFENDING.test(`<Image src="/next.svg" alt="" />`)).toBe(true);
    expect(OFFENDING.test(`<Image src={asset("/next.svg")} alt="" />`)).toBe(false);
  });
});
