/**
 * The rules core. Pure data and pure functions only - no React, no DOM, no MapLibre.
 * Enforced by src/lib/game/__tests__/core-purity.test.ts.
 */

/** Stable NYC DCP neighborhood code, e.g. "BK0101" (Greenpoint). The persistence key. */
export type NeighborhoodId = string;

/**
 * DCP's classification. Every value is fog and every value is revealable - this exists for
 * texture and for later waves, NOT to gate scoring. See `percentRevealed` for why.
 */
export type NeighborhoodKind =
  | "residential" // "0" - 197 of 262
  | "park" // "9" - 40
  | "cemetery" // "7" - 14
  | "special" // "6" - 8 (Brooklyn Navy Yard, the UN, Fort Hamilton)
  | "airport" // "8" - 2 (JFK, LaGuardia)
  | "island"; // "5" - 1 (Rikers Island)

export const KIND_BY_NTA_TYPE: Readonly<Record<string, NeighborhoodKind>> = {
  "0": "residential",
  "5": "island",
  "6": "special",
  "7": "cemetery",
  "8": "airport",
  "9": "park",
};

export interface Neighborhood {
  readonly id: NeighborhoodId;
  readonly name: string;
  readonly borough: string;
  readonly kind: NeighborhoodKind;
  /** Square miles, from DCP's planar `shape_area` measured BEFORE simplification. */
  readonly area: number;
}
