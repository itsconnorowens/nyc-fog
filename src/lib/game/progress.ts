import type { Neighborhood, NeighborhoodId } from "./types";

/**
 * How much of New York City has been revealed, as a fraction in [0, 1].
 *
 * AREA-WEIGHTED, OVER EVERY NEIGHBORHOOD. Two decisions are baked in and both were
 * deliberate:
 *
 * 1. Weighted by area, not by count. Count-weighting makes Hoffman & Swinburne Islands
 *    (0.02 sq mi) worth the same as New Springville (7.5 sq mi), so the number stops
 *    describing the picture on screen.
 *
 * 2. Every neighborhood counts, including the 65 parks, cemeteries, airports and special
 *    areas. The tempting alternative - score only the 197 residential ones - breaks the
 *    rule the design grounding was most explicit about: the percentage and the visible
 *    holes in the fog must be ONE computation, never two. If Central Park visibly clears
 *    but the number does not move, the chip is lying about the screen. The cost is that
 *    100% requires revealing JFK and Rikers Island; that is a real product question for a
 *    later wave, and the answer is to change what is revealable, not to desynchronise the
 *    number from the map.
 */
export function percentRevealed(
  neighborhoods: readonly Neighborhood[],
  revealed: ReadonlySet<NeighborhoodId>,
): number {
  let total = 0;
  let cleared = 0;
  for (const n of neighborhoods) {
    total += n.area;
    if (revealed.has(n.id)) cleared += n.area;
  }
  if (total <= 0) return 0;
  // Clamp: ids in `revealed` that are not in `neighborhoods` (a stale save after a DCP
  // republish) must never push this above 1.
  return Math.min(cleared / total, 1);
}

/**
 * The chip's label. One decimal, because whole numbers make the first several reveals read
 * as "0%" and the opening hook is watching a tiny number move at all.
 */
export function formatPercent(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}
