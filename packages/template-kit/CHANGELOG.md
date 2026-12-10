# @tyto/template-kit

## 0.31.0

### Minor Changes

- 3fcc71a: The text leaf takes `size: 'fit'` (the largest type that fits its room, by `fitPolicy` `fill`, `oneLine` or `balance`) and `size: 'hug'` (as wide as its widest line). `fitText` and `huggedText` are shortcuts over it and draw what they drew.
- 68f5c3c: `textLeaf` and `textLeafIn` lay out one text whose box is fixed or grows (TYTO-920, ADR 0234). `TEXT_LEAF_PARAMETERS` is its panel: `size` (`fixed`, `grow`), `growBy` (`height`, `lines`), `measureFrom`, the type size and the text node's numbers, `minHeight`, and the preparation steps in a fixed order (`keepTogether`, `capitals`, label/value runs, `rebreak`); `collapse` lets an area drop it when the brief left it empty. `textIn`, `grownTextIn` and `capText` are shortcuts over it, and `signatureLine` and `slideCounter` are presets of it (`TEXT_LEAF_PRESETS`), each drawing the draft it drew before.

## 0.30.0

### Minor Changes

- 637aaf1: `wrapByCharacters` breaks pieces into lines of at most so many characters, as few as greedy filling makes, the longest shortest and then the least ragged, greedy above an enumeration cap; `glueWords` makes the pieces from the caller's vocabulary, and `wordsAtBreakableSpaces` splits at the spaces a line may break at (TYTO-906).
- db4460b: `filledSize` picks the size at which a text fills its lines best: every size in a range laid out by the caller, scored by `unfilledShare` plus a declared drift term, the sizes that do not fit skipped (TYTO-908).
- a2c0426: `barePicture` takes a blend mode (TYTO-910): `BARE_PICTURE_PARAMETERS` declares `blend`, a choice among `PICTURE_BLEND_MODES` (the scene's blend modes) defaulting to `normal`, and passes it to the image node. With none given the node is the one drawn before. `framedPicture` takes no blend.

### Patch Changes

- Updated dependencies [6ffb85d]
  - @tyto/core@0.62.0
  - @tyto/export-html@0.10.0
  - @tyto/brief-lang@0.12.14
  - @tyto/template-lang@0.8.39

## 0.29.0

### Minor Changes

- d8500c5: `capText` gains an `estimatedAdvance` parameter (TYTO-905): with nothing to measure and an
  area bounded in width, it wraps each written line by whole characters at that advance, as
  news-da-semana's `lineCount` did. The default, 0, keeps counting only the written lines, so
  every render stays the same.
- f2391aa: A brief may name its own colours (ADR 0233, TYTO-911). `colors: { vermelho: '#e30613' }` in the
  frontmatter is a reserved key: each entry is checked as a mark name and a hex colour
  (`W_BRIEF_COLOR_INVALID` otherwise) and reaches the template as `context.colors`.
  `highlightsFromValues` resolves a colour mark the template does not define against those colours,
  after the template's own names, and reports `W_TEMPLATE_MARK_UNKNOWN` for a name nobody defines;
  the host writes it at the mark's range. The plugin protocol is 33: the call carries `colors` and
  the report schema has the new code. A brief without `colors` compiles byte for byte as before.
- 21cb2f9: TYTO-913: an area draws its own box. `area({ box: { fill, stroke, shadow }, radius, … })` draws
  one rect at the area's final size under its flow and floats, with a radius per corner (scaled
  together as CSS does when they overrun a side), an outline and a shadow. The numbers are new
  `AREA_PARAMETERS`; with no paint nothing is drawn and the draft is unchanged. `clampedRadii` is
  exported.
- 59434d4: TYTO-914: an area lays children in a grid or wraps them. `flow: 'grid'` with `columns` or
  `columnMin` and a slot's `span`; `wrap: true` on a row; `crossGap` between lines and grid rows;
  `align: 'baseline'` puts a row's, a line's or a grid row's first baselines on one line. Text
  anchors gain an optional `firstBaseline`, and `firstBaselineOf` is exported. An area that uses
  none of these lays out as before.
- a43f1bc: TYTO-915: `repeat(items, (item, index) => child)` puts a child per item among an area's children,
  named `<area>.<index>` in a named area, absent and collapsing like any other child.
  `areaIn(room, description, { guide: true })` draws each area's outline and name last, at its final
  box, at every level of nesting, without changing any measured size; `GUIDE_OUTLINE` holds its
  colour, stroke rule and label size. Without the option every draft is what it was.

### Patch Changes

- a599b44: `capitals` sets the words inside bold, italic and a mark in capitals too, at any depth, so a capitalised title with a highlighted word no longer comes out in mixed case; a formula and a line break stay as typed (TYTO-917). The azul approved list now uses the kit's `capitals` instead of its own copy, so an emphasised name is set in capitals as well; names without emphasis draw the same bytes.
- e4a8368: `fittedColumn` fits a size only when its pieces run nowhere past the room, so a `gapFloor` of 0 no longer accepts every size; at the floor it reports the room the column lacks to fit (`gapFloor × Σweights − free`, the real overrun at a `gapFloor` of 0) and any orphan the floor leaves (TYTO-916).
- Updated dependencies [f2391aa]
  - @tyto/core@0.61.0
  - @tyto/brief-lang@0.12.13
  - @tyto/export-html@0.9.1
  - @tyto/template-lang@0.8.38

## 0.28.0

### Minor Changes

- 1547808: Add `area` and `areaIn`: a layout area that groups children in a column or a row, with gaps,
  padding, justify and align, sizes each child fixed, by its content or by a weighted share of
  the room left, floats children above the flow, collapses when empty, and takes the brief's
  order. `stackIn`, `rowIn` and `insetIn` are now shortcuts over it and draw the same bytes.

## 0.27.1

### Patch Changes

- Updated dependencies [5021080]
- Updated dependencies [5021080]
  - @tyto/core@0.60.0
  - @tyto/export-html@0.9.0
  - @tyto/brief-lang@0.12.12
  - @tyto/template-lang@0.8.37

## 0.27.0

### Minor Changes

