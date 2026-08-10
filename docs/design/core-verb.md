# The core verb — earning a reveal

_Status: **design, not built.** Wave 1 ships click-to-reveal as a placeholder. This document
specifies what replaces it. No code has been written against it._

## The promise

**The finished map is a portrait of what the player actually knows about New York.** Not a
completion bar. A self-portrait. Every decision below is judged against that sentence, and
several otherwise-good ideas are rejected purely because they produce a completion bar with
extra steps.

---

## 1. Three states, not two

This is the keystone decision and it comes before the verb.

| State      | Meaning                                              | Looks like                              |
| ---------- | ---------------------------------------------------- | --------------------------------------- |
| **Fog**    | Never attempted.                                     | Deep navy, city ghosting through.       |
| **Smudge** | You got there, but you needed help.                  | Partially cleared — thinner, hazier.    |
| **Clean**  | You knew it cold: first evidence, first guess.       | Full colour, labelled, lit.             |

A two-state map can only ever be a completion bar, no matter what verb you put in front of
it — because the only information it carries is *how far through* you are. A third state is
what makes the map carry **texture**: a Brooklynite's finished map is clean across Kings
County and smudged across the Bronx, and that difference *is* the portrait. Without it the
game can measure completion but not knowledge.

It also gives the game its long tail: a smudge is an invitation to come back and earn the
clean, which is a reason to replay a neighborhood you have already "finished".

---

## 2. The loop

1. The game presents **evidence** about one unnamed neighborhood.
2. The player **aims** a crosshair on the still-fogged map and **commits**.
3. The guess is graded. The true neighborhood burns off either way.
4. Grade determines **clean** or **smudge**, and the next puzzle is chosen.

The player is never told the name up front and never types it. They are asked a spatial
question — *where is this?* — and they answer with the map. That is the whole game.

---

## 3. Evidence

All evidence derives from data already committed to the repo, so puzzles generate themselves
and never need a content treadmill. Measured across all 728 z14 tiles, point-in-polygon
joined against all 262 neighborhood polygons.

### The tiers

| Tier | Evidence | Coverage | Uniqueness |
| ---- | -------- | -------- | ---------- |
| 1 | **Named landmarks** — Yankee Stadium, the Apollo, Green-Wood, Wagner College, Todt Hill | 224/262 have ≥1 | **646 of 651 names (99%) occur in exactly one neighborhood** |
| 2 | **Named parks** — Prospect Park down to Agnes Haywood Playground | 226/262 have ≥1 | 750 of 756 (99%) unique |
| 3 | **Transit stops** — "Jackson Heights–Roosevelt Avenue", "Smith–9th Streets" | 141/262 (54%) | 363 of 418 (87%) unique |
| 4 | **Street-name intersections** — 2–3 names that co-occur | 245/262 have ≥5 usable | see the trap below |
| 5 | **The unlabelled street grid as a shape** | 234/262 have ≥200 vertices | unproven with humans |

### Three traps, all measured

**Uniqueness is not knowability.** 72% of non-numbered street names are unique to one
neighborhood, which sounds like a green light and is not. Staten Island averages 162
distinctive street names per neighborhood — Sprague Avenue, Sergeant Beers Lane — and they
are unguessable. Meanwhile the names anyone would recognise are the worst discriminators:
Broadway spans **39** neighborhoods, Park Avenue 23, Atlantic Avenue 22. **Any clue-selection
algorithm that optimises for uniqueness will systematically pick unguessable clues.** A
street clue is fair only as an *intersection* of 2–3 names, and any name spanning more than
~3 neighborhoods is banned outright.

**Subway route letters and numbers do not exist in our data.** The rail features carry OSM
division names ("IND Queens Boulevard Line", "BMT Sea Beach Line") and there is no route
field in any layer. "Which trains serve it" — the most obvious NYC clue there is — is not
available without adding the MTA's open GTFS feed. That is a real, bounded addition and it is
out of scope for this wave.

**The tiles extend well past the city.** Newark Penn Station, MetLife Stadium, Yonkers and
Teterboro are all in the pbf files. Every extraction must clip to the neighborhood polygons
or the game will ask players to place things in New Jersey.

### Scope: the 197

83% of neighborhoods have ≥2 independent evidence types — but the real cut is by kind, not
borough. Of the 197 **residential** neighborhoods, **187 (95%) are puzzle-ready**. The starved
ones are overwhelmingly cemeteries, Jamaica Bay, Hart Island, Rikers — places nobody would
ask a player to identify anyway.

**So the game asks about the 197 residential neighborhoods only.** The other 65 remain fog,
clear as a side-effect when a neighbour is earned, and are excluded from the score's
denominator. This also resolves the Rikers-as-collectible tone problem noted in Wave 1.

