# @tyto/export-html

## 0.10.0

### Minor Changes

- 6ffb85d: A face's ascent and descent are now the ones Chromium builds an inline box from: OS/2 typo where
  the face sets USE_TYPO_METRICS, hhea otherwise (TYTO-907, ADR 0235). A boxed run on such a face
  stands `over` above its capitals and `under` below its baseline instead of 12 px low, and a box's
  metrics carry the run's ink, so the band grows to an accent or a cedilla its padding leaves no
  room for. The raster suite measures both on a new open-licensed fixture face.

### Patch Changes

- Updated dependencies [6ffb85d]
  - @tyto/core@0.62.0
  - @tyto/plugin-api@0.33.1

## 0.9.1

### Patch Changes

- Updated dependencies [f2391aa]
  - @tyto/core@0.61.0
  - @tyto/plugin-api@0.33.0

## 0.9.0

### Minor Changes

- 5021080: A run's box is drawn (ADR 0231, TYTO-900): a band from the face's metrics in a span around the run, one per line the run breaks across, the same in Electron 44 and Chrome 158. A box without metrics covers the glyph box and reports `W_EXPORT_APPROXIMATED`. Output with no box is unchanged.

### Patch Changes

- Updated dependencies [5021080]
  - @tyto/core@0.60.0
  - @tyto/plugin-api@0.32.1

## 0.8.17

### Patch Changes

- Updated dependencies [5981718]
  - @tyto/core@0.59.0
  - @tyto/plugin-api@0.32.0

## 0.8.16

### Patch Changes

- Updated dependencies [8264b41]
  - @tyto/core@0.58.0
  - @tyto/plugin-api@0.31.0

## 0.8.15

### Patch Changes

- Updated dependencies [4387c26]
- Updated dependencies [3b06a14]
- Updated dependencies [3b06a14]
  - @tyto/core@0.57.0
  - @tyto/plugin-api@0.30.0

## 0.8.14

### Patch Changes

- Updated dependencies [65053a6]
- Updated dependencies [65053a6]
  - @tyto/core@0.56.0
  - @tyto/plugin-api@0.29.0

## 0.8.13

### Patch Changes

- Updated dependencies [8fe6719]
  - @tyto/core@0.55.1
  - @tyto/plugin-api@0.28.2

## 0.8.12

### Patch Changes

- Updated dependencies [2df7157]
  - @tyto/core@0.55.0
  - @tyto/plugin-api@0.28.1

## 0.8.11

### Patch Changes

- Updated dependencies [422cf7c]
  - @tyto/plugin-api@0.28.0

## 0.8.10

### Patch Changes

- cfd96ff: `tyto render --guide` writes the layered PSD guide of a template's external art (ADR 0221):
  `<artwork>-<format>.psd` for the piece and `<slot>-<format>.psd` for each inline picture,
  with the PSD exporter registered among the built-ins and each layer's PNG decoded for it. A
  template that declares no external art is the new fatal `E_GUIDE_NO_EXTERNAL_ART`, and
  `--types psd` without `--guide` is refused. `export-html` no longer draws a hidden text node,
  whose flex box undid its `display: none`.
- Updated dependencies [833e7ec]
- Updated dependencies [7e43e5c]
- Updated dependencies [6465865]
- Updated dependencies [cfd96ff]
- Updated dependencies [6f50dd3]
- Updated dependencies [0f19f1f]
  - @tyto/core@0.54.0
  - @tyto/plugin-api@0.27.0

## 0.8.9

### Patch Changes

- Updated dependencies [1ac3ef7]
- Updated dependencies [c3fc939]
- Updated dependencies [5f0d18c]
- Updated dependencies [912e97e]
  - @tyto/plugin-api@0.26.0
  - @tyto/core@0.53.0

## 0.8.8

### Patch Changes

- Updated dependencies [48cca9b]
  - @tyto/core@0.52.0
  - @tyto/plugin-api@0.25.0

## 0.8.7

### Patch Changes

- Updated dependencies [0057d72]
  - @tyto/core@0.51.2
  - @tyto/plugin-api@0.24.4

## 0.8.6

### Patch Changes

- Updated dependencies [99e90f3]
  - @tyto/core@0.51.1
  - @tyto/plugin-api@0.24.3

## 0.8.5

### Patch Changes