- c9821b2: The arrangements take an area and a parameter schema (TYTO-891): `stackIn`, `rowIn`, `insetIn`, `markIn` and `iconIn` with `STACK_PARAMETERS`, `ROW_PARAMETERS`, `INSET_PARAMETERS`, `MARK_PARAMETERS` and `ICON_PARAMETERS`, returning their overflow; a stack item may state its own gap above it; `stackIn` and `blockColumn` take `measureFrom: 'capitals'`; and `weightedSpacing` returns a weights mismatch as a result. `stack`, `row`, `inset`, `mark`, `icon` and the deprecated `spaceByWeight` draw the same bytes as before.
- 7c7172f: The buttons and cards take an area and a parameter schema (TYTO-891): `buttonRowIn`, `cardIn` and `cardRowIn` with `BUTTON_ROW_PARAMETERS`, `CARD_PARAMETERS` and `CARD_ROW_PARAMETERS`, returning their overflow instead of reporting it. `buttonRow`, `card` and `cardRow` draw the same bytes and report the same overflow as before.
- 9eb8096: `capText` draws text placed by the top of its capitals as a measured block, with `capOffset`, `plainRuns`, `FontMetrics` and `DEFAULT_METRICS`; a `Block` may carry an `anchor` (its first capitals and last baseline) that `stack`, `row` and `inset` pass on, absent where no child has words; and the slot readers `slotText`, `richTextOf`, `slideRichLines`, `slotRichLines` and `trimmed` move into the kit from the template repositories that copied them (TYTO-793, ADR 0230).
- 6a53068: `fitText` sets a text at the largest size that fits its area under a policy (`oneLine`, `fill`, `balance`), the sizes tried listed by `fitSizes` from a step rule that is data (`FIT_TEXT_PARAMETERS`); and `balance`, `breakPieces` and `endsOnFunctionWord` move here from house-style, the function words an input the caller hands in (TYTO-889).
- b9c843e: `fittedColumn` sets a column of pieces built at a trial size at the largest size whose every gap stays above a floor, then settles its text and each extra for an orphan, the overflow reported at the floor (`FITTED_COLUMN_PARAMETERS`, TYTO-889).
- f100351: Picture primitives that return blocks (TYTO-625): `framedPicture` draws a file in a frame (border, bar, rounded inside corners as one even-odd outline, an optional shadow) and `barePicture` draws it alone, each sized from an area and its parameter schema (`FRAMED_PICTURE_PARAMETERS`, `BARE_PICTURE_PARAMETERS`); `frameOutlinePath` builds the frame's outline.
- 7d3eedd: `huggedText` lays text out as wide as its widest line up to a limit, and `paddedCard` draws a padded, rounded, optionally shadowed surface around any block, padding from its box or its capitals (`HUGGED_TEXT_PARAMETERS`, `PADDED_CARD_PARAMETERS`); `labelValueRuns` writes `Label: value` facts as runs in two styles (`LABEL_VALUE_PARAMETERS`); and a `titleBlock` text part may say `measured` to take its measured height (TYTO-890).
- f9bf98c: `slideCounter` draws `01 I 04` from the artwork's index and count, the current number in its own weight, placed by its capitals (`SLIDE_COUNTER_PARAMETERS`); `iconInDisc` centres an icon in a filled circle (`ICON_IN_DISC_PARAMETERS`); `BOOKMARK_ICON` joins the outlined icons; and an `Icon` may say `fillRule: 'evenodd'`, nonzero when it says nothing (TYTO-888).
- 7c71fd9: Shape primitives that return blocks (TYTO-886): `shape` (rect, rounded, capsule, circle) in the caller's paint with an optional outline, `rule`, `cornerBracket`, `plus` and `arrowShape`, each with its parameter schema; and the path helpers `arrowPath`, `cornerBracketPath`, `roundedRectPath`, `circlePath` and `capsulePath` for glyph data a template keeps.
- 920a37a: `signatureLine` draws a signature or a slot's text on one measured line placed by its capitals (`SIGNATURE_LINE_PARAMETERS`), and `carouselFooter` stands the signature and an optional leading and trailing piece on the foot of the page `sealed` returns, as a layer that rises with the seal (`CAROUSEL_FOOTER_PARAMETERS`) (TYTO-887).
- 7201ccb: `roleOf` reads a slide's role from its flags in the template's precedence, a bare continuation carrying a role on from the slides before (`context.artworks`), and says which role flags were written together; `flag` and `oneOf` read a flag and an enum value with a fallback (TYTO-552).
- ece2dde: The tables take an area and a parameter schema (TYTO-891): `tableIn` and `slotTableIn` with `TABLE_PARAMETERS` and `SLOT_TABLE_PARAMETERS`, a number given as a parameter laid over the style's own (`tableStyleWith`, `slotTableStyleWith`), returning their overflow. `table` and `slotTable` draw the same bytes as before.
- 4a253f2: The text pieces take an area and a parameter schema (TYTO-891): `textIn`, `grownTextIn`, `titleBlockIn` and `levelStackIn` with `TEXT_PARAMETERS`, `GROWN_TEXT_PARAMETERS`, `TITLE_BLOCK_PARAMETERS` and `LEVEL_STACK_PARAMETERS`, returning their overflow and an anchor at their capitals; `titleBlockIn` takes `measureFrom: 'capitals'`. `textBlock`, `grownTextBlock`, `titleBlock` and `levelStack` draw the same bytes as before.

## 0.26.0

### Minor Changes

- 962a159: BREAKING: `pillTable` and its types `PillTableStyle`, `PillTableColumn` and `PillTableContent` are gone; use `slotTable`, `SlotTableStyle`, `SlotTableColumn` and `SlotTableContent`, the same function and types under their names since TYTO-859 (TYTO-879). Its last callers, agenda-semana and aprovados, moved to `slotTable` in their 1.2.0 releases.

## 0.25.0

### Minor Changes

- ae7f24b: `buttonRow`: a button's `words` are optional, so a button may hold an icon alone, and a trailing piece may sit after the words with no box when the style gives none (TYTO-884). A button with words and no box-less piece is as wide and drawn as before.

## 0.24.0

### Minor Changes

- 337b8db: `table`: a row kind may name its rows' group (`name`, over `names.row`), and a zebra entry may be `null`, a row of that kind with no shape (TYTO-878).