---

## 4. Input — separate aiming from committing

This section is driven by a hard number, not a preference.

Web-mercator resolution at NYC's latitude is `118,738 / 2^z` metres per pixel. Fitting the
city's 27.5-mile width onto a 390px phone is about **z10 ≈ 116 m/px**. A 44px touch target —
Apple's minimum — is therefore **±1.6 miles of pure finger noise**, which is *wider than the
entire discriminating range of any sane score*. A game that grades a tap at city zoom is
measuring thumbs, not knowledge.

**Therefore:**

- A hairline **crosshair fixed at ~38% of viewport height**, dark-haloed to read against navy.
  The player pans and zooms the fogged map *underneath* it. The target is never under the
  finger.
- The answer is `map.unproject([cx, cy])` — **a continuous coordinate, never a polygon
  hit-test.** Hit-testing would snap the guess to a shape and thereby reveal where that
  shape's boundary is: *the fog would leak through its own input device.* For the same reason
  the existing hover-outline handler must be disabled while aiming.
- While aiming, one line of feedback: the **borough** under the crosshair, or "Outside the
  five boroughs". Coarse enough to spoil nothing, honest about what is actually selected.
- **Commit** is a full-width button on the bottom edge, in the thumb arc. Aiming is free and
  reversible until it is pressed — which is exactly what makes pressing it feel like a
  decision.

On resolve: the guess marker drops, the true neighborhood burns off with the existing 750ms
animation, an arc joins guess to truth carrying the distance **in blocks**, and the verdict
sheet rises to ~45% while the map re-fits to the strip above it, so the truth is never hidden
behind the sheet.

---

## 5. Scoring

```
S = 5000 × 2^(−m / h)      m = miles from the true polygon's BOUNDARY (0 if inside)
                            h = 0.4 miles
```

| Miss | Score |
| ---- | ----- |
| 200 ft | 4,870 (97%) |
| ¼ mile | 3,258 |
| ½ mile | 2,102 |
| 1 mile | 884 |
| 2 miles | 156 |

**Why not GeoGuessr's formula.** Instantiated on our data (bounding diagonal = 37.7 miles) it
pays **2,942 of 5,000 — 59% — for a two-mile miss.** Two miles in New York is three
neighborhoods and often the wrong borough. At city scale that curve is a participation
trophy; the half-life curve is an assessment.

**Why from the boundary, not the centroid.** Neighborhood equivalent radii run from 0.32 to
1.55 miles (median 0.53). Centroid scoring would punish a *correct* click at the far end of
Canarsie by more than a mile.

**Why h = 0.4.** The median distance between adjacent neighborhood centroids is 0.75 miles —
that is the granularity of the answer space. A 0.4-mile half-life puts "one neighborhood off"
near 40% and "three off" near zero.

**Grade on graph hops first, distance second.** In New York distance lies: a point across the
East River is close in miles and unreachable in life. Primary grade is hops in the crossing
graph (§7); distance is the intra-hop tiebreak.

---

## 6. Failure — escalate the evidence, never confiscate

**A wrong guess buys more evidence.** Not fewer lives. The model is *Framed*'s: a fixed budget
of guesses, and each miss reveals another piece of evidence.

```
guess 1  →  one tier-1 clue                      correct → CLEAN
guess 2  →  + a second clue                      correct → SMUDGE
guess 3  →  + the neighborhood's silhouette      correct → SMUDGE
after 3  →  the answer burns off anyway          → SMUDGE
```

The neighborhood always clears. What varies is whether it clears **clean** or **smudged**, and
the grade is simply *how much help you needed*. Failure is repriced as difficulty rather than
as loss — generous and diagnostic in the same gesture.

The evidence for this is not taste. Duolingo ran 600+ streak experiments over four years and
found that making streaks **easier** to keep improved both engagement and learning outcomes.
Forgiveness beat punishment on both axes. A knowledge game that punishes wrong answers is
fighting its own purpose.

Rejected: lives and streak-until-first-mistake (thrilling for experts, hostile to everyone
else, and the wrong trade for a slowly-accumulating portrait); unlimited guesses (on a
clickable map that degenerates into a hot/cold sweep of the surface); resource-bank depletion
(one catastrophic guess ends a good run and reads as arbitrary).

---

## 7. The curve — and why pure adjacency is disqualified

Wave 1's roadmap assumed progression would be **adjacency-gated**: revealed territory unlocks
its neighbours. That is now measured, and **it does not work.**

The neighborhood adjacency graph (651 edges, mean degree 4.97) has **eight connected
components**:

| Component | Nodes | Share of city |
| --------- | ----- | ------------- |
| Brooklyn + Queens + Manhattan | 188 | 66.3% |
| Staten Island | 22 | 19.3% |
| The Bronx | 47 | 13.8% |
| 5 island singletons | 5 | — |