- Updated dependencies [a73ab4e]
- Updated dependencies [1134d6e]
  - @tyto/core@0.51.0
  - @tyto/plugin-api@0.24.2

## 0.8.4

### Patch Changes

- Updated dependencies [fb4d987]
  - @tyto/core@0.50.0
  - @tyto/plugin-api@0.24.1

## 0.8.3

### Patch Changes

- Updated dependencies [37ecddd]
  - @tyto/plugin-api@0.24.0

## 0.8.2

### Patch Changes

- Updated dependencies [560d12e]
- Updated dependencies [2d49c56]
- Updated dependencies [2683219]
  - @tyto/core@0.49.0
  - @tyto/plugin-api@0.23.0

## 0.8.1

### Patch Changes

- Updated dependencies [7ddffdd]
- Updated dependencies [5bb9f91]
- Updated dependencies [4c9efc2]
- Updated dependencies [5def566]
  - @tyto/core@0.48.0
  - @tyto/plugin-api@0.22.2

## 0.8.0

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

### Patch Changes

- Updated dependencies [d52b7b7]
- Updated dependencies [052247d]
  - @tyto/core@0.47.0
  - @tyto/plugin-api@0.22.1

## 0.7.22

### Patch Changes

- Updated dependencies [a232861]
- Updated dependencies [54bbebf]
- Updated dependencies [54bbebf]
- Updated dependencies [85f200f]
- Updated dependencies [917636f]
  - @tyto/core@0.46.0
  - @tyto/plugin-api@0.22.0

## 0.7.21

### Patch Changes

- Updated dependencies [46a013d]
- Updated dependencies [d700cf3]
- Updated dependencies [ef76145]
- Updated dependencies [0ff1b0d]
- Updated dependencies [1fae4a5]
- Updated dependencies [30bb335]
- Updated dependencies [399281d]
- Updated dependencies [4526606]
- Updated dependencies [89efc2d]
- Updated dependencies [ca2bc10]
  - @tyto/core@0.45.0
  - @tyto/plugin-api@0.21.0

## 0.7.20

### Patch Changes

- Updated dependencies [9aa8b41]
- Updated dependencies [68a241a]
- Updated dependencies [e7c1db1]
- Updated dependencies [fe22e84]
- Updated dependencies [0ed9eba]
- Updated dependencies [fb2a524]
  - @tyto/core@0.44.0
  - @tyto/plugin-api@0.20.0

## 0.7.19

### Patch Changes

- Updated dependencies [4cae56d]
- Updated dependencies [94c593c]
  - @tyto/plugin-api@0.19.0
  - @tyto/core@0.43.1

## 0.7.18

### Patch Changes

- Updated dependencies [846274c]
  - @tyto/plugin-api@0.18.0

## 0.7.17

### Patch Changes

- Updated dependencies [7345ac7]
  - @tyto/plugin-api@0.17.0
  - @tyto/core@0.43.0

## 0.7.16

### Patch Changes

- Updated dependencies [cd096ab]
- Updated dependencies [ed7a364]
- Updated dependencies [4a91cef]
- Updated dependencies [4db076c]
- Updated dependencies [092d29e]
- Updated dependencies [c0875cc]
- Updated dependencies [046a5b9]
- Updated dependencies [64a7b70]
  - @tyto/core@0.42.0
  - @tyto/plugin-api@0.16.0

## 0.7.15

### Patch Changes

- Updated dependencies [97c8598]
- Updated dependencies [6b193ff]
- Updated dependencies [fb529a1]
  - @tyto/plugin-api@0.15.0
  - @tyto/core@0.41.0

## 0.7.14

### Patch Changes

- Updated dependencies [6f4c86e]
- Updated dependencies [f658466]
- Updated dependencies [4a7c29d]
- Updated dependencies [8d081ec]
  - @tyto/core@0.40.0
  - @tyto/plugin-api@0.14.3

## 0.7.13

### Patch Changes

- Updated dependencies [d2ca2f1]
  - @tyto/core@0.39.0
  - @tyto/plugin-api@0.14.2

## 0.7.12

### Patch Changes

- Updated dependencies [b5d2c00]
  - @tyto/core@0.38.0
  - @tyto/plugin-api@0.14.1

## 0.7.11

### Patch Changes

- Updated dependencies [6d363a3]
- Updated dependencies [7c650a4]
- Updated dependencies [d1cd8ba]
  - @tyto/core@0.37.0
  - @tyto/plugin-api@0.14.0

