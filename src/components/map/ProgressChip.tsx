"use client";

import { formatPercent } from "@/lib/game/progress";

/**
 * The single home for progress: a capsule at bottom-centre, on the same baseline as the
 * circular controls either side of it, so the chrome costs the map one strip rather than
 * three separate intrusions.
 *
 * Deliberately NOT `backdrop-blur`. Every frosted map chip in the wild gets its look by
 * blurring a legible mid-tone map underneath; our canvas is near-black fog, where a blur has
 * nothing to sample and the capsule collapses into a slightly-different black. So: an
 * explicit raised surface with its own opacity floor and a hairline border.
 */
export function ProgressChip({ fraction }: { fraction: number }) {
  return (
    <div
      className="pointer-events-none absolute bottom-6 left-1/2 z-10 -translate-x-1/2 rounded-full border border-white/15 bg-neutral-900/90 px-5 py-2.5 text-sm shadow-lg shadow-black/40"
      role="status"
      aria-live="polite"
    >
      <span className="font-semibold tabular-nums text-[#ffb545]">{formatPercent(fraction)}</span>
      <span className="ml-2 text-neutral-400">of NYC revealed</span>
    </div>
  );
}
