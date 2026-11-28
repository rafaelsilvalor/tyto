# 0232 — A layout area is a description laid out in two passes

Status: accepted · 2026-11-28 · TYTO-912 · builds on ADR 0224, ADR 0225 and ADR 0230; frames
TYTO-913, TYTO-914 and TYTO-915

## Context

Every kit piece follows ADR 0224's contract: it takes an area (`{ width, height }`) and declared
parameters and returns a measured `Block` with its `overflow`. The arrangements that put pieces
together each cover a part of layout: `stackIn` stacks, `rowIn` lines up, `insetIn` pads,
`blockColumn` orders and shrinks, `fittedColumn` searches a size, `spaceByWeight` spreads room by
weight. All of them receive their children **already built**, so a child is measured before its
parent knows how much room it gets. Read in the code at `origin/main` acebbd62 (kit 0.27.1),
seven things are missing: measure-then-place across nested levels; a per-child size mode (fixed,
by content, or a share of the room left); the direction as a parameter; padding on the
arrangement itself; distribution along the flow; children outside the flow; and an arrangement
that disappears when it has nothing to show.

The maintainer asked on 2026-11-28 for "a function that defines the template's areas: it groups
elements, defines gaps, order and flow; areas inside areas; an area either fills the space or has
a fixed size; thinking ahead to the node system", before TYTO-897 and TYTO-896 are recomposed.

## Decision

1. **An area is a description first.** `area({ … })` returns plain data — `{ kind: 'area', name,
parameters, order, children }` — and draws nothing. `areaIn(room, description)` lays it out
   and returns `Block & { overflow }`, the contract of ADR 0224 decision 1. A child is a nested
   area, a leaf `(room) => Block | undefined` (any kit piece that takes an area, wrapped
   unchanged), a ready `Block`, nothing, or a slot `{ item, name?, width?, height?, min?, max?,
gapAbove?, float? }` around one of those; today's `StackItem` is such a slot. This is the
   shape of a node: parameters a panel reads, and inputs wired to other nodes.

2. **Two passes, each child built once.** In the area's flow (`column` or `row`):
   - children sized by a number or by their content are built first, a hugging one with an
     unbounded room along the flow and the cross room known;
   - the room left — the area's inner size less those children and the gaps — is split among the
     children that fill, by weight, each held by its `min` and `max`; a share a bound holds is
     frozen and the rest is split again among the others;
   - each fill child is then built with its share, and every child is placed by the gaps,
     `justify` along the flow and `align` across it. A nested area repeats this inside the room
     it was given.

   A hugging child that its `min` or `max` holds is built a second time at the size it was held
   to; a ready block keeps its size and sits at the start of its room. In `measureFrom:
'capitals'` the room left is measured with each fill child at 0 and read by its box, so it is
   exact when a filling child has no words, which is what fills.

3. **Size modes and their two rules.** A size is a number, `'hug'`, `'fill'`, `{ fill: weight }`
   or `'auto'`. Two rules settle what the modes mean where they would otherwise be undefined:
   - **A fill with no definite room to share is measured by its content.** An area's size along
     an axis is definite when it is fixed, or when it fills a bounded room. In an area that hugs,
     or in an unbounded room, `'fill'` acts as `'hug'`.
   - **`align: 'stretch'` makes an unset cross size fill.** A child whose size across the flow
     is `'auto'` (unset) fills the area's cross room when the area stretches; elsewhere `'auto'`
     is `'hug'`. A child with a stated cross size keeps it.

4. **The area's own size is in its schema.** `AREA_PARAMETERS` (ADR 0224 decision 2) declares
   `flow`, `gap`, `measureFrom`, `justify`, `align`, the four paddings, `widthMode` (`auto`,
   `hug`, `fill`, `fixed`), `width`, `widthWeight`, the same three for the height,
   `minWidth`/`maxWidth`/`minHeight`/`maxHeight` (a minimum of 0 is no floor), and `collapse`.
   The ergonomic options (`width: { fill: 2 }`, `padding: [t, r, b, l]`) become these values in
   `area`. A child's size in its parent is its slot's, or a child area's own parameters.

5. **Floating children, and the draw order.** A slot with `float: { anchor, x, y }` is out of the
   flow: built in the area's outer box once the area knows its size, held to one of nine points
   (four corners, four edge midpoints, the centre) and moved by the offset. It takes no room and
   no gap. **The draft is a group of the flow's children in order, then the floats in source
   order**; a box the area draws (TYTO-913) goes before both, under them.