## 0.7.10

### Patch Changes

- Updated dependencies [e94aa55]
  - @tyto/core@0.36.1
  - @tyto/plugin-api@0.13.1

## 0.7.9

### Patch Changes

- 147eafa: A shadow's blur and a layer blur are the Gaussian's standard deviation everywhere, as CSS
  `drop-shadow()` and `blur()` already read them (ADR 0156, 2026-10-31 note). `export-svg`
  and the spread filter in `export-html` no longer halve it, so the SVG and a spread shadow
  draw what the HTML and the PNG drew; no PNG of a shadow without a spread changes.
  `export-svg` gives a filter the frame plus three deviations of room instead of a fixed
  margin of the node, which cut a wide blur off a small node. The raster suite compares
  the HTML and SVG renders of a shadow, a spread and a blur.
- bd56ec5: Every filter `export-html` and `export-svg` write interpolates in sRGB, so a shape under a
  shadow keeps its exact fill colour. In linearRGB, the default, the spread filter and
  `export-svg`'s `feDropShadow` handed the shape back shifted (#081c3d drawn #0d1c3d)
  (ADR 0156, 2026-10-31 note). The raster suite checks the interior of a shadowed shape
  against its fill in the HTML and SVG renders.
- Updated dependencies [9021b50]
- Updated dependencies [93fb9c9]
- Updated dependencies [147eafa]
- Updated dependencies [9bcb68b]
- Updated dependencies [05c9f83]
  - @tyto/core@0.36.0
  - @tyto/plugin-api@0.13.0

## 0.7.8

### Patch Changes

- Updated dependencies [fc3bee5]
- Updated dependencies [6881557]
- Updated dependencies [4168183]
- Updated dependencies [4168183]
  - @tyto/core@0.35.0
  - @tyto/plugin-api@0.12.0

## 0.7.7

### Patch Changes

- 993b9f6: A shadow's `spread` is drawn instead of dropped with a warning (TYTO-483, ADR 0156). The document carries an inline SVG `<filter>` with the primitives `export-svg` draws a spread with, and the CSS filter list names it, so the HTML, the raster and the SVG export draw the same shadow on any node — a rect, a path, a group, or a translucent fill. A shadow with no spread keeps `drop-shadow()`, and its output is unchanged.
- 0d828d3: A centred or right-aligned line with letter-spacing is aligned by its ink (TYTO-491). CSS adds the spacing after the last glyph too, so such a line used to sit half its spacing left of centre, or its whole spacing short of the right edge — 2.5 px on a signature tracked at 4.9. The line block now gives that space back with a negative right margin. Left and justified text, and text with no letter-spacing, produce the same bytes as before.
- Updated dependencies [503f924]
- Updated dependencies [6d431f6]
- Updated dependencies [eca9871]
- Updated dependencies [b7c5136]
- Updated dependencies [b40dea8]
- Updated dependencies [0164874]
- Updated dependencies [cd14464]
  - @tyto/plugin-api@0.11.0
  - @tyto/core@0.34.0

## 0.7.6

### Patch Changes

- Updated dependencies [f612e26]
- Updated dependencies [096f80e]
  - @tyto/core@0.33.0
  - @tyto/plugin-api@0.10.0

## 0.7.5

### Patch Changes

- Updated dependencies [c590e01]
- Updated dependencies [e7588e9]
- Updated dependencies [4388575]
- Updated dependencies [e2b72a7]
  - @tyto/core@0.32.0
  - @tyto/plugin-api@0.9.0

## 0.7.4

### Patch Changes

- Updated dependencies [a5912e7]
  - @tyto/core@0.31.0
  - @tyto/plugin-api@0.8.0

## 0.7.3

### Patch Changes

- Updated dependencies [7115286]
- Updated dependencies [46a0b89]
  - @tyto/core@0.30.0
  - @tyto/plugin-api@0.7.0

## 0.7.2

### Patch Changes

- Updated dependencies [a558c12]
  - @tyto/plugin-api@0.6.0

## 0.7.1

### Patch Changes

