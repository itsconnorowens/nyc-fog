# Guessing & answer input — pattern harvest

> **Harvested:** 2026-08-08 · surface harvest — the core verb (aim, commit, resolve)
> **Theme:** committing a spatial guess, and what happens when it lands
> **Roadmap:** [`../core-verb.md`](../core-verb.md) · **Schema + doctrine:** [`../pattern-library.md`](../pattern-library.md)

The questions: how do you point precisely at a map with a thumb, how is a guess committed,
and where does the verdict go on a screen the map already owns. Screened against the
library's four, plus one this surface adds — **does it work one-handed on a phone?**

---

### Fixed crosshair, map moves underneath — aim is separated from commit

**Status:** `applied` · **Seen in:** [Shopee](https://mobbin.com/screens/e820f627-cd4d-4820-ad50-1642bf75df8d) · [Agoda](https://mobbin.com/screens/3072e609-1f81-4627-a8fa-423cee495179) · [Grab](https://mobbin.com/screens/705fc8f7-eb23-43a6-9f2d-4d9169fdebc0)

**Mechanic:** one pin fixed in SCREEN space about a third down. The map drags beneath it; the
pin never moves. Nothing submits until a full-width bottom button is pressed — Shopee
"Confirm", Agoda "Select location", Grab "Next". Six unrelated apps, one convention.

**Why it works:** it solves occlusion structurally rather than with precision. A fingertip is
~9mm and completely hides what it touches, so tap-to-place is blind at the exact moment
accuracy matters. Fixing the pin moves the finger away from the target.

**We took:** the core answer input — crosshair at ~38% viewport height, fogged map panning
beneath, full-width commit in the thumb arc. See [`../core-verb.md`](../core-verb.md) §4.

**We adapted / rejected:** **rejected the brief's own hypothesis** that the player "clicks
where they think it is" as a one-tap commit. It fails three screens. One-handed: a tap in the
upper two-thirds is a reach and the finger blinds the target. Survives-the-fog, worse:
hit-testing a fogged polygon SNAPS the guess to a shape, telling the player where its boundary
is — the fog would leak through its own input device. The answer must be a continuous
`unproject` coordinate, never a hit-test.

**Applies to:** the core verb.

---

### Pre-commit advisory attached to the pin — grade the input, not the answer

**Status:** `applied` · **Seen in:** [Careem](https://mobbin.com/screens/f16bc3dd-649d-4f09-a183-476ef9c39fcd) · [Keeta](https://mobbin.com/screens/722aaff3-5fe2-4a81-b6d4-a8add2538616) · [foodpanda](https://mobbin.com/screens/560ae24e-fb58-412e-adb0-baf29a88865d)

**Mechanic:** Careem hangs a tooltip under the pin — "You seem far away from this location" —
while aiming, before commit. Keeta and foodpanda run the quieter form: a strip above the
button stating a consequence of the current pin.

**Why it works:** it separates two kinds of feedback that are easy to conflate. The app is not
saying "that is wrong"; it is describing **what you actually selected**, which is a readout of
the player's own input and therefore owed to them.

**We took:** a **borough-only** readout in the crosshair callout — "Queens", or "Outside the
five boroughs".

**We adapted / rejected:** the narrowing is the whole value. The reflex is to echo the
*neighborhood* name the way every address picker echoes a street address — which would destroy
the game, turning the crosshair into a scanner that solves any puzzle by sweeping. Borough is
the coarsest honest unit: 5 buckets over 262 answers spoils nothing.

---

### Distance labelled on the connector — the gap stated as a fact

**Status:** `applied` · **Seen in:** [Keeta](https://mobbin.com/screens/471fc40b-8597-4733-a51f-366a46cdd257) · [Bump](https://mobbin.com/screens/06e0784f-6ed5-4b1b-b7ba-e2a82d983764) · [Uber](https://mobbin.com/screens/3a92d057-745b-4edc-bb9f-c713a7606f1c)

**Mechanic:** two markers, one connector, one number riding it. Keeta draws a curved arc
bulging above the chord with a pill reading "0.2 km"; Uber a dotted line with "0.2 mi".

**Why it works:** the connector converts an abstract quantity into a perceived one. "4.9 mi"
means nothing about a city you do not know; a line of that length crossing recognisable ground
means everything — the error is measured in units of the subject.

**We took:** on resolve, a marker stays at the guess, the truth burns off, and an arc joins
them carrying the distance. Keeta's curve over a straight line: an arc reads as a relationship,
a straight line as a correction.

**We adapted / rejected:** **adapted the unit.** Miles are the wrong currency for a city whose
native answer to "how far off?" is "about eight blocks" or "wrong borough". Blocks are a small
piece of the game's voice; the measurement is secondary.

---

### Verdict in a bottom sheet, truth marked in place above it

**Status:** `applied` · **Seen in:** [Vocabulary](https://mobbin.com/screens/a3538d35-c422-40ed-b571-121b4b16a4fb) · [Duolingo](https://mobbin.com/screens/81b520ac-e864-4e64-bc18-f16caca3b124) · [Speak](https://mobbin.com/screens/20e92afb-d1b9-47ed-8ef8-d2431ba3d88b)

**Mechanic:** a tinted panel rises carrying verdict, answer, and one full-width button — and
critically the answer surface behind it is NOT cleared. Both the correct answer and the one
you picked stay marked, simultaneously, above the sheet.

**Why it works:** the learning is in the comparison, not the verdict. Marking both in the same
visual system on the surface where the choice was made means the player *sees* the substitution
rather than reading about it.

**We took:** a sheet at ~45% carrying name, borough, distance sentence and "Next".

**We adapted / rejected:** the seam is that every source's answer surface is **static** — four
fixed options, so a sheet covering the bottom third is a cost they design around. **Ours can
move.** A map is the one answer surface that can reposition itself, so `fitBounds` guarantees
the truth sits above the sheet. We can be *more* reliable than the sources, not less.

---

### Try again versus reveal-and-move-on — the fork at a wrong answer

**Status:** `applied` · **Seen in:** [Mimo](https://mobbin.com/screens/2d8d62b7-fabc-4909-96f9-7b09efa22106) · [Ahead](https://mobbin.com/screens/30c4e706-82a9-40a1-ab95-7eba9c2f8f1e) · [Preply](https://mobbin.com/screens/a5df5776-efa9-4d48-b32d-e27e458a621b)

**Mechanic:** the same sheet slot, opposite contents. Mimo restates the goal as a hint without
giving the solution and the primary button reads "Try again" — you stay on the problem.
Reveal-and-move-on hands the answer over and advances.

**Why it works:** the choice encodes what the product believes the activity *is*.
Reveal-and-move-on treats the item as a test of existing knowledge; try-again treats it as a
task you are capable of completing.

**We took:** a first miss does NOT immediately burn the polygon and hand over the name.

**We adapted / rejected:** **our hint can be spatial where Mimo's is verbal, which is strictly
better.** "It's in Brooklyn" is a hint the MAP can express by dimming the other four boroughs —
so the second attempt is played on a narrowed board rather than read off a card. A genuine
narrowing from 262 candidates to ~69, expressed in the medium of the game itself.

---

### Peek sheet bound to the map viewport — the card is a caption

**Status:** `applied` · **Seen in:** [Journal](https://mobbin.com/screens/1218d293-fb70-4a5a-81ee-6e05d1f4c7b6) · [Google Photos](https://mobbin.com/screens/1acbf000-fa0a-4bff-8ebf-25ea1ced1e79) · [Cash App](https://mobbin.com/screens/04d0de7c-9cfc-4292-b1a9-0962c9f35b59)

**Mechanic:** a rounded sheet with a drag handle at a peek height showing a line or two. Two
detents let one screen be two without a navigation event.

**Why it works:** the player never has to remember whether they are "in" the card or "in" the
map — they are always in both, at a ratio they control.

**We took:** two detents for the evidence card — a peek showing the challenge in one line plus
the shape thumbnail, expanding for full evidence.

**We adapted / rejected:** **adapted the detent ratio, because our two states have opposite
needs and the sources' do not.** In Google Photos both surfaces are for browsing, so a mid
detent is a fair compromise. In our aiming state the map is an *input device* that must be
panned and zoomed accurately, so the sheet must retreat to a genuine peek (~96px), not a
comfortable third.

---

### Corner nameplate — the region in focus is named in the same place every time

**Status:** `applied` · **Seen in:** [Bump](https://mobbin.com/screens/4594ac1e-e222-44f9-aa28-b4903f7eff41) · [Bump](https://mobbin.com/screens/7cb65c79-d8a1-4f54-bfec-8d413e23b0a6)

**Mechanic:** a small opaque plate top-left carrying the region's name in heavy outlined
display type, fixed in screen space, persisting while the map moves.

**Why it works:** it gives naming a permanent address. Anchored to a polygon a label moves,
collides and must be dodged at 262 shapes; in a fixed corner it becomes a readout the eye
learns to check, and the map stays clean.

**We took:** the revealed name lands top-left at the moment the fog burns — keeping the bottom
third free for the sheet and primary button, which the one-handed test needs.

**We adapted / rejected:** **adapted the timing, which is the interesting part.** Bump's
nameplate is a *persistent orientation label* — it always tells you what you are looking at.
Ours must be strictly a reveal artifact, appearing only after commit: a nameplate that names
whatever is under the viewport would defeat the fog exactly as a live pin readout would. Take
the slot and the typographic weight, reject the persistence.

---

### The clue is an obscured object; resolving it is the reward

**Status:** `banked` · **Seen in:** [Best Buy](https://mobbin.com/flows/a18277fb-d97a-4ebc-8b3b-1fd0ee0dde16) · [Bloom](https://mobbin.com/flows/9097fce9-8705-4001-9ca4-8795e13dcccd)

**Mechanic:** Best Buy shows a heavily blurred product photo above four brand chips; a correct
pick resolves the photo to sharp in the same card — the evidence itself is the prize. Bloom
stacks evidence as small labelled chips instead.

**Why it works:** the obscuring is not a wrapper around the content, it IS the question — so
removing it cannot be experienced as anything but a reward. No separate celebration to design.

**We took:** likely Bloom's chip decomposition for the evidence card, so it scans at peek
height. Not yet committed.

**We adapted / rejected:** **rejected blur as the obscuring mechanism** despite being the
closest analogue. Blurring a street grid destroys the exact signal the player needs — grid
angle, block size, shoreline shape — leaving a smear that is unanswerable rather than hard.
Our equivalent is to **strip labels while keeping geometry at full sharpness**.

---

### Shape-as-identity thumbnail — a bare outline is a name

**Status:** `banked` · **Seen in:** [Strava](https://mobbin.com/screens/dfd2d06a-c91b-40a4-b0b6-81d6cad828d5) · [Bump](https://mobbin.com/screens/d9565238-ad94-4f4a-bd07-00b9bc6a7a56)

**Mechanic:** Strava leads each segment row with a ~44px thumbnail containing only the route
outline — no labels, no basemap, no scale — beside the name and distance.

**Why it works:** silhouette is a faster recognition channel than text *for anyone who already
holds the referent*. It only works for people with prior knowledge, which is precisely our
audience.

**We took:** likely the evidence card's peek leading with a small unlabelled rendering of the
neighborhood's outline and street grid.

**We adapted / rejected:** **a hazard neither source has — a fixed-size thumbnail silently
gives away scale**, and area is among the strongest tells across our 262 (Manhattan slivers
versus big Staten Island tracts). Normalising every outline to fill the same box withholds
scale and keeps the puzzle about shape and street pattern; preserving true relative scale
hands over half the answer.