6. **Collapse when empty.** A child that is `undefined`, `null`, `false`, a slot with no item, or a
   leaf that answers `undefined` is absent: no room and no gap. An area left with no child in its
   flow is absent to its parent (its floats go with it) while `collapse` is `'when-empty'`, the
   default; with `'never'` it keeps its padding and size. At the top, `areaIn` answers an empty
   block for an area that collapses.

7. **Order is `columnOrder`, once.** `order: context.order` (ADR 0225) puts the children the brief
   names in the brief's order and leaves the others in their source places, by the child's slot
   name or a child area's own name. It calls the block column's `columnOrder`, moved to its own
   module so both share one implementation.

8. **Overflow is reported, never fixed.** `overflow` is how far the flow and its padding run past
   the area's definite size, or past a bounded room when the area hugs — what `stackIn` and
   `rowIn` reported. The area shrinks nothing; fitting stays with `fittedColumn`.

9. **`stackIn`, `rowIn` and `insetIn` are shortcuts.** `stackIn` is a column that fills the room's
   width and never collapses, `rowIn` a row that fills its height, `insetIn` a hugging column
   with padding. The area keeps their arithmetic — each offset a sum added at a time, `y + (size
   - gap)`, the length `y + (last + gap) − gap`, padding added as `start + offset` — so their