## 0.23.1

### Patch Changes

- 75abad8: TYTO-860: the outlined icons (`HEART_ICON`, `BALLOON_ICON`, `PAPER_PLANE_ICON`) paint their
  inside with nothing; without a fill the exporter filled them black.

## 0.23.0

### Minor Changes

- fab7333: TYTO-860: `buttonRow`, one component for a call to action — a row of pills, each filled or
  outlined, holding an optional leading icon, its words and an optional end cap. Four
  single-colour icons drawn for the kit (`HEART_ICON`, `BALLOON_ICON`, `PAPER_PLANE_ICON`,
  `ARROW_ICON`) through `icon`, coloured by the caller, and `capitals` for words set in
  capitals.

## 0.22.0

### Minor Changes

- 7a62f1e: TYTO-859: `table`, a generic table that lays out cells and draws no words — fixed, fill or
  measured columns, row kinds with their own fill and zebra, bands, corners on every cell or on
  the table's outer edge, and cell content handed in as blocks built by the text components.
  `pillTable` is now `slotTable`, that table with a slot reading on top; the old names stay as
  deprecated aliases. house-style's presets use the new names.

## 0.21.0

### Minor Changes

- 0af3cbd: TYTO-853: a block's letters, its inner spaces and the room above it come apart. `peso` takes
  `1` to `8` (`weight6` to `weight8`: 1.6, 1.8, 2); `tamanho` scales only the letters and
  `espaco` only the spaces inside the block, each replacing its side of `peso`; `distancia`
  multiplies the gap above its block (`distance1` to `distance5`: 0, 0.5, 1, 1.5, 2).
  `scalesOf(slot)` reads all four for a column entry, which now carries `spacing` and
  `distance` beside `scale`; `build` receives the spacing as a third argument, and
  `bodyBlock` takes it as a fourth. A brief that writes none of the new adjustments draws as
  before.
- 9276e0e: TYTO-854 (ADR 0229): inside one `|` part, a typed `\` followed by a mark starts a piece at that
  level, returned by `levelsOf` as one more part marked `joined: true` and drawn by `levelStack`
  as the next line of one text, with no part gap above it. Text after a `\` with no mark stays in
  the piece before it, so `# Concurso ABIN \ 2027` reads as before.

## 0.20.0

### Minor Changes

- 1fad9ed: `levelsOf` marks an item a blank line separates from the one before it with `paragraph: true` (ADR 0205 note of 2026-11-23, TYTO-845), so a template's `lineGap` can give a paragraph its own space. A template that reads no mark draws as before.

## 0.19.1

### Patch Changes

- Updated dependencies [5981718]
  - @tyto/core@0.59.0
  - @tyto/brief-lang@0.12.11
  - @tyto/export-html@0.8.17
  - @tyto/template-lang@0.8.36

## 0.19.0

### Minor Changes

- f5a7aec: `entriesInOrder` gives the block column one entry per placed block of `context.order`, so two `::corpo`, or a shared title and a slide's own, are two blocks in the brief's order, each at its own `peso` (TYTO-839, ADR 0227).

### Patch Changes

- Updated dependencies [8264b41]
- Updated dependencies [8264b41]
  - @tyto/brief-lang@0.12.10
  - @tyto/core@0.58.0
  - @tyto/export-html@0.8.16
  - @tyto/template-lang@0.8.35

## 0.18.0

### Minor Changes

- 6df5351: TYTO-834: `levelsOf` reads `#` to `######` (levels 1 to 6, `DEEPEST_LEVEL` 6); seven or more,
  or a mark glued to its word, stay words. `bodyBlock` takes sizes for `####` to `######` when a
  template gives them, draws a deeper level it gives none at the nearest level above, and sizes an
  unmarked line by the smallest marked level the block uses. `peso` takes `1` to `5` with `3` the
  block as designed (0.7, 0.85, 1, 1.2, 1.4; `weight1` to `weight5` in `BLOCK_COLUMN_PARAMETERS`,
  which replace `lightWeight`, `normalWeight` and `heavyWeight`). A brief written with the three
  weights changes: `{peso: 1}` was 0.85 and is now 0.7, `{peso: 3}` was 1.2 and is now the
  designed size.

### Patch Changes

- Updated dependencies [4387c26]
- Updated dependencies [3b06a14]
  - @tyto/core@0.57.0
  - @tyto/brief-lang@0.12.9
  - @tyto/export-html@0.8.15
  - @tyto/template-lang@0.8.34

## 0.17.0

### Minor Changes

- 88db95a: TYTO-831: `bodyBlock` draws a body, the lines of general information under a title, as one block
  of its own (ADR 0224): it reads the levels (`|`, `#` to `###`, `---`), takes the area's width and
  a scale, and enters a `blockColumn` as an entry with its own `peso`. A line with no mark is drawn
  smaller than every marked level: the smallest marked size times `unmarkedRatio` (0.8 by default,
  `bodySize`). Its numbers are declared in `BODY_PARAMETERS`.
  `bodyBlock` takes the body's words and reads them with `levelsOf(text, { readByPosition: false })`,
  the new option that keeps a first line with no mark at the base level instead of reading it as a
  name.

## 0.16.0

### Minor Changes

- 6f162da: TYTO-824: `blockColumn` lays a template's information blocks out as one column over an area
  (ADR 0224): in the brief's order (`context.order`, ADR 0225), a block the brief left out taking
  no room, the gaps the template states per pair, and the group centred between the area's top and
  bottom, with what does not fit reported as `overflow`. `weightOf` reads a slot's `peso`
  adjustment (`1`, `2`, `3`) as the scale its block is built at, 0.85, 1 and 1.2 by default. Every
  number the column uses is a declared parameter in `BLOCK_COLUMN_PARAMETERS`, read with
  `parameterValues`; `Area` and the parameter schema types are exported for the pieces that follow.
- 7adc40a: TYTO-825: `mainLineScale` answers the scale at which a title's `#` part fills its area's width
  on one line, kept between `minScale` and `maxScale` (0.7 and 1.6 by default) and lowered until
  the head fits the area's height when the caller says how tall it comes out (`heightAt`).
  `blockColumn` fits a group taller than its area: every block is rebuilt smaller by one factor,
  down to `shrinkFloor` (0.7), then the column grows above its top by up to `reach` (`rise`), and
  what is still left over is `overflow`. Both pieces declare their numbers as parameters
  (ADR 0224).

