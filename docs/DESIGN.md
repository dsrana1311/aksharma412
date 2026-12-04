# A Collection of Perspectives — design plan

## 1. What the piece is

A single long scroll that reads like an independent literary journal crossed with a small
photographic archive. The story covers an ordinary meeting, photographs passed back and forth,
and then an exchange of ideas. The design has to carry warmth and intellectual respect with no
romantic signal at all: no hearts, no red, no love-letter tropes, no "chemistry" puns.

### What her portfolio told us (background only, never copied)

- Aparna Krishnan, PhD candidate in theoretical chemistry (Crawford Group, Virginia Tech).
- Works on **chiral molecules** and **circular dichroism**: the same molecule measured with left-
  and right-handed light gives slightly different answers, and *the difference is the signal*.
- Her paper decomposes absorption spectra, **tracing each peak back to the transitions that
  cause it**.
- Her voice is direct, exact and quietly witty ("A tale of two decompositions"). So the site's
  own copy is plain and precise: no gushing, no purple prose.

These give us two understated nods: a "spectrum" figure in Chapter 03 and one margin note in
Chapter 05. Everything else stays about the friendship, not her CV.

## 2. The one big visual idea: two lenses

**Two overlapping circles = two perspectives; the overlap is something neither has alone.**

It recurs at different scales, so the six chapters read as one piece:

| Where | Form |
| --- | --- |
| Site mark, favicon, envelope seal | Two small discs, lavender + terracotta, overlap multiplied |
| Opening | The mark slowly drifts in and out of overlap beside the date |
| Hinge (after Ch 02) | The mark closes as the word *exchanged* is highlighted three times |
| Question Room | Each plate's figure is a variation on circles meeting |
| Chapter 05 | Signature piece: two ring systems slide together and a **moiré / interference pattern** appears only where they overlap |
| Letter | The seal |

Secondary motifs, used with restraint:

- **The photographic print**: white border, a film camera's orange date stamp (`'25 12 30`),
  plate numbers ("Pl. 3") like an art book. At the end it becomes **an empty frame**.
- **The academic figure caption** ("Fig. 1 — …"): a small, friendly nod to a scientist reader.

## 3. Colour system: The Curious Garden

Base tokens are the exact brief values. The page background **re-tints per chapter** (a 1.1 s
cross-fade of registered CSS custom properties), so moving between chapters feels like turning
into a new section of a journal, not like hitting hard section edges.

| Section | Page tone | Accent role |
| --- | --- | --- |
| Opening | Warm Paper `#F7F1E8` | Butter detail in the mark |
| 01 Ordinary | Paper × Terracotta 30% | Film strip, date stamps |
| 02 Photographs | Paper × Sage 30% | Sage prints → grid |
| Hinge | Paper | Butter highlighter (three marks only) |
| 03 Beyond the Surface | **Deep Plum** `#493B50` | Lavender type + spectrum |
| Questions | Lavender (75%) | Paper plates, plum ink |
| 04 Curious | Paper | Butter used for small moments; mixed object colours |
| Things I Saved | Paper × Sand 45% | White ledger sheet, terracotta stamp |
| 05 Seeing | Near-white | Lavender + terracotta rings |
| 06 Not yet talked about | Paper × Butter 38% | Celebration in all palette colours |
| Letter | **Deep Plum** | Sand envelope, butter seal |
| To be continued | Paper | White empty frame |

Rules: Deep Plum is the only text colour on light tones (contrast ≥ 7:1 on paper); paper is the
text colour on plum. Pastels are never used for body text. Butter appears in under ten places.
No gradients except the grain and a single light-leak on the empty frame.

## 4. Typography

- **Fraunces Variable** (opsz, wght, SOFT, WONK): display at opsz 144, light weights (300–420),
  expressive italics with `WONK 1` for single emphasised words (*Perspectives*, *Ordinary*,
  *lost*, *Seeing*). Body-length literary text (letter, Ch 01) in Fraunces at text sizes.
- **DM Sans Variable** (opsz): UI, captions, metadata, longer reading in Ch 04–05.
- **Caveat**: only in margin notes (fewer than eight in the whole piece) and the signature.

Each chapter opener has its own typographic treatment (stacked roman + italic; right-aligned;
text inside an empty frame; a staircase; ultra-light; and so on). Measure is held to 34–38 rem.