drafts are equal to the older code's (`arrangement.test.ts`, with sizes whose sums round
     differently by grouping) and the published templates built on the new kit render the same
     bytes (TYTO-912's pull request names the trees compared).

10. **Core and plugin-api do not change.** Everything happens inside a template's `build`, from
    `Area`, `Block` and drafts the kit already has.

## What this record does not decide

- The area drawing its own box — fill, stroke, radius per corner, shadow (TYTO-913).
- A grid, a wrapping row, and a row aligned by its capitals' baseline (TYTO-914); `flow` is where
  they enter.
- Children repeated over a brief list, and the outline of each area with its name in guide mode
  (TYTO-915); `children` is a plain list a repeat can produce.
- What a template does with an overflow (warn, fit, let it grow), and whether `blockColumn` and
  `fittedColumn` become areas.
- The name an author or the editor shows for an area ("área", "grupo", by role).

## Consequences

- A template composes its layout as areas inside areas over the frame, and an optional field the
  brief left out leaves no hole and no gap.
- A child is built once in the common case; a held hugging child and a fill child that turns out
  absent (its share is split again among the others) cost one more build.
- The shortcuts stay in the kit with their names and schemas; ADR 0230 decision 3's wrappers are
  unaffected.

## Note of 2026-11-28 — the area's box (TYTO-913)

The box decision 5 left a place for is drawn. Its numbers are parameters in `AREA_PARAMETERS`
(four corner radii, `strokeWidth`, `strokeAlign`, `shadowX`, `shadowY`, `shadowBlur`,
`shadowSpread`); its paints — `box: { fill, stroke, shadow }` — are the template's and stay out of
the schema, which has no paint kind (ADR 0224 decision 2), as `paddedCard` keeps its paints apart.
It is one core `rect` at the area's final size, first in the area's group, with no id of its own,
so `frame()` derives one from its place. With no paint it is not drawn, and the draft is the one
TYTO-912 produced. Corners whose sum on a side exceeds that side are scaled by one factor, as
CSS's "overlapping curves" rule does, so the scene carries the radii every exporter draws.

How it relates to the older pieces:

- **`paddedCard`** is an area with padding and a box (fill and shadow, one radius). It stays as it
  is, byte for byte; moving it onto the area is a later card's choice.
- **`shape`** stays the leaf for a shape with no children — a circle, a capsule, a dot, a rounded
  rectangle on its own. The area's box has no circle or capsule mode: a box is the area's edges.
- **A band drawn by hand with a core `rect`** (the informativo's band body, TYTO-909) is an area
  with a box. Measured on 2026-11-28 in the system Chrome on the informativo's example brief, the
  four frames drawn with the band body as an area box differ from the `rect(` version by 0 of
  1,458,000 px each.

## Note of 2026-11-28 — grids, wrapping rows and the baseline (TYTO-914)

`flow` gains `'grid'`, and a row gains `wrap`; both lay children on lines across the area, line
under line `crossGap` apart (a new parameter; `area()` copies `gap` into it when only `gap` is
given), each line as tall as its tallest child. New `AREA_PARAMETERS`: `crossGap`, `wrap`
(`'nowrap'` or `'wrap'`; the option also takes `true`, since the schema has no boolean kind),
`columns` and `columnMin`; `align` gains `'baseline'` and a slot gains `span`. An area that uses
none of them lays out byte for byte as before: `area-frozen.test.ts` holds hashes of 101 areas'
drafts written on 21cb2f96, before this note.

- **A grid** has `columns` columns, or, when that is 0, as many `columnMin` wide as fit, widened
  to share the width; neither gives one column. It divides the area's definite width, else the
  room's; with neither bounded, columns are `columnMin` wide, or as wide as the widest child that
  takes one column. Children go row by row; one whose `span` no longer fits the row starts the
  next. **A span wider than the grid is cut to its columns**, and the columns and gaps cut are
  reported as `overflow`, as decision 8 reports everything else. A child's width is its cell's
  unless it states a number or `'hug'`. `justify` does not apply: the cells fill the width.
- **A wrapping row** breaks before a child that would run past its width — the area's definite
  width, else the room's — and a child that reaches the end exactly stays. `justify` places each
  line, against the area's width, or its widest line when it hugs. **A `fill` width acts as
  hug in a wrapping row**: no line has a room left to share until the lines are known, and a
  share per line would make a child's width depend on its neighbours' breaks. A column ignores
  `wrap`. A child wider than the line has a line of its own, and what it runs past is overflow;
  lines that run past the area's height (or the bounded room's) are overflow too.
- **Across a line**, `align` places each child within the line's height, and a child whose
  height is `'fill'` — or unset, in an area that stretches (decision 3) — is built again at the
  line's height, one more build. Children on lines are measured with an unbounded height and read
  by their boxes; `measureFrom: 'capitals'` stays a column's.
- **`align: 'baseline'`** on a row, a wrapped line or a grid row moves each child down until its
  first line's baseline sits on the deepest one, as CSS aligns by the first baseline. The
  kit's anchor (ADR 0230 decision 2) gave the first capitals and the last baseline, so it gains
  an optional `firstBaseline`: `capText` and `textIn` give it as the first line's capitals plus
  the cap height, and every arrangement that passes an anchor on passes its first child's.
  Absent, it is `baseline`; a block with no words sits on its foot, as CSS synthesises a baseline
  from the bottom edge. In a column, `'baseline'` is `'start'`.

## Note of 2026-11-28 — repeating over a list, and the outline in a guide (TYTO-915)

`repeat(items, (item, index) => child)` is written among an area's children and stands for one
child per item, in the items' order — a brief's list arrives in the brief's order. Each child it
makes is a child like any other: sized by its slot, gapped, placed by `order`, and absent when it
answers nothing (decision 6), so an empty list leaves an area that collapses. In an area with a
name, the child made from item `index` is named `<area>.<index>`, the name `order` reads, and a
child area with no name of its own takes it; one that has a name keeps it. In an area with no
name, the children keep the positional names every unnamed child has, so `order` cannot reach
them, and the ids `frame()` derives stay unique.

`areaIn(room, description, { guide: true })` draws each area's outline and its name, at every
level of nesting: one rect at the area's final size with a stroke inside its edge and no fill,
named `<name>-outline`, and a label `<name>-label` in the first face the area's own drafts use
(no face, the outline alone), both last in the area's group, after the flow and the floats. They
are added once the size is settled, so the outline never changes a measured size, an anchor or an
overflow; a collapsed area draws nothing. The colour, the stroke rule
`max(2, round(min(w, h) / 120))` and the label's 20 px are `GUIDE_OUTLINE`, a copy of the core
guide's (`outlineWidth` and `areaNodes` in `packages/core/src/brief/guide.ts`, `GAP_COLOR` in
`packages/core/src/scene/gap.ts`), because the kit imports values only from
`@tyto/core/template`. Without the option every draft is what it was: `area-frozen.test.ts`
holds.

**Nothing enters `AREA_PARAMETERS`.** A repeat is an input — the children — not a number or a
word a panel edits, and the outline has no setting: its look is the guide's, the same in every
template.

**No template can turn the outline on in a real guide compile yet.** `TemplateContext` carries
no sign that `compile` runs with `guide: true` (ADR 0220's note): the guide adds its areas after
the template answers. Carrying it needs a field in `TemplateContext`, in the isolated
`TemplateCall` schema (a strict object, so the RPC protocol moves, ADR 0149), and a rule in
`guideOf` that puts the kit's outlines in the `areas` layer — a layer names top-level nodes only,
and an outline nested in an area's group would otherwise go with that group into `texto`. That
is a change to `@tyto/core` and `@tyto/plugin-api`, left to its own card and record.