### Patch Changes

- 94b7fa4: `levelsOf` keeps a `\` the author typed inside its part, drawn as a line break there, instead of
  starting a new level line; the spaces against it and a break at either end of a part are taken
  off. `cardSegments` reads through it, so a card's band, title and foot break the same way.
- Updated dependencies [65053a6]
  - @tyto/core@0.56.0
  - @tyto/brief-lang@0.12.8
  - @tyto/export-html@0.8.14
  - @tyto/template-lang@0.8.33

## 0.15.1

### Patch Changes

- Updated dependencies [8fe6719]
  - @tyto/core@0.55.1
  - @tyto/brief-lang@0.12.7
  - @tyto/export-html@0.8.13
  - @tyto/template-lang@0.8.32

## 0.15.0

### Minor Changes

- 2decc39: `card` draws an outlined box cut into segments from top to bottom, any of them a filled band
  that takes the corners of the edge it reaches; it grows to its segments, or keeps a fixed
  height and reports the overflow. `cardRow` draws cards side by side at one height, their first
  bands lined up and each one's room before its foot. `cardSegments` reads an `::apelo`'s levels
  as a title, a band and a foot; `bandBottom` gives the edge a caller pins so a growing band
  rises (TYTO-800).

### Patch Changes

- Updated dependencies [2df7157]
  - @tyto/core@0.55.0
  - @tyto/brief-lang@0.12.6
  - @tyto/export-html@0.8.12
  - @tyto/template-lang@0.8.31

## 0.14.0

### Minor Changes

- f7eda34: `levelStack` takes a space per pair of neighbours: `lineGap` accepts a function of the items
  above and below the gap, and `gap` a function of the two parts of a line around it. A number
  keeps today's spacing. `LevelStackStyle` is now a type alias; `lineGap` is required when `gap`
  is a function. The new `LevelGap` type names either form (TYTO-810).

### Patch Changes

- @tyto/export-html@0.8.11

## 0.13.1

### Patch Changes

- 033e2d2: `levelsOf` reads only a block's first line by position. A later line with no `#` is a
  supporting line, all of it at the base level after the block's main part, so the cargos under
  an exam's name no longer come out as a second title.

## 0.13.0

### Minor Changes

- 833e7ec: `compile(..., { guide: true })` builds the guide for art painted outside Tyto (ADR 0220): every
  external slot left empty, an outlined area named by its slot for each node a text or picture
  slot produced, each frame's new optional `guide` cutting its top-level nodes into the `texto`,
  `areas`, `arte` and `decoracao` layers, and one empty canvas per `inline` slot. `parseScene`
  refuses a guide that does not cut its frame exactly. Without `guide` a Scene is what it was.
  `compileTemplate` takes the same `guide` option, and `arte-teste` pins its guide Scene.
- b3aa927: `levelsOf` reads a block's lines as `docs/slot-vocabulary.md` ranks them: `|` between parts,
  `#` to `###` for a part's level, the main part by position when a line has no mark, and a line
  of `---` as the divider. `levelStack` draws them one part per row, each row as tall as its
  measured words, with the level's look and the divider the template supplies.

### Patch Changes

- Updated dependencies [833e7ec]
- Updated dependencies [7e43e5c]
- Updated dependencies [6465865]
- Updated dependencies [cfd96ff]
- Updated dependencies [6f50dd3]
- Updated dependencies [0f19f1f]
  - @tyto/core@0.54.0
  - @tyto/export-html@0.8.10
  - @tyto/brief-lang@0.12.5
  - @tyto/template-lang@0.8.30

## 0.12.9

### Patch Changes

- Updated dependencies [c3fc939]
- Updated dependencies [5f0d18c]
- Updated dependencies [912e97e]
  - @tyto/core@0.53.0
  - @tyto/export-html@0.8.9
  - @tyto/brief-lang@0.12.4
  - @tyto/template-lang@0.8.29

## 0.12.8

### Patch Changes

- Updated dependencies [48cca9b]
  - @tyto/core@0.52.0
  - @tyto/brief-lang@0.12.3
  - @tyto/export-html@0.8.8
  - @tyto/template-lang@0.8.28

## 0.12.7

### Patch Changes

- Updated dependencies [0057d72]
  - @tyto/core@0.51.2
  - @tyto/brief-lang@0.12.2
  - @tyto/export-html@0.8.7
  - @tyto/template-lang@0.8.27

## 0.12.6

### Patch Changes

- Updated dependencies [99e90f3]
  - @tyto/core@0.51.1
  - @tyto/brief-lang@0.12.1
  - @tyto/export-html@0.8.6
  - @tyto/template-lang@0.8.26

## 0.12.5

### Patch Changes

- Updated dependencies [a73ab4e]
- Updated dependencies [1134d6e]
  - @tyto/core@0.51.0
  - @tyto/brief-lang@0.12.0
  - @tyto/export-html@0.8.5
  - @tyto/template-lang@0.8.25

## 0.12.4

### Patch Changes

- Updated dependencies [fb4d987]
  - @tyto/core@0.50.0
  - @tyto/brief-lang@0.11.2
  - @tyto/export-html@0.8.4
  - @tyto/template-lang@0.8.24

## 0.12.3

### Patch Changes

- @tyto/export-html@0.8.3

## 0.12.2

### Patch Changes

- Updated dependencies [560d12e]
- Updated dependencies [2d49c56]
  - @tyto/core@0.49.0
  - @tyto/brief-lang@0.11.1
  - @tyto/export-html@0.8.2
  - @tyto/template-lang@0.8.23

## 0.12.1

### Patch Changes

