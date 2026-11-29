# Scene IR — schema

Defined with Zod in `packages/core/src/scene/`. Types are inferred from the schema; never hand-write a parallel interface.

```ts
Scene    { version: 1; artworks: Artwork[]; fonts: FontRef[]; assets: AssetRef[] }
Artwork  { id: string; label?: string; frames: Frame[] }          // one Artwork per carousel slide
Frame    { format: string; size: {w,h}; background?: Paint; children: Node[]; guide?: FrameGuide }  // no background ⇒ alpha; guide: ADR 0220

Node = Group | Rect | Text | Image | Vector       // tagged by `kind`
Base     { id; name?; kind; transform: Transform; opacity: 0..1; blend: BlendMode; visible: boolean;
           mask?: MaskRef; clip?: boolean; effects: Effect[] }
Group    extends Base { children: Node[] }
Rect     extends Base { size; radius: [tl,tr,br,bl]; fill?: Paint; stroke?: Stroke }
Text     extends Base { box: {w?, h?}; runs: TextRun[]; align; valign; lineHeight; letterSpacing; overflow: 'clip'|'shrink'|'grow' }
TextRun  = TextSpan{kind:'text', text, font: FontRef, size, weight, style, color: Paint, decoration?, box?: RunBox} | LineBreak{kind:'break', space?}
         | FormulaRun{kind:'formula', text, math: MathItem[], font, size, weight, style, color, layout?: FormulaLayout}
RunBox   { paint: solid Paint; padding: {x, over, under}; radius?; metrics?: {ascent, descent, capHeight, ink?} }   // ADR 0231, 0235
MathItem = {kind:'text', text} | {kind:'fraction', numerator: MathItem[], denominator: MathItem[]} | {kind:'scripts', superscript?, subscript?}
FormulaLayout { offset; lineWidth; width; ascent; descent; above; below;
                glyphs: {text, font, size, weight, style, x, y}[]; rules: {x, y, width, thickness}[] }   // ADR 0206
Image    extends Base { asset: AssetRef; size; fit: 'cover'|'contain'|'fill'; position }
Vector   extends Base { geometry: VectorGeometry; size; fill?; stroke? }

VectorGeometry = { kind: 'svg'; markup: string /* flat geometry only, ADR 0068 */ } | { kind: 'path'; d: string; fillRule }
Transform { x; y; rotation; scaleX; scaleY; anchor }
Color     { r: 0..255; g: 0..255; b: 0..255; a: 0..1 }
Paint     = Solid{color} | LinearGradient{angle, stops} | RadialGradient{center, radius, stops} | ImagePaint{asset, fit}
Stroke    { paint: Paint; width; align: 'inside'|'center'|'outside' }
Effect    = Shadow{x,y,blur,spread,color} | Blur{radius} | BackgroundBlur{radius}   // blur, radius: a standard deviation (ADR 0156)
MaskRef   { nodeId: string; mode: 'alpha'|'luminance' }     // a mask references another node
BlendMode = 'normal'|'multiply'|'screen'|'overlay'|'darken'|'lighten'|'color-dodge'|'color-burn'|'soft-light'|'hard-light'|'difference'|'exclusion'|'hue'|'saturation'|'color'|'luminosity'
FontRef   { family; source: 'bundled'|'file'|'system'; path? }   // 'system': ADR 0037
AssetRef  { id; source: 'file'|'url'|'inline'; path?; hash }
```

`parseScene(input: unknown): Result<Scene, Diagnostic[]>` is the only way in. It validates the shape, then the invariants below, and reports everything it found rather than the first thing.

## Choices this document originally left open

The prose above is the contract; these are the decisions taken while writing the schema, recorded here so the next reader does not have to infer them from the code.