- Updated dependencies [d4a6939]
- Updated dependencies [08b936d]
- Updated dependencies [7342c02]
- Updated dependencies [15997e9]
- Updated dependencies [15997e9]
- Updated dependencies [93fcb8b]
- Updated dependencies [ea97dc3]
- Updated dependencies [3921252]
- Updated dependencies [c005b91]
- Updated dependencies [cbbf6df]
- Updated dependencies [2495d0d]
- Updated dependencies [6abf89f]
- Updated dependencies [53e01c3]
- Updated dependencies [ae75027]
- Updated dependencies [fe85505]
- Updated dependencies [5a0c7c5]
- Updated dependencies [bf3fd0e]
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
- Updated dependencies [7704e9c]
- Updated dependencies [dded20c]
- Updated dependencies [320c0c7]
- Updated dependencies [e4ce1e8]
- Updated dependencies [fdcfda9]
- Updated dependencies [4186112]
- Updated dependencies [3da246d]
- Updated dependencies [885d0f5]
- Updated dependencies [3921252]
- Updated dependencies [ffd4770]
- Updated dependencies [431bf23]
  - @tyto/plugin-api@0.5.0
  - @tyto/core@0.29.0

## 0.7.0

### Minor Changes

- 7dad141: Inline SVG markup is refused unless it is flat geometry (TYTO-168, ADR 0068). Nothing used to
  sanitise a `Vector` of kind `svg`, though the schema said something did, so two icons exported
  from Illustrator — both declaring `.cls-1` — repainted each other in one artwork, and a file
  could carry anything else a browser runs.

  `@tyto/core` exports `checkSvgMarkup` and `SVG_MARKUP_WAY_OUT`, and `parseScene` refuses markup
  outside the subset as the new code `E_SCENE_SVG_MARKUP`, naming the node. The subset is shape
  elements (`svg`, `g`, `path`, `rect`, `circle`, `ellipse`, `line`, `polyline`, `polygon`, plus
  `title` and `desc`) painted by presentation attributes, with nothing that names anything: no
  `<style>`, `class`, `id`, `<defs>`, `url()` or inline `style`.

  `@tyto/template-lang` reports a literal `<vector src>` whose file is outside the subset as
  `E_TEMPLATE_MARKUP` on the `src` value, before any brief is written.

  `@tyto/export-html` and `@tyto/export-svg` run the same check before they inline, answer
  `E_EXPORT_UNSUPPORTED` for a scene that bypassed `parseScene`, and draw nothing for that node.

  **Breaking for authors:** a file with a stylesheet, classes, gradients, ids, text, images or
  filters used to render and is now an error. Re-export it from Illustrator with Styling set to
  Presentation Attributes, draw it as a `kind: 'path'` contour, or place it as a PNG.

### Patch Changes

- Updated dependencies [b20fe47]
- Updated dependencies [7dad141]
- Updated dependencies [4532332]
  - @tyto/core@0.28.0
  - @tyto/plugin-api@0.4.1

## 0.6.4

### Patch Changes

- Updated dependencies [0937670]
- Updated dependencies [37fd201]
- Updated dependencies [7950dc3]
- Updated dependencies [8300c78]
- Updated dependencies [bf7c79a]
- Updated dependencies [8ca8eed]
- Updated dependencies [a84b756]
- Updated dependencies [536046d]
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
- Updated dependencies [b1b0745]
- Updated dependencies [091e2a2]
- Updated dependencies [e35546e]
- Updated dependencies [7659e7e]
- Updated dependencies [525639b]
  - @tyto/core@0.27.0
  - @tyto/plugin-api@0.4.0

## 0.6.3

### Patch Changes

- Updated dependencies [17ad960]
  - @tyto/core@0.26.0
  - @tyto/plugin-api@0.3.9

## 0.6.2

### Patch Changes

- Updated dependencies [b587f0d]
  - @tyto/core@0.25.0
  - @tyto/plugin-api@0.3.8

## 0.6.1

### Patch Changes

- Updated dependencies [8b24969]
  - @tyto/core@0.24.0
  - @tyto/plugin-api@0.3.7

## 0.6.0

### Minor Changes