- 7ddffdd: A text line at column 0 under a directive is a body line of that directive, exactly as if it
  were indented (TYTO-708, ADR 0202): `::lamina` / `Linha um` / `Linha dois` is one slide with
  two lines and compiles to the Scene of its indented twin. A blank line between two column-0
  lines is a paragraph, and a column-0 comment followed by column-0 text stays in the block
  (ADR 0204, note of 2026-11-16). Text before the first directive is still `E_SYNTAX`. No brief
  that compiled before changes: a column-0 text line used to be a syntax error.

  `@tyto/core`: new warning `W_LIKELY_DIRECTIVE`, for a column-0 body line that starts with a
  single `:` and a name (`:titulo X`), which is kept as text.

  `@tyto/editor`: tests pin folds, `briefBlocks`, sticky scroll and completion on a column-0
  body line (test only). `@tyto/template-kit`: a contract test compiles the unindented brief
  against its indented twin (test only).

- Updated dependencies [7ddffdd]
- Updated dependencies [5bb9f91]
- Updated dependencies [4c9efc2]
- Updated dependencies [73070bb]
- Updated dependencies [5def566]
- Updated dependencies [39207a9]
  - @tyto/brief-lang@0.11.0
  - @tyto/core@0.48.0
  - @tyto/export-html@0.8.1
  - @tyto/template-lang@0.8.22

## 0.12.0

### Minor Changes

- d52b7b7: TYTO-557: a blank line between two lines of text makes a paragraph, and the template sets its
  space (ADR 0205, superseding ADR 0087 on this point). `parseBrief` marks the `Break` at the
  boundary `paragraph: true`; several blank lines are one, and one at the start or the end of a
  block, or a comment line, makes none. `runsOf` takes `paragraphSpacing` (px) and the Scene's
  `LineBreak` gains an optional `space`; template-kit's `TextStyle` passes `paragraphSpacing`
  through. Layout counts the space in the height and scales it with a shrink; `export-html` draws
  it as a block that tall after the `<br>`, `export-svg` moves the next baseline down. The
  default is 0, which writes the plain break: a template that declares nothing draws exactly as
  before. Format Brief keeps a blank line under a head with text of its own, and `writeBrief`
  keeps a run of blank lines between two lines of a value as one.

### Patch Changes

- 052247d: TYTO-678: a text node can draw a formula with a stacked fraction, superscripts and subscripts
  (ADR 0206). `TextRun` gains `FormulaRun { kind: 'formula', text, math, font, size, weight,
style, color, layout? }`; `text` is the linear reading, so code that reads `run.text` after
  excluding breaks keeps compiling. A template that switches on `run.kind` exhaustively must
  handle `formula`. `measureText` lays a formula out with a fixed geometry, its glyphs through
  the ADR 0168 face chain, keeps it whole on a line and makes its line taller by what the
  formula reaches past the strut; `layoutFormula` and `linearReading` are exported, and `Face`
  gains optional `ascent`, `descent` and `ink`. `referenceRun` may return a formula. Both
  exporters draw the placed pieces and rules: `export-html` as an inline-block holding an inline
  `<svg>`, `export-svg` as `<text>` and `<rect>` with the line's text moved past the formula.
  Template-kit's `rebreak` never splits a formula. The brief syntax ships in TYTO-734.
- Updated dependencies [d52b7b7]
- Updated dependencies [052247d]
  - @tyto/core@0.47.0
  - @tyto/brief-lang@0.10.0
  - @tyto/export-html@0.8.0
  - @tyto/template-lang@0.8.21

## 0.11.9

### Patch Changes

- Updated dependencies [a232861]
- Updated dependencies [54bbebf]
- Updated dependencies [69b00fe]
- Updated dependencies [85f200f]
- Updated dependencies [917636f]
  - @tyto/core@0.46.0
  - @tyto/brief-lang@0.9.0
  - @tyto/export-html@0.7.22
  - @tyto/template-lang@0.8.20

## 0.11.8

### Patch Changes

- Updated dependencies [46a013d]
- Updated dependencies [d700cf3]
- Updated dependencies [ef76145]
- Updated dependencies [1fae4a5]
- Updated dependencies [30bb335]
- Updated dependencies [399281d]
- Updated dependencies [ca2bc10]
  - @tyto/core@0.45.0
  - @tyto/brief-lang@0.8.4
  - @tyto/export-html@0.7.21
  - @tyto/template-lang@0.8.19

## 0.11.7

### Patch Changes

- Updated dependencies [9aa8b41]
- Updated dependencies [68a241a]
- Updated dependencies [fe22e84]
- Updated dependencies [0ed9eba]
  - @tyto/core@0.44.0
  - @tyto/brief-lang@0.8.3
  - @tyto/export-html@0.7.20
  - @tyto/template-lang@0.8.18

## 0.11.6

### Patch Changes

- Updated dependencies [4cae56d]
- Updated dependencies [94c593c]
  - @tyto/core@0.43.1
  - @tyto/export-html@0.7.19
  - @tyto/brief-lang@0.8.2
  - @tyto/template-lang@0.8.17

## 0.11.5

### Patch Changes

- @tyto/export-html@0.7.18

## 0.11.4

### Patch Changes

- Updated dependencies [7345ac7]
  - @tyto/core@0.43.0
  - @tyto/export-html@0.7.17
  - @tyto/brief-lang@0.8.1
  - @tyto/template-lang@0.8.16

## 0.11.3

### Patch Changes

- Updated dependencies [cd096ab]
- Updated dependencies [ed7a364]
- Updated dependencies [4a91cef]
- Updated dependencies [4db076c]
- Updated dependencies [c0875cc]
- Updated dependencies [64a7b70]
  - @tyto/core@0.42.0
  - @tyto/brief-lang@0.8.0
  - @tyto/export-html@0.7.16
  - @tyto/template-lang@0.8.15

## 0.11.2

### Patch Changes

- Updated dependencies [6b193ff]
- Updated dependencies [fb529a1]
  - @tyto/core@0.41.0
  - @tyto/export-html@0.7.15
  - @tyto/brief-lang@0.7.13
  - @tyto/template-lang@0.8.14

## 0.11.1

### Patch Changes

- Updated dependencies [6f4c86e]
- Updated dependencies [f658466]
- Updated dependencies [4a7c29d]
- Updated dependencies [8d081ec]
  - @tyto/core@0.40.0
  - @tyto/brief-lang@0.7.12
  - @tyto/export-html@0.7.14
  - @tyto/template-lang@0.8.13

## 0.11.0

