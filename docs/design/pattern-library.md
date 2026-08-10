# Pattern library — external design grounding

**The rule this file exists to enforce:** we do not invent UI surfaces from first
principles. Someone has already shipped a version of nearly every screen we need. Ground
the decision in how they solved it, then write down what we took and what we refused.

**Why it matters more here than on a normal project.** AI-generated design converges on a
competent average — the safe card, the safe spacing, the safe empty state. For most
software that is acceptable. For a game it is fatal, because the entire product *is* how it
feels. Grounding is the cheapest available defence against blandness.

**Why write it down rather than just look.** Mobbin access comes through a subscription that
can lapse, and the images are not re-inspectable after the session. A pattern we looked at
and never recorded disappears; a pattern recorded here is ours permanently. **This file is
where a rented tool becomes owned capital.**

**What it is not:** a bookmark list. A bare link is worth nothing in six months. The value
is in the two fields nobody wants to write — _we took_ and _we adapted / rejected_.

---

## How to add an entry

The unit is a **pattern**, not an app. Several apps can be evidence for one pattern; one app
can be evidence for several. Entries live in the `patterns/` file for the problem they
solve. If no file fits, add one **and register it in the index below in the same commit** —
an unindexed file is one nobody finds, and the next session re-harvests the same ground.

```markdown
### <Pattern name> — <one line: the problem it solves>

**Status:** `banked` | `applied`
**Seen in:** [App](mobbin-url) · [App](mobbin-url)
**Mechanic:** what the design actually does, concretely. No adjectives.
**Why it works:** the underlying principle — the part that transfers.
**We took:** (see _Status_ — a commitment or a candidate, never ambiguous)
**We adapted / rejected:** what did not survive our screens, and why.
**Applies to:** the surface(s)
```

Leave a field as `— not recorded` rather than inventing one. An honest gap is useful; a
fabricated rationale is worse than nothing.

### Status — decision or candidate?

- **`banked`** — observed and recorded, **no decision attached**. _We took_ describes what
  we would likely use it for. Explicitly not a commitment.
- **`applied`** — it informed a real decision. _We took_ names that decision and where it
  landed (wave, PR, file).

Most harvesting produces `banked`, and that is healthy. Status moves one way, `banked` →
`applied`, at the moment a decision actually lands — so when a wave ships, sweep the entries
it drew on. **An unratified recommendation written as a decision is the same failure as a
fabricated rationale.**

### Harvesting

Mobbin is reachable in-session via its MCP connector: `search_screens` (one screen),
`search_flows` (a journey), `search_sections`.

- **Describe ONE screen** in plain language — the concrete elements and how they relate.
  Do not stack multiple intents into a query.
- **Cost tracks query precision, not `limit`.** Results are images; a vague query at
  `limit: 3` costs what a precise one does and returns near-misses. **Rewrite a weak query
  rather than raising the limit.**
- **Name a specific app only to confirm a hunch you already have.** Naming one otherwise
  narrows the field and forecloses the surprise, which is most of the value — the sharpest
  evidence comes from products you would never have thought to ask.
- Keep `mode: deep` (the default) for "how does anyone solve X" questions.
- **Write the entry in the same session you searched.** The images are gone afterwards, and
  the screenshot was never the artifact. The decision is.

### Screens — run every pattern through these before it lands

Other products do not carry our constraints. Four collisions recur:

1. **Does it serve the map?** The map is both the subject and the progress bar. Chrome that
   permanently covers it, or a pattern that pulls attention into a list, is fighting the
   premise — no matter how well it works elsewhere.
2. **Does it survive the fog?** Most patterns assume a legible background. Ours is mostly
   dark and unrevealed, so contrast, affordance and hierarchy all have to work against an
   obscured canvas. A pattern that depends on a busy, colourful backdrop will not transfer.
3. **Is it honest about what is locked?** A locked region names its unlock condition when
   the player can act on it now. It never fakes availability, and never dresses emptiness up
   as content.
4. **Their skin is not ours.** Take the structure and the interaction model. Colour, type
   and motion are ours to decide.

**These are not a pass/fail gate.** Almost nothing passes clean and almost nothing fails
outright — each pattern needs a specific reshaping, and **the reshaping is the entry's
value.** If you find yourself writing "took it wholesale," look once more for the seam.

A pattern that cannot survive the screens is still worth recording, in _adapted /
rejected_. Knowing why we said no is why we do not relitigate it next month.

---

## Index

| Topic                                                                             | Covers                                                                                 | Entries |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------- |
| [`spatial-exploration-and-progress.md`](patterns/spatial-exploration-and-progress.md) | Fog-of-war as progress, locked regions that state their predicate, pin-synced detail rails, the linear path (rejected) | 4       |
| [`guessing-and-answer-input.md`](patterns/guessing-and-answer-input.md)               | Fixed-crosshair aiming, pre-commit advisories, distance connectors, verdict sheets, the wrong-answer fork, reveal nameplates | 9       |

---

## Not yet harvested

The open design questions, as questions worth asking someone else's product. A worklist,
not a commitment — pick one up when its wave comes round.

| Surface              | The question worth asking                                                        |
| -------------------- | ---------------------------------------------------------------------------------- |
| The challenge prompt | How do quiz and trivia products ask a question without breaking immersion?       |
| The reveal moment    | How do games make a small unlock feel like an event, without a cutscene?         |
| First run            | How does a game teach a spatial mechanic in under ten seconds, with no tutorial? |
| The wrong answer     | How do products make failure feel survivable rather than punishing?              |
| Share                | What makes someone screenshot a personal-progress artifact voluntarily?          |

---

## Maintenance

- Entries are **append-mostly.** Superseding a decision means editing its _we took_ field
  and saying what replaced it — not deleting the entry. The record of a reversed decision is
  the most valuable kind.
- Mobbin URLs may rot if access lapses. That is expected: _mechanic_ and _why it works_ are
  written to stand alone, so an entry survives its own link.
- A `PostToolUse` hook nudges toward this file when a new UI file appears. It can only see
  **new** files — it will never catch an improvised redesign of an existing surface. That
  part is on you.
