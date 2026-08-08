# Spatial exploration & territorial progress — pattern harvest

> **Harvested:** 2026-08-08 · surface harvest — the core map surface
> **Theme:** progress expressed as territory rather than as a number or a list
> **Schema + doctrine:** [`../pattern-library.md`](../pattern-library.md)

The questions this batch went after: _how do products show how much of a place you have
covered?_ and _how do they lock a region without it reading as broken?_ It deliberately did
not chase map styling, marker clustering, or route drawing — those are solved and
uninteresting.

---

## Progress as territory

### Fog of war as the progress bar — the map is the score

**Status:** `applied`
**Seen in:** [Bump](https://mobbin.com/screens/d9565238-ad94-4f4a-bd07-00b9bc6a7a56)

**Mechanic:** the whole city renders under a flat pastel overlay. Everywhere the user has
actually been is cut out of that overlay as an irregular, hand-drawn-looking ribbon
following their real paths, with the true basemap showing through. A neighborhood covered
enough gets a filled polygon and a percentage badge pinned to it (`4.3%`). A persistent
bottom chip carries a thumbnail of the whole revealed shape plus one global number —
**`4.3% explored`**. No score, no level, no list.

**Why it works:** the progress indicator and the subject matter are the *same object*. A
progress bar is an abstraction layered on top of the thing; a carved-out map **is** the
thing. That collapses two consequences — you cannot look at it without simultaneously
learning where you have been and how much is left, and the negative space does the
motivating for free. The single global percentage stays honest and humbling precisely
because it is tiny: 4.3% reads as an invitation, where "Level 7" would read as an
achievement and flatten the geography.

**We took:** the core visual and the information architecture of the map surface — fogged
base, reveal-by-cutout, one persistent percentage chip as the primary progress surface, no
score anywhere. This is the Wave 1 decision.

**We adapted / rejected:** Bump ties reveal to **real GPS movement**; ours ties it to
answering place-based challenges, so the game is playable indoors. That changes the reveal
*unit* from a traced path ribbon to a whole neighborhood polygon — cheaper to compute,
cleaner to animate, and it makes the reveal a discrete event worth celebrating rather than a
continuous smear. Rejected the per-polygon percentage badges: at ~262 NYC neighborhoods they
would tile the screen with numbers.

**Applies to:** the map surface — Waves 1 and 3.

---

## Locking without lying

### A locked region states its unlock predicate — "1 / 300 complete", not a grey shape

**Status:** `applied`
**Seen in:** [DoorDash Dasher](https://mobbin.com/screens/22d28545-80e4-4cc3-8d5e-3baff9aae9c6)

**Mechanic:** an unavailable delivery zone is drawn in a muted fill with a gold border and a
`Reserved` chip — and then a sheet says it plainly: **"Reserved zone, locked for now /
Schedule or check back later,"** followed by the literal predicate — _"300 deliveries needed
to dash here"_ — a progress track, and **`1 / 300 complete`**. The primary action is the
thing that makes progress against the stated condition, not a dead end.

**Why it works:** it converts "you can't" into "here is exactly what would change that, and
here is where you stand against it." A greyed-out region communicates only refusal, so the
user has to guess whether it is a bug, a paywall, or a rule. The crucial detail is that the
number is **real and checkable** — `1 / 300` is a fact you can watch move, which is what
stops the lock from feeling arbitrary.

**We took:** the locked-neighborhood copy pattern — a fogged neighborhood names its actual
unlock condition ("reveal an adjacent neighborhood") rather than sitting inert. Wave 3.

**We adapted / rejected:** looking for the seam, as the doctrine requires: there is one, and
it is ours to avoid rather than theirs to fix. DoorDash's predicate is a **quota the user
cannot influence today** (300 deliveries), which makes the honesty slightly punitive. Ours
is adjacent and immediately actionable. **So the borrowed rule is narrower than the source:
state the predicate only when the player can act on it now — otherwise it reads as a taunt.**
That narrowing is the entry's value.

**Applies to:** locked neighborhoods — Wave 3. Generally: every locked or not-yet state.

---

## Reading a place

### Pin-synced detail carousel — the map and the list are one control

**Status:** `banked`
**Seen in:** [CAVA](https://mobbin.com/screens/039b0604-863d-4645-b058-b80a2b0eea78) · [Journal](https://mobbin.com/screens/5b49ab72-189a-42bf-a6e7-6512763ffe47) · [Shopee](https://mobbin.com/screens/6b26b478-17af-4b7f-91b5-9d94d29f4129)

**Mechanic:** the map keeps roughly the top two-thirds; a horizontally scrolling card rail
occupies the bottom. Pins carry the **same ordinal numbers** as the cards, so pin `2` is
card `2`. Scrolling the rail pans the map; tapping a pin scrolls the rail. Journal's variant
reduces to a single card with page dots when there is one result — the same control degrading
gracefully rather than switching to a different component.

**Why it works:** the numbered ordinal does almost all the work. Without it, a map and a list
are two views the user must mentally join; with it they are one view with two projections,
and the join is free. It also survives the hardest case — pins clustered too tightly to tap —
because the rail gives every pin a large, ordered, unambiguous target.

**We took:** would likely use this for the "what's here?" surface after a reveal — a rail of
the landmarks, stations and facts inside the newly revealed neighborhood, ordinal-linked to
their pins. Not a commitment; that wave is deliberately unspecified.

**We adapted / rejected:** the source apps use the rail to drive a **transaction** (order,
book, message). Ours would be pure reward — the payoff for a reveal, with no action attached —
which means the card can be denser and quieter than any of the sources dare to be. Also
flagged against screen 1: a rail taking a third of the screen permanently would fight the
map, so it should be summonable rather than resident.

**Applies to:** post-reveal detail (candidate).

---

## The road not taken

### The linear node path — why a map should not borrow it

**Status:** `banked` (recorded as rejected for this surface)
**Seen in:** [Duolingo](https://mobbin.com/screens/755e4280-a36a-4b17-899b-0e8f5a644074) · [Liven](https://mobbin.com/screens/d4c3a7a4-8003-4a6d-b030-d880b24c10f3) · [Paired](https://mobbin.com/screens/754bd0d0-b9aa-4cb5-af06-daf17f8476bf)

**Mechanic:** progress is a single winding trail of circular nodes down the screen. Completed
nodes are filled and coloured, the current one is haloed, future ones are grey padlocks.
Liven adds chapter headers; Paired dangles a terminal reward node ("Complete this Journey to
unlock your badge"). All three keep the locks **in view** — you always see what is next and
roughly how much remains.

**Why it works:** it removes every decision. One path, one next thing, visible cost to the
end. For a curriculum where order genuinely matters that is close to optimal, and its
ubiquity across three unrelated categories is evidence of how well it performs.

**We took:** the one transferable element — **keeping locked items visible** rather than
hidden. Fogged neighborhoods are present-but-locked, not absent.

**We adapted / rejected:** **rejected the linear path outright.** It is the obvious pattern
and it would be a real mistake here: a map is *already* a graph with intrinsic meaning, and
flattening it to a queue discards the geography — which is the entire subject. We use
**neighborhood adjacency as the skill tree** instead, so progression spreads outward
spatially. Same benefit (always a visible, bounded next step), no loss of the thing that
makes it a map game.

Recorded because the linear path is what a future session will reach for by default, and
this entry is the argument against relitigating it.

**Applies to:** the progression model. Generally: any surface whose data already has a
meaningful topology.