### Minor Changes

- d2ca2f1: `@tyto/core/template` exports `fallbackChain`, the symbol fallback chain of ADR 0168, so a template's faces test derives the chain's faces instead of copying the rule (TYTO-619). The kit's `rebreak` never inserts a break before a standalone math operator, keeping ADR 0169's rule when it pulls a word down to an orphan (TYTO-617), and `highlightsFromValues` takes the template's declared faces and snaps `highlight-weight` to the nearest of them, a tie going to the heavier (TYTO-619). The default `KEEP_TOGETHER_RULES` keep a number with its unit of measure from a closed list (`3 s`, `10 kg`, `25 °C`), and leave a word that only starts like a unit (`3 salas`) breakable (TYTO-620).

### Patch Changes

- Updated dependencies [d2ca2f1]
  - @tyto/core@0.39.0
  - @tyto/brief-lang@0.7.11
  - @tyto/export-html@0.7.13
  - @tyto/template-lang@0.8.12

## 0.10.1

### Patch Changes

- 2bc82e0: `settle` now moves a word down as a last resort even when the line above is left with one word, judged against the paragraphs the author wrote (TYTO-616).
- Updated dependencies [b5d2c00]
  - @tyto/core@0.38.0
  - @tyto/brief-lang@0.7.10
  - @tyto/export-html@0.7.12
  - @tyto/template-lang@0.8.11

## 0.10.0

### Minor Changes

- d1cd8ba: TYTO-554: `runsOf` takes bold and italic as a partial style, so bold can change the colour
  (a number still means a weight). The kit gains `highlights(spec)` — bold, italic and named
  marks as data, varied per place with `.with()` — `highlightsFromValues` for the shared value
  names, `richTextOfPlain` for `**…**` and marks in frontmatter text, and `TextStyle.highlights`.

### Patch Changes

- Updated dependencies [6d363a3]
- Updated dependencies [7c650a4]
- Updated dependencies [d1cd8ba]
  - @tyto/core@0.37.0
  - @tyto/brief-lang@0.7.9
  - @tyto/export-html@0.7.11
  - @tyto/template-lang@0.8.10

## 0.9.0

### Minor Changes

- 28dc351: TYTO-593: `keepTogether` and `keepTogetherText` join a currency sign and its amount, an amount and its scale word, and a number and its percent with a no-break space before layout, so a line never ends on `R$` with the amount on the next. The rules are data (`KEEP_TOGETHER_RULES`, regular-expression sources) a template extends; a template opts in by calling it.
- cd5d279: TYTO-594: `labelOf` and `labelOfText` split a line into its label, what comes before its first `:`, and its text. The separator, the longest label and the separators that do not count (a time, a URL) are the caller's data, `**…**` is kept on both sides, and the template styles the label.

## 0.8.0

### Minor Changes

- 577052d: `settle` first breaks the line above a paragraph's lone last word one word earlier, at the same size and spacing, before it tries letter spacing and a smaller size (TYTO-521, ADR 0167 amended). The rebroken runs come back as `setting.runs`; a template that ignores them draws as before. `rebreak` is exported on its own, and `OrphanLimits.rebreak: false` turns it off.

## 0.7.1

### Patch Changes

- e94aa55: `@tyto/template-kit` takes `ORPHAN_WORD_LIMIT` from `@tyto/core/template`, which now exports it, instead of the `@tyto/core` root (TYTO-517). Since 0.7.0 a template that bundled the kit inlined the core root's font reader and YAML parser, and came out about three times its size.
- Updated dependencies [e94aa55]
  - @tyto/core@0.36.1
  - @tyto/brief-lang@0.7.8
  - @tyto/export-html@0.7.10
  - @tyto/template-lang@0.8.9

## 0.7.0

### Minor Changes

- 05c9f83: A template spaces its blocks by weight and keeps orphans off its text (ADR 0167, TYTO-516).
  `@tyto/template-kit` gains `spaceByWeight`, which shares the room between two edges out by
  weight so the gaps scale together and equal outer weights centre the blocks, and `settle`,
  which clears a paragraph's last line of one word with letter spacing and then a smaller size
  within the template's limits. What it cannot clear, `reportOrphan` reports as the new
  `W_TEMPLATE_ORPHAN` warning, which `@tyto/core` adds to the closed list a template may report.
  The report carries the word, so the plugin RPC protocol is 14.

### Patch Changes

- Updated dependencies [9021b50]
- Updated dependencies [93fb9c9]
- Updated dependencies [147eafa]
- Updated dependencies [bd56ec5]
- Updated dependencies [05c9f83]
  - @tyto/core@0.36.0
  - @tyto/template-lang@0.8.8
  - @tyto/export-html@0.7.9
  - @tyto/brief-lang@0.7.7

## 0.6.0

### Minor Changes

- 04233fc: TYTO-454: `@tyto/template-kit/testing` compiles a markup template (`template.html`) handed in as text, and `@tyto/template-lang` joins the published contract.

### Patch Changes

- fc3bee5: Tests and comments stop naming the production templates as if they were built in (TYTO-436): a test's template name is invented or one of the pack's test templates, and a comment about a template in its own repository names the repository. No behaviour changes.
- Updated dependencies [fc3bee5]
- Updated dependencies [04233fc]
- Updated dependencies [6881557]
- Updated dependencies [4168183]
  - @tyto/brief-lang@0.7.6
  - @tyto/core@0.35.0
  - @tyto/template-lang@0.8.7
  - @tyto/export-html@0.7.8

## 0.5.0

### Minor Changes

- eca9871: A template knows an image's width and height (TYTO-481, ADR 0158). `AssetRef` gains an optional `size: { w, h }`, read by the host off the header of a brief's image, a plugin-served image or a file in the template's own folder, and absent when no header parsed. `imageHeight(asset, width, fallback)` in `@tyto/template-kit` sizes a frame to it, so a frame follows the picture without a proportion written on the slide. **Breaking for plugins: the protocol is 13** (ADR 0149 point 4), because a guest on 12 refuses a ref that carries `size`.

### Patch Changes

