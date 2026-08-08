"use client";

import type { Neighborhood } from "@/lib/game/types";

/**
 * The neighborhood name, in a fixed top-left safe area - never typeset inside the polygon.
 *
 * Two reasons, both learned from other products rather than guessed: a name set inside an
 * irregular polygon gets clipped by its own geometry and has to fight whatever is underneath,
 * and at 262 neighborhoods on-polygon labels would be a wall of text. A heavy-outlined label
 * in a fixed corner is legible against anything and only ever shows one thing at a time.
 */
export function HoverLabel({ neighborhood }: { neighborhood: Neighborhood | null }) {
  if (!neighborhood) return null;
  return (
    <div className="pointer-events-none absolute left-6 top-6 z-10 max-w-[min(22rem,60vw)]">
      <div className="rounded-lg border border-white/15 bg-neutral-900/90 px-3.5 py-2 shadow-lg shadow-black/40">
        <div className="text-sm font-semibold leading-snug text-neutral-50">
          {neighborhood.name}
        </div>
        <div className="mt-0.5 text-xs text-neutral-400">
          {neighborhood.borough} &middot; {neighborhood.area.toFixed(2)} sq mi
        </div>
      </div>
    </div>
  );
}