## 5. Structure and wireframe

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ◐ A Collection of Perspectives              03 · Beyond…     Contents  │ ← 2px progress line
│                                                                    ·   │ ← chapter rail (desktop)
│  A Collection                                  ┌──────────┐        ·   │
│  of Perspectives                               │  Kerala  │        ●   │
│                                                │  print   │        ·   │
│  Some people enter your life quietly…          │  4:5     │            │
│  ◐ 30 December 2025 · Kerala                   └──────────┘ '25 12 30  │
│  ↓ Begin                                         Pl. 1 · Kerala        │
├──────────────────────────────── 01 (terracotta tint) ───────────────────┤
│  01 The Beginning / of Something / Ordinary                             │
│  narrative column            ┌print 3:2┐  ┌print 4:5┐ ┌1:1┐  (tilted)   │
│  "Funny how some things become meaningful only when you look back."     │
│  ▢▢▢▢ film-strip timeline: 30.12.2025 · four days · afterwards · since  │
├──────────────────────────────── 02 (sage tint) ─────────────────────────┤
│  "It started with a few photographs."                                    │
│        scattered prints ──scroll──▶ settle into a neat square grid       │
│  (physical prints become a digital gallery) → full-screen lightbox       │
│  pull-quote: sharing something … as enjoyable as discovering it.         │
├──────────────────────────────── hinge (paper) ──────────────────────────┤
│  Of all the things we ▇exchanged▇ that day in Kerala, I'm glad we       │
│  ▇exchanged▇ numbers. Because since then, we've ▇exchanged▇ …worlds.    │
├──────────────────────────────── 03 (deep plum) ─────────────────────────┤
│   ┌ empty print frame holding words: "things that couldn't be captured │
│   │ in photographs" ┐       03 Beyond the Surface                       │
│   cascade: Why people behave… / How the world works / why we love …     │
│   Fig. 1  a "spectrum" of the conversations, each peak traced back to   │
│           its topic (draws itself on scroll)                            │
├──────────────────────────────── Questions (lavender) ───────────────────┤
│  Questions worth getting lost in.   Plates I–VII, staggered like an     │
│  exhibition wall; each opens a full composition + reflective note       │
├──────────────────────────────── 04 (paper) ─────────────────────────────┤
│  Cabinet: i Photographs (taped prints) · ii Videos (film stills)        │
│           iii Books (spines on a shelf) · iv Discoveries (specimen tags)│
├──────────────────────────────── Saved (sand) ───────────────────────────┤
│  White ledger sheet: No. / What / Saved / +  (rows expand)              │
├──────────────────────────────── 05 (near-white) ────────────────────────┤
│  [sticky moiré figure]        narrative paragraphs scroll past;         │
│  rings slide together →       margin note on circular dichroism         │
│  pattern appears in overlap   + a slider to move the perspectives       │
├──────────────────────────────── 06 (butter) ────────────────────────────┤
│  To All the Things / We Haven't Talked / About Yet   + final print      │
│               HAPPY BIRTHDAY!  (press → paper-punch confetti)           │
├──────────────────────────────── Letter (plum) ──────────────────────────┤
│                 ┌──── envelope, seal ◐ ────┐  [ Open the letter ]       │
│                 └──────────────────────────┘ → letter on warm paper     │
├──────────────────────────────── To be continued… (paper) ───────────────┤
│                 ┌ empty white print frame ┐                             │
│                 "Reserved for the next beautiful thing we find."        │
└──────────────────────────────────────────────────────────────────────────┘
```

Mobile (390 px): one column; prints get 75–90% width with alternating offsets; the film strip
turns vertical; plates stack; the Ch 05 figure becomes a sticky square above the text;
the chapter rail is replaced by the top progress line plus the Contents sheet.

## 6. Motion principles

- Calm and physical: prints *develop*, words rise out of a mask, paper *settles*.
  Ease-out-expo for entrances, ease-in-out for scroll-linked state. Nothing loops fast.
- **Scroll-linked but never scroll-jacked**: Ch 02 pile → grid, Ch 03 spectrum drawing, Ch 05
  moiré convergence all read the native scroll position; the reader controls speed.
- Load choreography under 2.2 s, waits for local fonts (max 1.2 s), never blocks input.
- `prefers-reduced-motion`: every transform/animation is removed; states jump to their final
  form; colour cross-fades remain (not vestibular).
- No dependencies for motion: CSS transitions + the Web Animations API (lightbox FLIP).

## 7. Interaction inventory

Lightbox (FLIP from the clicked print, arrows, swipe, Esc, focus return) · Question plates →
dialog with previous/next · Cabinet objects → detail dialog · Ledger rows (disclosure) · Moiré
slider + pointer response · Birthday confetti (press) · Envelope → letter · Contents sheet ·
desktop chapter rail · progress line · skip link. All dialogs are native `<dialog>` (focus trap,
Esc, inert background).

## 8. Self-critique (Phase 2) and what changed

| Question | Verdict on first draft | Change made |
| --- | --- | --- |
| Generic AI look? | First draft had a bento "collection" grid of identical rounded cards. | Replaced with a cabinet of four *different* objects (prints, film stills, book spines, specimen tags). No rounded cards anywhere. |
| Distinctive identity? | Colours alone were carrying it. | Added the two-lens motif that pays off in Ch 05's moiré; added plates, figure captions, date stamps. |
| Palette used thoughtfully? | Every section had a coloured block on paper, which looked busy. | Moved colour to *page tone per chapter* with a cross-fade; sections stay typographic. |
| Editorial feel? | Headings were all the same centred size. | Each chapter opener has its own treatment; asymmetric 12-column placements. |
| Emotionally coherent? | The central line ("…exchanged a little bit of our worlds") was buried in Ch 06. | It became its own hinge spread between photographs (02) and ideas (03), which is where the story actually turns. |
| Romantic misreading? | An envelope plus a "Love and affection" headline risked it. | Envelope is sand + plum + two-circle seal (no red, no hearts); topics are given equal weight as peaks in a figure; reflective notes broaden love-questions to friendship and places. |
| Interactions meaningful? | A cursor-following lens on the hero was a gimmick and failed on touch. | Dropped. Every interaction now reveals content or advances the metaphor. |
| Mobile? | Ch 05 side-by-side composition collapses badly. | Square figure, diagonal convergence, sticky above the text on small screens. |