A player starting in Manhattan under strict adjacency can reach 188 of 262 neighborhoods.
**33.7% of New York would be unreachable forever.** Marble Hill belongs to a Bronx
neighborhood in this dataset, so Manhattan has no land bridge to the Bronx at all.

Worse, the Manhattan↔Brooklyn edges that *do* exist are artifacts: all eight are borough lines
meeting mid-channel. "Greenpoint ↔ Murray Hill-Kips Bay" shares two vertices in the middle of
the East River. Ship that and crossing the East River by touching Greenpoint reads as a bug.

**The fix, derivable from data we already ship:** the `roads` layer carries `is_bridge` and
`name`. Build a **crossing graph** from real bridges and tunnels and union it with the
shared-boundary graph. The Verrazzano, the Brooklyn Bridge and the Lincoln Tunnel become
edges, and the map becomes traversable the way the city actually is — which is a better game
*and* truer to the subject.

**Progression is then mixed:** difficulty-tiered seeds (start from the unmistakable ones),
adjacency-gated growth along the crossing graph, with a relief valve when a player's entire
frontier is hard.

### Difficulty, from data rather than vibes

| Signal | Verdict |
| ------ | ------- |
| **Coastline fraction** | **Strongest.** Genuine geometry, not a fame proxy — waterfront neighborhoods are far easier to place. Both inputs already committed. |
| **Vernacular collision** | **The signal that actually kills players.** Neighborhoods sharing a leading name token — East Flatbush ×4, Bedford-Stuyvesant ×2. Computable from names alone. |
| Prominent-POI density | Strong as a computation, but **be honest: it is a fame proxy**, not a property of the place. |
| Culture-POI count | Too sparse to be a scale — only 328 citywide. |
| Distance from core | Mostly a fame proxy wearing a geometry costume. |
| Shape compactness | Real, but the sign is counter-intuitive. Use with care. |

---

## 8. The first thirty seconds

The rule that governs tutorial-free openings is not *make the first puzzle easy* — it is
**remove the failure state while keeping the verb.** The player performs the real action with
the real input device and gets the real reward before they can possibly be wrong.

So: the map loads fogged as it does today, except **Central Park is already burnt off** — full
colour, labelled, and the chip already reads a non-zero percent. It is the most unmistakable
shape in the dataset. The gift teaches what a reveal looks like before asking for one.

The first real puzzle is a tier-1 landmark in a waterfront, high-coastline, no-name-collision
neighborhood, aimed to be nearly unfailable while still requiring the full aim-and-commit
gesture.

---

## 9. Adaptation

One dial, and **it must never touch the grading.**

Adaptation exists to serve the promise, not to be kind: without it, a lifelong Brooklynite is
marched through Manhattan tier by tier before the game ever asks about Canarsie, and the
portrait that emerges is *the game's ordering, not their knowledge*. Adaptation is what lets
the picture be theirs.

Simplest honest version: `localStorage` under a versioned key, storing revealed codes, per-
attempt grades, and evidence consumed (~15 KB for all 262). It biases **which puzzle comes
next**, never what a guess is worth.

---

## 10. Not in this wave

- **Subway routes.** Needs MTA GTFS; real but bounded, and out of scope here.
- **The street-grid shape puzzle.** Highest promise for the neighborhoods everything else
  starves, and completely unproven with humans. It also needs a size budget — the geometry
  for 262 neighborhoods is not small in a repo whose appeal is being a free static site.
  Prototype it in isolation before committing.
- **The daily.** Wants the verb to exist first.
- Accounts, multiplayer, leaderboards, ground-level view.

## 11. Prerequisite bug

**The answer currently leaks through the fog.** The `places` layer puts neighborhood names in
the basemap across 411 of 728 tiles, and at 0.86 opacity they are legible — "Staten Island"
and "The Rockaways" are readable in Wave 1 screenshots. Harmless for a pretty map, fatal for a
guessing game. Unrevealed neighborhoods must not render their own label. This is a layer
filter, not a redesign, but it blocks the wave.

---

## Appendix — how the numbers were obtained

All 728 z14 tiles decoded with `@mapbox/vector-tile` + `pbf` (both already in `node_modules`;
note `pbf` v4+ exports `PbfReader`, not a default constructor). Features converted with
`feature.toGeoJSON(x, y, 14)` and point-in-polygon tested against all 262 polygons in
`public/data/nta2020.geojson`. Adjacency built by exact shared-vertex matching, which is
reliable because `build-neighborhoods.mjs` runs mapshaper's `snap` on import. Distances are
haversine at R = 3958.8 mi. Every tile decoded cleanly; zero failures.
