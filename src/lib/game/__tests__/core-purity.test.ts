import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The architectural rule this repo is built on: `src/lib/game/` is the rules core, and it
 * stays pure. No React, no DOM, no Next, no browser globals.
 *
 * Why it is worth a test rather than a convention: the core is the only half of this
 * codebase with a real oracle (property tests over invariants). The moment a rule moves
 * into a component it becomes untestable-in-practice, and the project quietly loses the
 * thing that lets agents move fast in it. Purity is what keeps the oracle possible.
 */

const CORE_DIR = join(process.cwd(), "src", "lib", "game");

const FORBIDDEN: ReadonlyArray<{ readonly re: RegExp; readonly what: string }> = [
  { re: /\bfrom\s+["']react(-dom)?["']/, what: "a react import" },
  { re: /\bfrom\s+["']next\//, what: "a next/* import" },
  { re: /\bfrom\s+["']maplibre-gl["']/, what: "a maplibre import" },
  { re: /\b(document|window|localStorage|navigator)\s*\./, what: "a browser global" },
];

export function findImpurities(source: string): string[] {
  return FORBIDDEN.filter(({ re }) => re.test(source)).map(({ what }) => what);
}

function coreSourceFiles(dir: string): string[] {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return []; // core not created yet
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      return entry === "__tests__" ? [] : coreSourceFiles(full);
    }
    return entry.endsWith(".ts") && !entry.endsWith(".d.ts") ? [full] : [];
  });
}

describe("rules core purity", () => {
  /**
   * NOTE: today this iterates an EMPTY set, because Wave 0 ships no game logic. An
   * assertion over nothing is vacuous, and a green test that cannot fail is not an oracle
   * — so the second test below feeds the checker a known-bad source and requires it to
   * reject it. That is what makes this file meaningful before the core exists.
   */
  it("every file in src/lib/game is free of React, DOM and Next", () => {
    const offenders = coreSourceFiles(CORE_DIR)
      .map((file) => ({ file, found: findImpurities(readFileSync(file, "utf8")) }))
      .filter(({ found }) => found.length > 0)
      .map(({ file, found }) => `${file.replace(process.cwd() + "/", "")}: ${found.join(", ")}`);

    expect(offenders).toEqual([]);
  });

  it("the checker actually rejects impure source (so the test above can fail)", () => {
    expect(findImpurities(`import { useState } from "react";`)).toContain("a react import");
    expect(findImpurities(`const w = window.innerWidth;`)).toContain("a browser global");
    expect(findImpurities(`export const add = (a: number, b: number) => a + b;`)).toEqual([]);
  });
});
