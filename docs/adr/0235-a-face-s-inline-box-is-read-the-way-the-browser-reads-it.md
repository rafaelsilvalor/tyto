# 0235 — A face's inline box is read the way the browser reads it

Status: accepted · 2026-11-29 · TYTO-907 · amends ADR 0231 decision 2

## Context

ADR 0231 gave a text run a `box` placed from its face's metrics, and wrote down that the browser
builds an inline box from the face's hhea ascent and descent. That was measured on Source Sans 3,
whose hhea and OS/2 typographic metrics are the same numbers, so the measurement could not tell
the two apart.

The first real caller could. concursos-abertos-ec's sign-off (TYTO-893), set in the house face
at about 57 px with `over` 16 and `under` 15, drew its band 12 px lower at the top and 1 px
higher at the foot than the hand-made box it was to replace. The capitals sat 3 px under the
band's top, and by arithmetic a tilde or a circumflex would have stood above the band, white on
the page.

Measured for TYTO-907:

- **The house face sets USE_TYPO_METRICS** (OS/2 `fsSelection` bit 7) in all 16 of its weights,
  with typo ascent and descent 750 and 250 and hhea 953 and 277, in 1000 units (fontTools
  4.66.1).
- **Chromium builds the inline box from typo when that bit is set, and from hhea when it is
  not.** One copy of IBM Plex Mono Bold (hhea 1025 / 275, typo 780 / 220), with only that bit
  flipped, drew an inline box 103 px above the baseline and 28 below at 100 px with the bit off,
  and 78 and 22 with it on; at 60 and 37 px the box is the same choice rounded to whole pixels.
  The house face at 100 px: 75 and 25. Read from a span's rectangle and a zero-size
  inline-block on its baseline, at 1x, in system Chrome 158.0.8127.37 and in Electron 44.4.5's
  Chromium 152.0.7977.130: the same 9 numbers in both.
- **Core read hhea for every face.** fontkit's `ascent` and `descent` are hhea, and core's
  `Face` passed them on. At 57.2 px core put the house face's glyph box top 55 px over the
  baseline, where Chromium put it at 43: the 12 px. Its foot at 16 px under the baseline, where
  Chromium put it at 14: the span's box was 1 px shorter than the band, and clipped it.

`@tyto/template-kit` already knew this: `FontMetrics` reads OS/2 typo where the font sets
USE_TYPO_METRICS, and its `DEFAULT_METRICS` for the house face are 0.75 and 0.25. Core was the
one stage that did not.

## Decision

1. **Core's `Face` reads the ascent and descent the browser builds an inline box from.** OS/2
   `sTypoAscender` and `sTypoDescender` where the face sets `fsSelection` bit 7, hhea where it
   does not (`inlineBoxMetrics`, `packages/core/src/text/face.ts`). `contentHeight` is their sum.
   This amends ADR 0231 decision 2, whose box `metrics` keep their shape and now carry these.
2. **A box's metrics carry the run's ink**, `ink: { ascent, descent }` in em, below positive:
   how far the run's own glyphs reach. `withBoxMetrics` writes it from the face with the rest.
3. **A mark that reaches past the padding grows the band to it.** Where a circumflex, a tilde
   or a cedilla reaches further above the baseline than `capHeight + over`, or further below it
   than `under`, the band reaches the mark's ink on that side, out to the next whole pixel, and
   does not move on the other. No warning: the mark is drawn whole on the band, which is what
   the maintainer asked for (2026-11-27), and the band is still placed by the declared padding
   wherever the padding leaves room. concursos-abertos-ec's sign-off does not trigger it: the
   hand-made box leaves 6 px over the tilde and 2 under the cedilla.
4. **The horizontal room stays as ADR 0231 has it**: `x` each side of the advance width, with
   no optical centring.

## Consequences

- On the house face the band stands `over` above the capitals and `under` below the baseline.
  On the fixture face (`packages/raster/src/__fixtures__/fonts/`, IBM Plex Mono Bold renamed,
  with the bit set) the raster suite measures 16 and 15 of 16 and 15, and 17 and 14 on the same
  glyphs with the bit off. Accented words keep every mark inside the band.
- Every text run on a face that sets the bit and whose typo metrics differ from hhea moves where
  core measures it from: a boxed run's band, and the strut a formula's line is measured against
  (ADR 0206). Both move toward what Chromium draws. Faces whose typo and hhea agree, or that
  leave the bit off, do not move: the bundled Source Sans 3, IBM Plex Mono, Noto Sans Math and
  the Syne Mono fixture are among them, so no committed snapshot changed.
- Templates whose paper slots box their words through the core run box move once they take a
  core with this change; that movement is the fix.
- Measured on Linux too: the visual suite on CI (Playwright's Chromium, fonts through FreeType)
  drew the fixture face's bands on the same pixel rows as system Chrome on Windows, 6 of 6.
  Not measured: macOS, and, on Windows, a face that leaves the bit off and whose hhea and
  `usWin` metrics differ.
- A band that grows is as tall as the word's marks, so two boxed words side by side, one
  accented and one not, can differ in height when the padding is smaller than the accent.
