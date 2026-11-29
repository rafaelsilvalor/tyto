# 0234 — One text leaf whose box is fixed, grows, fits or hugs

Status: accepted · 2026-11-29 · TYTO-920 · builds on ADR 0224, ADR 0230 and ADR 0232

## Context

Read in the code at `origin/main` 6ffb85d2, seven kit pieces draw text on their own: `textIn`
(with `textBlock`), `grownTextIn` (with `grownTextBlock`), `fitText`, `huggedText`, `capText`,
and `signatureLine` and `slideCounter`, which are two configurations of `capText`. Their six
files hold 1,320 lines. Template repositories call them 29 times, in 8 of 13 repositories
(`capText` 11, `grownTextBlock` 8, `signatureLine` 6, `textBlock` 2, `huggedText` 1,
`slideCounter` 1). They differ on two axes: how the box answers the room it is given, and where
the text is measured from. `area` already makes both choices for a layout (ADR 0232: `AreaSize`
and `measureFrom`). The maintainer asked on 2026-11-28 for one text component with as much
configuration as possible, so that the future node editor shows text as one node.

## Decision

1. **One leaf, `textLeaf(options)` and `textLeafIn(room, options)`.** `textLeafIn` lays the words
   out in a room and returns `Block & { overflow }`, ADR 0224's contract. `textLeaf` returns the
   leaf an area takes as a child unchanged, `(room) => Block | undefined` (ADR 0232 decision 1).
   It answers `undefined` for words the brief left empty only when `collapse` is `'when-empty'`;
   the default, `'never'`, keeps the box the old pieces kept for an empty field.

2. **The names are not `text`, `textIn` and `TEXT_PARAMETERS`.** `text` is core's text node,
   which the kit and templates import beside the kit. `textIn` and `TEXT_PARAMETERS` are the
   fixed box's published function and schema, with another signature, which stay as they are.
   The leaf is `textLeaf`, `textLeafIn` and `TEXT_LEAF_PARAMETERS`.

3. **`size` is one choice: `'fixed' | 'grow' | 'fit' | 'hug'`.** Grow and fit are opposite
   answers to text that does not fit (the box gets taller, the type gets smaller), so they are
   not flags that could be combined. `fixed` is the room; `grow` is as tall as the lines, never
   under `minHeight`; `fit` is the largest size of the ones tried that fits the room; `hug` is as
   wide as the widest line after the wrap.

4. **`grow` takes `growBy: 'height' | 'lines'`.** `grownTextIn` and `capText` grow differently,
   and their drafts can stay identical only if the leaf keeps both ways. `'height'`
   (`grownTextIn`) measures the lines' height and writes it into the text node's box; with
   nothing to measure, the box is `minHeight` and the text shrinks into it. `'lines'`
   (`capText`) counts the lines — given, measured, or estimated at `estimatedAdvance` em a
   character (TYTO-905) — multiplies them by the pitch, and leaves the node with no box height;
   with a room that has no width, the block is 0 wide and the node has no box. This is the one
   choice the card did not foresee, and it is a declared difference, not a hidden one.

5. **`measureFrom: 'box' | 'capitals'`** means what it means in `fitText` and the area: how tall
   the text counts against its room. With `'box'`, its line boxes. With `'capitals'`, from its
   first capitals to its last baseline (the anchor, ADR 0230 decision 2): `fit` tests that
   height, and `fixed` and `grow` report their overflow from it. The anchor itself is the same
   either way.

6. **The preparation steps run in a fixed order:** `keepTogether`, `capitals`, runs, `balance`,
   `rebreak`.
   - `keepTogether` comes before `capitals`, not after as the card listed them: the kit's rules
     read the words as written (`10 km` is glued, `10 KM` is not), and capitals keep a no-break
     space where it is. `text-leaf.test.ts` holds it, and putting capitals first fails it.
   - The runs are the highlights' (the style's `highlights`), or label and value
     (`labelValueRuns`) when `labelValue` is given. Runs a caller passes in (`runs`) are drawn as
     they are: no preparation reads them.
   - `balance` belongs to `fit` (`fitPolicy: 'balance'`, the vocabulary in `balance`). It breaks
     the words' plain text, so **the highlights are not drawn**, as `fitText` drew it.
   - `rebreak` runs once measured, for `fixed` and `grow`: a word moves down so that no line ends
     a paragraph alone (TYTO-520). It is off by default.

7. **`TEXT_LEAF_PARAMETERS` is the leaf's node panel**, as `AREA_PARAMETERS` is the area's: the
   two choices above, the type size (`typeSize`, 0 for the style's), the text node's numbers
   (`lineHeight`, `letterSpacing`, `align`, `valign`, the node's `overflow`), `minHeight`,
   `estimatedAdvance`, each preparation step's switch, and `collapse`; `fit` and `hug` add theirs
   (the sizes tried, the fit policy, the slack). The faces, colours, highlights, vocabularies and
   rules are the caller's data and stay out of the schema, which has no kind for them (ADR 0224
   decision 2).

8. **The old names are shortcuts over the leaf (ADR 0230 decision 3), proven by their drafts.**
   `textIn` is `size: 'fixed'`; `grownTextIn` is `grow` by height; `capText` is `grow` by lines;
   `signatureLine` and `slideCounter` are presets of `grow` by lines (`TEXT_LEAF_PRESETS`);
   `fitText` is `fit`; `huggedText` is `hug`. `text-frozen.test.ts` was written on 6ffb85d2,
   before the leaf existed: hashes of what the seven pieces draw over 1,784 cases of value, style,
   room, parameters and measure. The commit that moves them onto the leaf leaves that snapshot
   untouched. Equal drafts are equal HTML, so every template that calls one of the old names
   renders the same bytes.

9. **The work lands in two pull requests.** Part A: the leaf with `fixed` and `grow`, the
   presets, and the shortcuts `textIn`, `grownTextIn`, `capText`, `signatureLine`,
   `slideCounter`. Part B: `fit` and `hug`, and the shortcuts `fitText` and `huggedText`. The
   frozen snapshot covers all seven pieces from part A on.

10. **Core and plugin-api do not change.**

## What this record does not decide

- `wrapByCharacters` (TYTO-906) and `filledSize` (TYTO-908) as leaf options: they arrived after
  the card was written, and each is a way to break or to size that could become a `fitPolicy` or
  a break step.
- Composite blocks (`titleBlock`, `levelStack`, `bodyBlock`, `carouselFooter`) and `paddedCard`:
  they become areas holding text leaves, in their own cards if wanted.
- Moving template repositories off the old names.

## Consequences

- Changing a title from "shrink until it fits" to "grow" is one word, `size`, and the editor
  will show text as one node with one panel.
- `fit` with `balance` measures the text at every size it tries. Measured on 2026-11-29 with the
  real layout (`measureText`, Source Sans 3 Bold, faces already parsed, 50 runs after 5 warm-ups,
  room 900 × 320, sizes 72 down to 24), the worst of three texts took a median of 5.1 to 5.3 ms
  and a p95 under 7.4 ms per text, with 55 measures; `fit` with `fill` took 0.16 ms on the same
  text, and a fixed box 0.05 ms.