- Updated dependencies [503f924]
- Updated dependencies [6d431f6]
- Updated dependencies [eca9871]
- Updated dependencies [b7c5136]
- Updated dependencies [993b9f6]
- Updated dependencies [b40dea8]
- Updated dependencies [0164874]
- Updated dependencies [cd14464]
- Updated dependencies [0d828d3]
  - @tyto/core@0.34.0
  - @tyto/export-html@0.7.7
  - @tyto/brief-lang@0.7.5

## 0.4.3

### Patch Changes

- Updated dependencies [f612e26]
- Updated dependencies [096f80e]
  - @tyto/core@0.33.0
  - @tyto/brief-lang@0.7.4
  - @tyto/export-html@0.7.6

## 0.4.2

### Patch Changes

- Updated dependencies [c590e01]
- Updated dependencies [e7588e9]
- Updated dependencies [4388575]
- Updated dependencies [e2b72a7]
  - @tyto/core@0.32.0
  - @tyto/brief-lang@0.7.3
  - @tyto/export-html@0.7.5

## 0.4.1

### Patch Changes

- Updated dependencies [a5912e7]
  - @tyto/core@0.31.0
  - @tyto/brief-lang@0.7.2
  - @tyto/export-html@0.7.4

## 0.4.0

### Minor Changes

- 46a0b89: TYTO-438: a template's manifest may declare what a configuration can change in it, under `values` — each a `color`, `length`, `number`, `face` or `image`, with its default and, for a length or a number, its limits (ADR 0153). `compile` hands the template the resolved values as `context.values`, the defaults overlaid by `CompileOptions.values`, and a supplied value the template did not declare, of the wrong kind or outside its limits is a warning at its range (`W_TEMPLATE_VALUE_UNKNOWN`, `W_TEMPLATE_VALUE_INVALID`) while the default stands. A template reads them with `numberValue`, `colorValue`, `faceValue` and `imageValue` from `@tyto/core/template`. `compileTemplate` in `@tyto/template-kit/testing` takes `values`. The house's one-image table reads its title gap, title and body size limits, optical drop and colours this way (`TABLE_VALUE_DEFAULTS`), and the built-in `tabela-roxo` declares them, drawing the same bytes when nothing is configured. Nothing reads a plugin file's configuration yet (TYTO-439), and values do not cross to a template in a plugin's process yet.

### Patch Changes

- Updated dependencies [7115286]
- Updated dependencies [46a0b89]
  - @tyto/core@0.30.0
  - @tyto/brief-lang@0.7.1
  - @tyto/export-html@0.7.3

## 0.3.0

### Minor Changes

- dfbadc7: Add `@tyto/template-kit/testing`: `compileTemplate` compiles a brief against one code template through the real brief parser, `resolve`, `compile` and the HTML exporter, and answers the scene and one HTML document per frame, so a template's own repository keeps its fixture + snapshot tests without a Tyto checkout (ADR 0152). The kit now depends on `@tyto/brief-lang` and `@tyto/export-html`, which are published with the contract.

## 0.2.2

### Patch Changes

- Updated dependencies [d4a6939]
- Updated dependencies [08b936d]
- Updated dependencies [7342c02]
- Updated dependencies [15997e9]
- Updated dependencies [93fcb8b]
- Updated dependencies [ea97dc3]
- Updated dependencies [c005b91]
- Updated dependencies [2495d0d]
- Updated dependencies [6abf89f]
- Updated dependencies [53e01c3]
- Updated dependencies [ae75027]
- Updated dependencies [fe85505]
- Updated dependencies [5a0c7c5]
- Updated dependencies [8e9c9c4]
- Updated dependencies [ab9512e]
- Updated dependencies [d3df40e]
- Updated dependencies [4aba89c]
- Updated dependencies [58f54d6]
- Updated dependencies [7a5f578]
- Updated dependencies [3355317]
- Updated dependencies [eb55249]
- Updated dependencies [a2b7fbd]
- Updated dependencies [532221f]
- Updated dependencies [5f98674]
- Updated dependencies [cfa70ff]
- Updated dependencies [bdab5da]
- Updated dependencies [eb0694a]
- Updated dependencies [dded20c]
- Updated dependencies [e4ce1e8]
- Updated dependencies [fdcfda9]
- Updated dependencies [4186112]
- Updated dependencies [3921252]
  - @tyto/core@0.29.0

## 0.2.1

### Patch Changes

- Updated dependencies [b20fe47]
- Updated dependencies [7dad141]
- Updated dependencies [4532332]
  - @tyto/core@0.28.0

## 0.2.0

### Minor Changes

- 3fab91f: TYTO-185: add the configurable components `pillTable` (a table read out of one slot) and `titleBlock` (a centred column of optional picture, words and rule), the `bandedPage` arrangement, and `mark`, `textBlock`, `grownTextBlock` and the brief-row readers (`lines`, `fields`, `rowGroups`). Add the `aprovados` template, the azul approved list, built only from those and the brand module. `agenda-semana` now composes the azul brand module (`templates/_azul/`) and renders the same pixels, except that the footer arrow is no longer drawn on the last slide: it announces a next slide, and the last one has none.
- e35546e: TYTO-201: an optional `selo` slot on `agenda-semana` (4.2.0), `aprovados` (4.2.0), `simulados-semana-ocre` and `simulados-semana-vinho` (1.1.0) — an art 1080 × 140 glued to the foot of the last grid slide, never on a story. With it the page above shrinks by 140: the middle centres above the seal and the footer stands on it. Write `selo: ./selo.png` in the frontmatter. The kit gains `sealed`, and `selo` joins the standard slot vocabulary as a reserved `image` name.
- b02313b: TYTO-200: three new templates, `simulados-semana-roxo`, `simulados-semana-ocre` and `simulados-semana-vinho` — the weekly mock-exam agenda of roxo (stories only), ocre and vinho, one composition in three accents. Each `::lamina` is one slide: `Domingo 26/10 | Aplicação às 08h30 & correção às 14h` starts a day and every line with no `|` under it is one of its exams. The title is on every slide; the call to comment is on the last grid only, in the brief's optional `::chamada` or in the house's line. Rows are 700 px wide, or as wide as the slide's longest exam up to 856; the owl and the sign-off stand on a 112 px gutter. `pillTable` gains a group `caption`, the band under a heading drawn from the heading line's second field.
- 525639b: TYTO-202: a template reports warnings beside its frame (ADR 0058). `TemplateContext` gains `report`, which takes one of a closed list of codes — the first is `W_TEMPLATE_OVERFLOW` — and `compile` writes the catalog's diagnostic with the artwork, the format and the range of the directive the artwork came from. An installed code template's reports cross back from its plugin's process beside the frame, as `ok({ frame, reports })`, checked against that list. `reportOverflow` in `@tyto/template-kit` reports content that runs past the page, and the weekly mock-exam agendas use it: a slide that runs off the grid now renders with a warning instead of being cut in silence. A context built by hand passes `reportNothing`.