- 80a03a8: TYTO-116 — the three codes ADR 0025 held fatal because skipping them left a hole nothing in
  the artwork named are non-fatal, and what makes that safe is that the hole is now drawn
  (ADR 0035). `E_MISSING_REQUIRED_SLOT`, `E_EXPORT_ASSET_UNRESOLVED` and
  `E_EXPORT_UNSUPPORTED` still fail a build; they no longer cancel the picture.

  **One description of the mark, in `packages/core/src/scene/gap.ts`.** Magenta, in two forms
  because the two stages that meet a hole draw in different alphabets: `gapStampNode` is IR, an
  inside-aligned stroke the size of the frame that `compile` appends to every frame built from
  a brief with a required slot unset; `GAP_ASSET_URI` is the same description as a crossed-box
  SVG data URI, which both exporters hand back from the one function each already had for _the
  bytes of an asset_ — so an `<img src>`, a CSS `background-image` and an SVG `<image href>`
  get it with no call site branching.

  **It carries no glyph, and that is a constraint rather than a preference.** A `Text` needs a
  face declared in the scene and resolved at export, and `E_EXPORT_FONT_UNRESOLVED` is still
  fatal — a marker that can fail on a missing font disappears in exactly the runs it exists
  for. Which slot is missing is what the diagnostic names.

  **The stamp marks the frame and not the slot, which is weaker than the card asked for and is
  the decision.** Where a slot would have been drawn is knowledge only the template has, so a
  mark in the right place would have to be drawn by the template — and a guarantee a
  third-party template can forget is not a guarantee. The exporters, which know a node's box
  exactly, do put their mark in place.

  **Flipping the field would not have been enough on its own.** Both exporters weighed
  diagnostics with `fromDiagnostics`, which reads _severity_, so `fatal: false` on an export
  code changed nothing until they called `fromPartial` — the conversion ADR 0025 made for the
  earlier stages and skipped here, reasonably, since every export error was fatal then.

  **`E_EXPORT_UNSUPPORTED` needed its four producers audited, not just its field changed.** Two
  in `export-html` already left the node visible. Two did not: in `export-svg` a mask naming a
  node outside the frame left `mask="url(#…)"` pointing at nothing, and now gets a pass-through
  `<mask>`; `--text-as-paths` with no outline resolver dropped the words, and now draws them as
  `<text>` through the faces the document already embeds.

  **Measured.** `resolve` also carries the missing names as value (`missingRequiredSlots`),
  because a stage reads its predecessor's value and not its problems. Each new assertion has a
  control beside it — a whole brief carries no stamp, a resolved export carries no mark — since
  a marker that shows up on healthy artwork would be worse than one that never drew.

### Patch Changes

- Updated dependencies [80a03a8]
  - @tyto/core@0.23.0
  - @tyto/plugin-api@0.3.6

## 0.5.5

### Patch Changes

- Updated dependencies [353c83d]
  - @tyto/core@0.22.2
  - @tyto/plugin-api@0.3.5

## 0.5.4

### Patch Changes

- Updated dependencies [91b6bc5]
  - @tyto/core@0.22.1
  - @tyto/plugin-api@0.3.4

## 0.5.3

### Patch Changes

- Updated dependencies [5309eb2]
  - @tyto/core@0.22.0
  - @tyto/plugin-api@0.3.3

## 0.5.2

### Patch Changes

- Updated dependencies [ca8f122]
- Updated dependencies [2cea94a]
  - @tyto/core@0.21.1
  - @tyto/plugin-api@0.3.2

## 0.5.1

### Patch Changes

- Updated dependencies [eb57af0]
  - @tyto/core@0.21.0
  - @tyto/plugin-api@0.3.1

## 0.5.0

### Minor Changes

- 9b3ecd4: TYTO-35 validate `tyto-plugin.json` and list what is installed

  `@tyto/plugin-api` gains `pluginManifestSchema`, `parsePluginManifest` and
  `validatePluginManifest`: the manifest of `docs/plugin-api.md` as a schema, rejecting with
  a field path (`contributes.1`, `config.$schema`) and reporting every problem at once.

  `InProcessHost.activate(plugin, origin?)` is the door a plugin now comes through. It
  validates the manifest, refuses a `name` that disagrees with the plugin's id, refuses a
  contribution to a point the manifest did not declare, and records the plugin so
  `registry.plugins()` can list it.

  `Plugin` therefore carries a `manifest`, typed `unknown` because a manifest is a document
  to be validated rather than a shape to be trusted. Both exporters ship a real
  `tyto-plugin.json` at their package root and export it as `htmlExporterManifest` /
  `svgExporterManifest`. The unused `id` option is gone from both plugin factories: the
  manifest's `name` is the id, and a second name for one plugin is a second thing to keep in
  step.

  `@tyto/core` adds `E_PLUGIN_MANIFEST_SYNTAX` and `E_PLUGIN_MANIFEST_SHAPE`.

