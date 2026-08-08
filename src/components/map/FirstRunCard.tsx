"use client";

/**
 * First-run coaching, as a compact card floating just above the progress chip.
 *
 * A card, not a bottom sheet: the instruction and its target have to be co-visible, or the
 * player must memorise the sentence, dismiss the thing, and then go find what it meant. It
 * names the literal gesture ("tap any neighborhood") rather than the goal, because a gesture
 * is executable and a goal is not.
 *
 * It carries the two-swatch key, and both leave together and permanently on the first reveal.
 * A persistent legend would be dead chrome: there are exactly two states, and once you have
 * revealed one neighborhood you have learned both.
 *
 * NOTE the copy deliberately does NOT say "nothing here yet". Every empty-state pattern worth
 * copying names an absence honestly - but we have no absence. Every neighborhood is present,
 * rendered and tappable from the first frame. The fog is the board, not an empty state.
 */
export function FirstRunCard() {
  return (
    <div className="pointer-events-none absolute bottom-20 left-1/2 z-10 w-[min(20rem,calc(100vw-3rem))] -translate-x-1/2 rounded-xl border border-white/15 bg-neutral-900/90 px-4 py-3 shadow-xl shadow-black/50">
      <p className="text-sm text-neutral-200">Tap any neighborhood to reveal it.</p>
      <div className="mt-2.5 flex items-center gap-4 text-xs text-neutral-400">
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-white/20 bg-[#0b1017]" />
          Fogged
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm border border-white/20 bg-[#cfd8e3]" />
          Revealed
        </span>
      </div>
    </div>
  );
}