- **The root type is `Scene`, not `Document`.** Every port signature in `docs/architecture.md` already said `Scene`, and one name is worth more than fidelity to an earlier draft.
- **`kind` tags every node and every union member** (paints, effects, vector geometry). It lets Zod report `expected one of group, rect, text, image, vector` instead of every branch's complaints at once, and it lets `SceneVisitor` dispatch without `instanceof`.
- **Colour is structured, not a CSS string.** Exporters must never parse: SVG needs the channels for `rgba()`, the rasterizer multiplies alpha by inherited opacity. Whoever writes `#ff0000` writes it in a brief or a template, and the template SDK converts it.
- **Unknown keys are an error.** Every object is a Zod `strictObject`. A misspelled property in a template must reach its author, not be stripped on the way to an exporter that would then render something nobody asked for.
- **Fields that almost always take the same value carry a default** — `transform`, `opacity`, `blend`, `visible`, `clip`, `effects`, `letterSpacing`, `Color.a`, `Stroke.align`, `Image.position`, `fillRule`. Input may omit them; a parsed `Scene` always has them, so no exporter writes `?? 'normal'`.
- **`Vector.geometry` is a tagged union** rather than the spec's `svg | path` shorthand, so an exporter cannot mistake one for the other.
- **`Vector.svg` markup is flat geometry or it is refused** (ADR 0068). Nobody sanitises it: `checkSvgMarkup` admits shape elements and the presentation attributes that paint them, and nothing that names or can be named — no `<style>`, no `id`, no `class`, no `url()`. `parseScene` refuses anything else as `E_SCENE_SVG_MARKUP`, and both exporters run the same check before they inline the file verbatim.
- **Gradients need at least two stops.** One stop is a solid paint written the long way.
- **`Text.lineHeight` multiplies the size of the node's _largest_ run.** The field is one
  number for a node whose runs may each declare a size, and the prose above never said
  which. A node with a single run — which is nearly every node — is unaffected: the leading
  is `lineHeight × that size`. A mixed-size node gets one leading for all of its lines,
  taken from the biggest type in it, because a strut shorter than the tallest run decides
  nothing (CSS gives a line box the height of its tallest inline box) and the node would
  end up spaced by whichever run happened to be there. TYTO-65 made this explicit in
  `export-html`, where the node previously declared no font at all and inherited the
  browser's default — Times New Roman at 16px — as its strut.
- **A line break is a run, not a `
` inside one** (ADR 0016). `TextRun` is a tagged union,
  so an exporter dispatches on `kind` instead of scanning a string for breaks — the same
  reason colour is structured. Leading, trailing and consecutive breaks are all legal: an
  empty line is a thing an author asks for. A `LineBreak` carries no styling, because it
  has no glyph; the runs around it decide what the line looks like.
- **A paragraph boundary is a break with `space`** (ADR 0205): px between the line it ends
  and the next, on top of the line advance, so the node is that much taller. Only a
  positive number is valid; a template that declares no paragraph spacing writes the plain
  break, so a scene without paragraphs and one whose paragraphs are spaced 0 are the same
  bytes. Layout keeps the space on the break it came on through a wrap and scales it with a
  shrink.
- **A formula is a run, laid out in core and placed in the Scene** (ADR 0206). `math` is
  the structure; `layout` is what `measureText` decided and what both exporters draw: each
  piece's baseline and each fraction rule in px against the formula's origin, the formula's
  box, where it starts on its line (`offset`) and how wide the line is (`lineWidth`), and how
  far the line grows past its strut (`above`, `below`), the same on every formula of a line.
  A glyph is one word: a piece's spaces are the room between its glyphs and never part of
  one, because a `<text>` that starts with a space loses it in an HTML document (TYTO-734).
  `text` is the linear reading, drawn only when the formula has no `layout`. Every face a
  piece names must be in `Scene.fonts`, and a node holding only a formula is not empty.
- **Adjacent runs that would draw the same thing are one run.** `runsOf` merges a run into
  its predecessor when `font`, `size`, `weight`, `style`, `color`, `decoration` and `box` all
  match, so a mark the template never declared costs nothing downstream: a sentence split
  by `{cor:roxo}…{/}` in a template with no `.cor-roxo` rule is one span, not three. This
  is about a split with no cause — `a **b** c` is three runs with two styles and stays
  three. A `LineBreak` is never a merge target, so consecutive breaks survive (ADR 0016),
  and the merged run's origin spans both sources so a `W_TEXT_OVERFLOW` still points at the
  whole stretch the author wrote.
- **A run's box is measured from its capitals, and its face metrics are in the Scene** (ADR
  0231). `over` reaches above the cap height, `under` below the baseline, `x` each side and
  in the line's width. A template writes no `metrics`: `compile` writes them from the run's
  face, because an exporter cannot read a font: the ascent and descent Chromium builds the
  inline box from (OS/2 typo where the face sets USE_TYPO_METRICS, hhea otherwise) and the
  run's ink, which grows the band to a mark the padding leaves no room for (ADR 0235).
  export-html paints one band per line the run breaks across; without metrics it covers the glyph box and warns, and export-svg draws the
  text without its box and warns (`W_EXPORT_APPROXIMATED`).

## Walking a scene

`SceneVisitor<T>` and `walk(scene, visitor)` in `packages/core/src/scene/visitor.ts` are the
only traversal of the IR. Every exporter implements the visitor; none of them writes the
recursion, the transform composition or the opacity product again, because two exporters
that disagree on any of those render the same scene two ways.