### Patch Changes

- Updated dependencies [9b3ecd4]
  - @tyto/plugin-api@0.3.0
  - @tyto/core@0.20.0

## 0.4.2

### Patch Changes

- Updated dependencies [9b44b9d]
  - @tyto/core@0.19.0
  - @tyto/plugin-api@0.2.7

## 0.4.1

### Patch Changes

- Updated dependencies [4519c36]
  - @tyto/core@0.18.0
  - @tyto/plugin-api@0.2.6

## 0.4.0

### Minor Changes

- f0d3d25: Resources are resolved after `compile`, not before (E6.4).

  `sceneResources(scene)` in `@tyto/core` says what a scene asks the outside world for: every
  `AssetRef` it draws and every `SceneFontFace` its runs ask for, deduplicated, found through
  the one `walk()` rather than through a second recursion. `JobPorts.loadResources` is handed
  that list between `compile` and the first `exportFrame` — the only window where the question
  has an answer and the answer is still useful — and may await. Jobs that use it emit a
  `resources` stage event.

  **The eager path is gone, not kept as a fallback.** `fileResources` no longer reads the
  asset folder and is no longer async: it hands out resolvers over an empty store and a `load`
  that fills it with exactly what the scene named. Keeping both alive would have meant two
  ways for an asset to reach a document and no way to tell which one did. A caller that used
  to `await fileResources(...)` now calls it plainly and passes `resources.load` to `runJob`
  as `loadResources`. The template's own `src=` files are unaffected — `templateWiring` reads
  that folder when it loads the template, which is already after the brief named it.

  **`SvgFontFace` now carries `font: FontRef` instead of `family: string`.** It and
  `HtmlFontFace` are both `SceneFontFace` from `core`, which is what lets one list serve both
  exporters; the two used to describe a face differently, so the same scene produced two lists
  that could not be compared. `FontRef` won because it says strictly more — a family alone
  cannot tell a bundled face from one in the brief's folder, and a loader that has to open a
  file needs the `path`. `face.family` becomes `face.font.family`. Both exporters also key
  their face registries with `core`'s `fontFaceKey`, so a document deduplicates exactly as the
  enumeration counts, and the SVG `@font-face` block is now sorted by that key rather than by
  insertion order.

### Patch Changes

- Updated dependencies [f0d3d25]
  - @tyto/core@0.17.0
  - @tyto/plugin-api@0.2.5

## 0.3.4

### Patch Changes

- Updated dependencies [a40f4d9]
  - @tyto/core@0.16.0
  - @tyto/plugin-api@0.2.4

## 0.3.3

### Patch Changes

- Updated dependencies [04c076c]
  - @tyto/core@0.15.0
  - @tyto/plugin-api@0.2.3

## 0.3.2

### Patch Changes

- Updated dependencies [15dfa8b]
  - @tyto/core@0.14.1
  - @tyto/plugin-api@0.2.2

## 0.3.1

### Patch Changes

- Updated dependencies [2f72340]
  - @tyto/core@0.14.0
  - @tyto/plugin-api@0.2.1

## 0.3.0

### Minor Changes

- 81026df: Line boxes now use the face the node embeds, not the browser's default.

  A text node carried `line-height` but declared no font, so its block strut came from the
  document default — Times New Roman at 16px — and decided the leading whenever it was
  taller than the runs. A node asking for `lineHeight: 1.45` over a single 15px run laid out
  at 23.75px per line instead of 21.75. The node now also carries `font-family`, `font-size`
  and `font-weight`, taken from its largest run, which is what `docs/ir-schema.md` means by
  "a multiplier of the run's font size".

  Every multi-line text whose runs are smaller than roughly 16px moves. That is the leading
  the IR asked for arriving, not a regression, but it does change rendered output: pre-1.0,
  a minor.

## 0.2.0

### Minor Changes