### Patch Changes

- 7950dc3: TYTO-223: a plugin contributes a brand kit — a logo mark and a signature per brand id — through
  the new `brand-kit` extension point, and a template reads the kit of its own manifest's `brand`
  from `context.brand` (ADR 0063). `TemplateContext` gains the required `brand` field; a context
  built by hand passes `noBrandKit`. `CompileOptions` and `JobPorts` take `brandKits`, which
  `PluginRegistry.brandKitsByBrand()` merges: the plugin registered first keeps a brand, and
  `W_BRAND_KIT_SHADOWED` names the one it hid. The kit is data and crosses to an installed code
  template with the call, so the isolation protocol is now version 3. `Mark` moves to
  `@tyto/core` as `MarkShape`; `@tyto/template-kit` still exports it as `Mark`.
- Updated dependencies [0937670]
- Updated dependencies [37fd201]
- Updated dependencies [7950dc3]
- Updated dependencies [8300c78]
- Updated dependencies [bf7c79a]
- Updated dependencies [8ca8eed]
- Updated dependencies [a84b756]
- Updated dependencies [a33a192]
- Updated dependencies [733f779]
- Updated dependencies [d4aac5b]
- Updated dependencies [94fdee3]
- Updated dependencies [eaf6ece]
- Updated dependencies [cd25d2d]
- Updated dependencies [5c0611f]
- Updated dependencies [82927c8]
- Updated dependencies [a69f493]
- Updated dependencies [64c75bb]
- Updated dependencies [091e2a2]
- Updated dependencies [e35546e]
- Updated dependencies [7659e7e]
- Updated dependencies [525639b]
  - @tyto/core@0.27.0

## 0.1.4

### Patch Changes

- Updated dependencies [17ad960]
  - @tyto/core@0.26.0

## 0.1.3

### Patch Changes

- Updated dependencies [b587f0d]
  - @tyto/core@0.25.0

## 0.1.2

### Patch Changes

- Updated dependencies [8b24969]
  - @tyto/core@0.24.0

## 0.1.1

### Patch Changes

- Updated dependencies [80a03a8]
  - @tyto/core@0.23.0

## 0.1.0

### Minor Changes

- 1e69d54: TYTO-165 — the first production templates are being written in TypeScript to learn the
  ergonomics, and the SDK that route uses is finished while saying nothing about how to organise
  what sits on top of it. This is the convention, plus the one layer of it that is the same
  whatever is being drawn.

  **What was missing.** `@tyto/core/template` hands over six node builders and the values that
  feed them. Every coordinate above that is the author's, so two templates written a week apart
  would invent two arrangements and share neither. `docs/template-authoring.md` documents the
  route and stops at the SDK.

  **`@tyto/template-kit` is the arrangement layer**: `stack`, `row`, `inset` and `at`, resolving
  to the absolute coordinates the IR wants before it sees anything. No new IR field, no exporter
  change, nothing in `compile` — a stack returns the same `group` a hand-placed template produces.

  **A block states its own size, and that is the finding rather than a design taste.** Nothing
  downstream can work one out. A `group` in the IR is a transform and a list with no box at all,
  and a text node's `box` leaves both dimensions optional, because an absent one means "as large
  as the content needs" — a size only `layoutText` learns, and it runs after `build` has already
  returned. So the height a stack needs in order to place the next child does not exist anywhere
  a stack could read it. Putting it in the type is what stops a layout silently overlapping, and
  it puts TYTO-162's gap where an author meets it on the first template instead of the tenth.

  `sized()` therefore accepts a rect, an image or a vector and **not** a text or a group: neither
  can answer, and an overload that guessed would be the overlap this module exists to prevent.

  Placement adds to the coordinate a node already carries rather than replacing it, so a node
  nudged by hand keeps its nudge wherever it is put.

  **Measured: 13 tests, and all three promises were perturbed to prove the suite protects them.**
  Charging the gap after the last child instead of between neighbours reddened **3 of 13**;
  replacing a coordinate instead of adding to it reddened **1 of 13**; making the cross-axis
  alignment always return zero reddened **2 of 13**. The file was restored byte for byte after
  each and the suite is green.

  **`docs/template-conventions.md` is the written half**, linked from `docs/template-authoring.md`.
  It settles what that document left open:

  - **The manifest stays YAML and the module never imports it.** The registry exists to answer
    what templates exist and what each declares _without importing a line of template code_, so a
    manifest written in TypeScript would make opening a picker execute every template on the
    machine. The module exports its `build`; whoever loads it pairs the two. That also keeps a
    build step out of a template folder, which is what ADR 0020 decided a pack must not need.
  - **Three layers, and only one of them ships here.** Tokens and parts belong to a brand and live
    beside the templates that share them; a kit that shipped a palette would be deciding somebody
    else's brand.
  - **Reuse across templates is an import.** ADR 0022 refused a component library because a
    component's classes land in one flat namespace and sharing would force CSS scoping. There is
    no stylesheet on this route, so that objection does not apply — and the ADR's decision for
    markup is untouched.
  - **Geometry in, colour out**, with a mechanical test: if the source SVG has a `<style>` block,
    its markup does not travel. Exported files name their classes from `.cls-1` every time, so two
    in one artwork repaint each other (TYTO-168).

  **What this does not do.** A box still cannot grow with its text, and no helper here pretends
  otherwise. That needs a template to be able to measure, which TYTO-162 is. Until then every
  height a block states is a height somebody chose.

### Patch Changes

- Updated dependencies [353c83d]
  - @tyto/core@0.22.2