```ts
interface SceneVisitor<T> {
  group(node: GroupNode, context: VisitContext, children: readonly T[]): T;
  rect(node: RectNode, context: VisitContext): T;
  text(node: TextNode, context: VisitContext): T;
  image(node: ImageNode, context: VisitContext): T;
  vector(node: VectorNode, context: VisitContext): T;
}

VisitContext { scene; artwork; frame; format; ancestors: GroupNode[]; transform: Matrix; opacity; visible }
```

A visitor never recurses. `walk()` descends and hands `group()` what its children already
returned, which makes a visitor a fold over the tree rather than a callback that has to
remember where it is. `walk()` returns one `FrameVisit` per frame; `walkFrame()` does a
single frame, for an exporter that already picked one.

- **`context.transform` includes the node's own transform.** It maps the node's own
  coordinates onto the frame, which is what an exporter emits; a visitor that wants the
  parent's matrix reads it from `ancestors`. `Transform` is composed as a `Matrix`
  (`[a c e; b d f]`, SVG order) because two nested rotations around different anchors are
  not a third rotation around a third anchor.
- **`context.opacity` is the product from the frame down to and including the node**, and
  is independent of `visible` — an exporter that needs them combined combines them.
- **A hidden node is visited.** `context.visible` is false when the node or any ancestor
  is invisible, and the walk continues into it anyway: the badge mask in
  `valid-promo.json` is `visible: false` and exists only to be rendered into a `<mask>`.
  Skipping belongs to the visitor that knows why it is walking.
- **`Transform.anchor` is resolved against the node's own declared box.** A group has no
  box and a text may leave a dimension to its content, so both anchor at their origin.
  Resolving them properly means measuring laid-out text, which the IR does not record and
  E4.5 is where it arrives.

`invariants.ts` is a caller: each rule wants the same flat list of nodes, and "is this
node inside that one" is the ancestor chain read from the other side.

### Bounds

`bounds.ts` is the other caller and the first shipped visitor. `frameBounds(scene, artwork,
frame)` and `sceneBounds(scene)` give the axis-aligned box the visible nodes occupy, in
frame coordinates — a `viewBox`, a crop-to-content export, the question E4.5 asks about a
text. `boundsVisitor` and `unionBounds` are exported too, for a caller that wants bounds
per node id or wants hidden nodes counted after all.

- **These are layout bounds, not ink bounds.** A stroke aligned `outside` paints half a
  stroke width past the box and a shadow paints wherever its offset and blur put it;
  neither is counted. Both are computable from the node, so the visitor that needs them
  wraps this one instead of every caller paying for them.
- **`Bounds.exact` is false when some node did not fully declare its own box** — a text
  with an absent `box.w` or `box.h`, or one whose `overflow` is `grow`. The real box is
  then at least that large and never smaller, and the flag travels up through
  `unionBounds`. It is the honest form of the hole that stays open until E4.5 measures
  laid-out text; a caller that must not clip pads or waits.
- **A hidden node bounds to `undefined`**, and so does a frame that draws nothing.

## Exporter mapping

| IR                       | HTML/CSS                                          | SVG                                                                           |
| ------------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------- |
| Frame without background | `omitBackground` in raster                        | no background `<rect>`                                                        |
| Group.opacity/blend      | `opacity`, `mix-blend-mode`                       | `<g opacity>` + `style="mix-blend-mode"`                                      |
| mask                     | `mask-image` (mask node rendered as SVG data URI) | `<mask>`                                                                      |
| clip                     | `overflow: hidden`                                | `<clipPath>`                                                                  |
| Shadow/Blur              | `filter: drop-shadow()/blur()`, spread `url(#…)`  | `<filter>`                                                                    |
| Text                     | `div` + spans; bundled `@font-face`               | `<text>`+`<tspan>`; font embedded in `<style>` or converted to paths (option) |
| TextRun `break`          | `<br>`                                            | ends the `<tspan>`; the next one starts at `x` with `dy` of one line          |
| TextRun `break` `space`  | `<br>` + an empty `display: block` span that tall | the next line's baseline moves down by `space`                                |
| TextRun `formula`        | inline-block of the box + inline `<svg>` of it    | `<text>` per piece + `<rect>` per rule; the line's text skips it with `dx`    |
| Vector.svg               | inline `<svg>`, once `checkSvgMarkup` accepts it  | inline (namespaces normalized), once `checkSvgMarkup` accepts it              |

Where the table is silent and a visitor cannot be, ADR 0018 decides: `clip` on a group is
ignored (a group has no box to clip to), a radial gradient's `radius` is a fraction of the
node's box on both axes, a shadow's `spread` is drawn where the format has one and
reported where it does not, and bytes for fonts and assets arrive through a resolver the
caller supplies — an exporter is pure and opens no files, so a path it could not resolve
is `E_EXPORT_ASSET_UNRESOLVED` rather than a link the output would follow.