- 607f8e1: TYTO-34 — the plugin host, and the first two built-ins that go through it.

  `@tyto/plugin-api` gains the nine contribution types of `docs/plugin-api.md` and
  `createPluginHost`: an in-process registry with `register*`, `config`, `log`, `events` and a
  `Disposable` per contribution. Pure — it is maps and disposables, and every capability
  arrives from the composition root. `source`, `sink` and `rasterizer` are typed generically
  because their ports are declared in Node packages and this one may not name them (ADR 0010);
  the host stores the value and only reads its id.

  **`runJob` no longer imports an exporter.** It takes `ports.exporters`, asks
  `forKind(kind)`, and branches on the exporter's own `rasterized` flag instead of on
  `kind === 'svg'`. `JobPorts.resources` and the `JobResources` type are gone: what an
  exporter needs for a font or an image now binds when it is registered, which keeps the
  extension point out of the `HtmlFontFace` versus `SvgFontFace` argument that belongs to
  TYTO-62. A new ESLint rule, `boundary/pipeline-has-no-exporters`, keeps it that way — the
  one `eslint.config.js` said would land with E7.1.

  **`OutputRequest` is one shape rather than a union per kind.** It used to say in the type
  which options belong to which exporter, which is the knowledge an extension point takes away
  from the job. An exporter reads what it understands; the rasterizer port still refuses
  `quality` on a PNG where it can actually check.

  `@tyto/export-html` and `@tyto/export-svg` each export their own plugin —
  `htmlExporterPlugin(...)`, `svgExporterPlugin(...)` — so a built-in ships with the thing it
  plugs in and the CLI, the desktop app and every test reach it through one factory. `@tyto/io`
  gains `ExportResources`, the type `JobResources` used to be: it describes bytes read off a
  disk, which is this package's subject and no longer the job's.

  Nothing renders differently. The same briefs produce the same bytes; what changed is which
  module hands them over.

### Patch Changes

- Updated dependencies [607f8e1]
  - @tyto/plugin-api@0.2.0

## 0.1.3

### Patch Changes

- Updated dependencies [e994ca9]
  - @tyto/core@0.13.0

## 0.1.2

### Patch Changes

- Updated dependencies [3a782b3]
  - @tyto/core@0.12.0

## 0.1.1

### Patch Changes

- 88235a9: Draw an image paint in the node's own box (TYTO-28)

  Both exporters wrote an image paint's `<pattern>` in `objectBoundingBox` units, where the
  image's viewport is the unit **square**: `preserveAspectRatio` fitted the picture to a
  square, and the square was then stretched to the node's box. On anything that is not
  square the aspect ratio was destroyed — a `cover` image on a 1080×1920 frame came out with
  a circle rendered as an ellipse.

  Both now write the pattern in user space with the node's real box, which is what makes
  `cover` mean cover.

  Found by rendering the same scene through both exporters in Chrome and counting pixels:
  **972151 of 2073600 differed** on the story frame, and **0** do now. The two remaining
  differences between the exporters are the documented ones — text placement (ADR 0019) and
  stroke alignment (ADR 0018).

## 0.1.0

### Minor Changes

- 192d674: Export a `Scene` to one self-contained HTML document per frame (TYTO-27)

  `@tyto/export-html` is now a full `SceneVisitor`: transforms, opacity, blend modes, clip,
  masks, shadows and blurs, text as spans with `<br>` between the lines, images, vectors and
  frame backgrounds. Fonts and images arrive as bytes through `HtmlResources` and are
  embedded, so the document opens with no network and the same scene renders the same
  pixels every time. `exportHtml(scene, options)` does the whole scene, `exportFrameHtml`
  one frame.

  The output nests, so each element carries only `nodeMatrix(node)` and the browser composes
  the rest — which is what keeps a group's opacity, blend mode and mask meaning what the IR
  says they mean. Per-node styling lands in the document's stylesheet under an escaped
  `#id`, because a mask is a whole SVG document inside a `url()`.

  ADR 0018 records the four questions the IR left open that a visitor cannot avoid: `clip`
  on a group is ignored (a group has no box to clip to), a radial gradient's `radius` is a
  fraction of the node's box on both axes, a shadow's `spread` is reported where the format
  has no equivalent, and bytes reach an exporter through a resolver rather than a path.

  `@tyto/core` gains `invertMatrix`, `nodeMatrix` and `anchorBox` — an exporter that nests
  needs a node's own matrix, and one that draws a mask in another node's coordinates needs
  the inverse — plus `E_EXPORT_ASSET_UNRESOLVED`, `E_EXPORT_FONT_UNRESOLVED`,
  `E_EXPORT_UNSUPPORTED` and `W_EXPORT_APPROXIMATED`.

### Patch Changes

- Updated dependencies [192d674]
  - @tyto/core@0.11.0