**And what it draws in that box is the gap mark** (ADR 0035). Reporting the asset was never
the problem; an `<img>` with no source is a hole that looks like a design choice, and it is
why `E_EXPORT_ASSET_UNRESOLVED` was fatal. `GAP_ASSET_URI` in `core` is one crossed-box SVG
document, handed back by the one function in each exporter that answers _the bytes of an
asset_ — so an `<img src>`, a CSS `background-image` and an SVG `<image href>` all get it
without a call site branching. `E_EXPORT_UNSUPPORTED` moved with it, once every producer of
that code was made to leave its node visible: in `export-svg` a mask naming a node outside
the frame gets a pass-through `<mask>` rather than a dangling reference, and
`--text-as-paths` with no outline resolver draws `<text>` rather than nothing.
`E_EXPORT_FONT_UNRESOLVED` stays fatal — the mark carries no glyph for that reason.

`packages/export-html` is the first of the two. It nests its output, so each element
carries `nodeMatrix(node)` and the browser composes the rest; per-node styling goes in the
document's stylesheet under an escaped `#id`, because a mask is a whole SVG document
inside a `url()` and an attribute would have to carry it through HTML escaping.

`packages/export-svg` is the second, and nests the same way — a node is a `<g>` with its
own matrix. Where the two differ is what each format can state exactly. SVG draws a
stroke's `align` precisely and HTML approximates it; both draw a shadow's `spread`, HTML
through an inline SVG filter with the same primitives (ADR 0156); HTML lays
text out and SVG cannot, so **an SVG does not wrap**: its lines are exactly the brief's
`LineBreak` runs until E4.5 measures text, and a baseline sits at an approximated ascent.
ADR 0019 has the reasoning and the rest of the list — `--text-as-paths` takes glyph
outlines from a port and a mask may only name a node drawn in the same frame.

**Since E5.5 the SVG states its own geometry where it used to state an intent** (ADR 0023).
An image carries a computed crop — `<g clip-path><image transform></g>` — instead of a
`preserveAspectRatio` the renderer resolves, so a focal point is exact rather than snapped
to one of nine alignments; an inline SVG file is a scaled `<g>` rather than a nested
viewport; and a text node draws one `<text>` per line rather than positioned `<tspan>`s
inside one. All three are the same picture in a browser and a very different one through
Figma's importer, which reads none of the three things they replaced. The crop needs the
picture's own width and height, which arrive through `SvgResources.assetSize`; without it
the export falls back to `preserveAspectRatio` and its snapping.

**Since E4.5 a `TextNode` arrives with its lines already decided.** `compile` measures the
text with the faces it was given (`CompileOptions.faces`) and writes the wrapping back as
`LineBreak` runs, so neither exporter breaks a line any more — an SVG draws the same lines
the HTML does, and ADR 0019's "an SVG does not wrap" is closed. `overflow: 'shrink'` is
resolved the same way: the runs come out at the size that fits and the node's `overflow`
becomes `'clip'`, because the shrink has happened rather than remaining an intent. A
compile given no faces changes nothing, and every limit below is what that looks like.

One more bounded disagreement, of the same family: **on a text node whose runs differ in
size, the two exporters space its lines differently.** `export-html` gives the node one
leading for every line, from its largest run, because that is what a block's strut is and
CSS has no way to vary it per line without splitting the node into separate elements.
`export-svg` positions every baseline itself, so it advances each line by that line's own
size (`packages/export-svg/src/text.ts`). Single-size nodes — nearly all of them — are
identical in both. This is not left as a defect to find later: it is the same limit ADR
0019 records for wrapping, and it closes the same way. Once E4.5 measures text and the
lines arrive already decided in the IR, neither exporter is choosing a leading any more.

## Invariants (tested in `core`)

Checked in `scene/invariants.ts`, after the shape holds. Each one names the id at fault, because a Zod path like `artworks.0.frames.1.children.4` is not something a template author can search for.

- `id` unique per Scene. Artwork ids and node ids share one id space — "unique per document" reads across the whole document.
- `mask.nodeId` points to an existing node that is not a descendant of the masked node. A node masked by its own child would have to be rendered to produce the mask that decides how it is rendered.
- Referenced fonts exist in `Scene.fonts`; assets in `Scene.assets`. An `ImagePaint` counts as an asset reference wherever it appears, including a frame background — which is blamed on `<artwork id>:<format>`, having no node id of its own.
- No Text without at least one `kind: 'text'` run. Empty `runs`, or runs that are all line breaks, draw the same amount: nothing.
- A frame's `guide` (ADR 0220) cuts it exactly: every node a layer names is a top-level child of the frame, and every top-level child is in exactly one layer.
