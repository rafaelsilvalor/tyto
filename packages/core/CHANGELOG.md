# @tyto/core

## 0.62.0

### Minor Changes

- 6ffb85d: A face's ascent and descent are now the ones Chromium builds an inline box from: OS/2 typo where
  the face sets USE_TYPO_METRICS, hhea otherwise (TYTO-907, ADR 0235). A boxed run on such a face
  stands `over` above its capitals and `under` below its baseline instead of 12 px low, and a box's
  metrics carry the run's ink, so the band grows to an accent or a cedilla its padding leaves no
  room for. The raster suite measures both on a new open-licensed fixture face.

## 0.61.0

### Minor Changes

- f2391aa: A brief may name its own colours (ADR 0233, TYTO-911). `colors: { vermelho: '#e30613' }` in the
  frontmatter is a reserved key: each entry is checked as a mark name and a hex colour
  (`W_BRIEF_COLOR_INVALID` otherwise) and reaches the template as `context.colors`.
  `highlightsFromValues` resolves a colour mark the template does not define against those colours,
  after the template's own names, and reports `W_TEMPLATE_MARK_UNKNOWN` for a name nobody defines;
  the host writes it at the mark's range. The plugin protocol is 33: the call carries `colors` and
  the report schema has the new code. A brief without `colors` compiles byte for byte as before.

## 0.60.0

### Minor Changes

- 5021080: A text run may carry a box (ADR 0231, TYTO-900): `TextSpan.box` holds a solid paint, padding measured from the capitals (`x`, `over`, `under`), an optional radius and the face's metrics. `compile` writes the metrics from the run's face, `Face` gains `capHeight`, line breaking counts the box's side padding, and `RunStyle`/`run()` take a box so a highlight can name one. A scene with no box is unchanged.

## 0.59.0

### Minor Changes

- 5981718: A brand kit may carry a background pattern (ADR 0228, TYTO-842): `BrandKit.pattern`, a tile of toned layers, each filled or stroked, with no colour and no opacity. `brandKitSchema` checks it under a toned mark's bounds, the plugin protocol is 32, and `drawPattern` in `@tyto/house-style` lays the tile over an area in the inks and the opacity the template picks, cut by a mask it names. A template that does not call it draws what it drew before.

## 0.58.0

### Minor Changes

- 8264b41: A slide's own block adds to the shared ones instead of replacing them; a `shared` slot may be `multiple`; `{nome: …}` names a shared block and an empty directive inside a slide places it there; `context.order` carries each block's value and the `anchored` place (ADR 0227, TYTO-838).

## 0.57.0

### Minor Changes

- 4387c26: TYTO-833: a brief's frontmatter sets the values its template declares (ADR 0226), by name, over a
  plugin file's configuration and the manifest's defaults: `destaque: '#e30613'`. A slot of the
  same name stays the slot; an image value is refused with `W_TEMPLATE_VALUE_INVALID` (a
  configuration sets it). An empty colour, which is what an unquoted `#…` reaches as, says to write
  the quotes.
- 3b06a14: TYTO-837: a template may report `W_TEMPLATE_LOW_CONTRAST` with two hex colours it draws text in
  and the WCAG 2 ratio between them, a warning that keeps the colours. `contrastRatio(a, b)` and
  `relativeLuminance(hex)` in `@tyto/core/template` measure it the same way for every template.

## 0.56.0

### Minor Changes

- 65053a6: TYTO-823: a slot declared `per: lamina` may also say `shared: true` (ADR 0225). Written before
  the first `::lamina` or in the frontmatter it is every slide's; written after a `::lamina` it is
  that slide's own and replaces the shared one there. A `::comum` line closes the slides: a shared
  slot after it is every slide's, drawn below each one's own blocks, and a new `::lamina` or a
  plain `per` slot after it is `E_BAD_SLOT_VALUE`. A misplaced `::comum`, or one carrying text or
  adjustments, is the new `E_BAD_COMUM`. `comum` is reserved as a slot name. A template's context
  carries `order`, its artwork's written blocks in drawing order as `{ name, place }`.

## 0.55.1

### Patch Changes

- 8fe6719: An external-art slot whose cited file is there and cannot be drawn says why, as a plain
  picture slot does: `E_ASSET_DECODER_MISSING` when no installed plugin decodes it, and
  `E_ASSET_DECODE_FAILED` with the plugin's message when its decode failed, at the brief's line.
  The outlined box still stands in for the art. A guide asks no decoder: `tyto guide` writes the
  guide for a cited `.psd` with no plugin installed, the guide itself included.

## 0.55.0

### Minor Changes

- 2df7157: A brief may cite a file a plugin decodes (TYTO-742, ADR 0223), once a host composes the new
  cache. `@tyto/core` gains `E_ASSET_DECODER_MISSING` and `E_ASSET_DECODE_FAILED`, the asset
  port's optional `layerOf(reference)` with the `AssetLayer` type, and an `externalArtVariant`
  that puts the format before a layer's `#` and reads `.guide.psd` as one extension, so the copy
  of `x.guide.psd` is `x.<format>.guide.psd`. `@tyto/io` gains `decodedAssets`, which locates a
  file without reading it, hashes it as a stream remembered by real path, size and modified
  time, and keeps the decoder's PNG in `TYTO_HOME/cache/decoded/<plugin>/`; a restricted folder
  is served the cache only. The file resolver gains `locate`, and a delivery copies a decoded
  layer as `<stem>-<layer>.png`. `tyto guide` no longer names a guide `x.guide.guide.psd` when the
  cited file is a guide itself.

## 0.54.0

### Minor Changes

- 833e7ec: `compile(..., { guide: true })` builds the guide for art painted outside Tyto (ADR 0220): every
  external slot left empty, an outlined area named by its slot for each node a text or picture
  slot produced, each frame's new optional `guide` cutting its top-level nodes into the `texto`,
  `areas`, `arte` and `decoracao` layers, and one empty canvas per `inline` slot. `parseScene`
  refuses a guide that does not cut its frame exactly. Without `guide` a Scene is what it was.
  `compileTemplate` takes the same `guide` option, and `arte-teste` pins its guide Scene.
- 7e43e5c: An external art slot may have a file per format beside the one the brief cites (ADR 0222):
  for `grafico.png`, `grafico.story.png` is what the story draws, and a format with no such file
  draws the cited one. Only external slots are looked for, one more read of the asset port per
  rendered format. `W_EXTERNAL_ART_MISSING` names the formats still drawn as a box, and is silent
  when every format has its file. `externalArtVariant` gives a copy's reference.
- 6465865: An image slot may declare `external` art, painted in another program at a size per format
  (ADR 0220). Until its file exists the brief still renders: `W_EXTERNAL_ART_MISSING`, and an
  outlined box where the art goes. `full` art that does not keep a format's proportion is
  `E_EXTERNAL_ART_ASPECT`. The pack ships `arte-teste`, a test template with one of each kind.
- cfd96ff: `tyto render --guide` writes the layered PSD guide of a template's external art (ADR 0221):
  `<artwork>-<format>.psd` for the piece and `<slot>-<format>.psd` for each inline picture,
  with the PSD exporter registered among the built-ins and each layer's PNG decoded for it. A
  template that declares no external art is the new fatal `E_GUIDE_NO_EXTERNAL_ART`, and
  `--types psd` without `--guide` is refused. `export-html` no longer draws a hidden text node,
  whose flex box undid its `display: none`.
- 6f50dd3: An exporter may answer a file's bytes (ADR 0221): `exportFrame` returns
  `Result<string | Uint8Array>`, and an isolated exporter's byte answer crosses the boundary,
  so `RPC_PROTOCOL_VERSION` is 29. A guide layer may carry its `raster`, and the pipeline's
  new `rasterizeGuideLayers` stage draws every layer but `arte` through the HTML exporter and
  the rasterizer before the render, when `JobRequest.guide` asks `compile` for a guide; the
  bytes reach the exporters' store through the new `JobPorts.storeAssets`. A render without a
  guide is unchanged.
- 0f19f1f: `tyto guide <brief>` writes the PSD guide of each external-art file the brief cites beside
  that file, named after it (ADR 0222): `grafico.guide.psd` for one format,
  `grafico.<format>.guide.psd` per format for several. Missing guides by default, `--all`,
  `--only`, `--list` (writes nothing), `--force` and `--open`. A guide newer than the brief is
  the new fatal `E_GUIDE_NEWER_THAN_BRIEF` without `--force`. `guideCandidates`, `guidePaths`,
  `guideOverwrite` and `writeGuides` are exported for the window.

## 0.53.0

### Minor Changes

- c3fc939: `apply together`, a recipe header line, applies every plan of a run in order with one
  confirmation (TYTO-758, ADR 0219): `RecipeRunner.applyTogether` applies each cell's plan as
  its own Apply would and stops at the first cell that is refused or fails an operation,
  leaving the plans below for the next run (`E_RECIPE_APPLY_TOGETHER`). Under it, a plugin's
  step plans against the renames a `rename-exports` above it planned: `host.workspace` reads,
  stats and lists the new names while that plan call runs, and nothing else is read ahead.
  `tyto recipe run --apply` applies such a recipe this way; the window's single Apply follows.
- 5f0d18c: `to-delivery copy-text=<column>` keeps each delivery's copy in `editaveis/copy.md`
  (TYTO-756, ADR 0217): a `Source:` line with the record's `copy`, then the cell's text as it
  is, Markdown or plain. The record remembers the digest of the copy it wrote in
  `written.files`, so a copy a person edited since is kept, never overwritten, and the plan's
  note names it on every run; a missing copy is written again, and Apply fails a row whose
  copy changed since the plan. The step form gains the field, with its help in Portuguese.
- 912e97e: `rename-exports stem=<column> [digits=2] [path=<column>]` renames the images exported into
  each delivery to the names it ships under, `<stem>-01.png` and on (TYTO-758, ADR 0218). The
  numbers follow the record: the images each format owes, in the record's order of formats,
  then any other image by name. Running it plans one line per file whose name changes; Apply
  renames each delivery whole or not at all, failing it when a file changed since the plan or
  a new name was taken, and never renames a file over another one. `core` gains
  `deliveryExportNames`, the workspace ports a confined `rename`, and the step form its fields,
  with their help in Portuguese.

## 0.52.0

### Minor Changes

- 48cca9b: A delivery's exports are checked against its record (TYTO-757, ADR 0215). `deliveries` gives
  every row `check` (`ready`, `incomplete` or `in-progress`), `check_problems`, each problem
  named, and `found_formats`, the shapes of the PNG and JPEG images at the root of the
  delivery's `exports` folder, read from their headers. The project file's `delivery.sizes`
  gives each format name its pixel size; a name it leaves out falls back to the format
  catalogue, which `tyto recipe run` and `tyto mcp` lend. `core` owns the one shape snapping,
  `aspectOf` and `aspectsText`, which `@tyto/plugin-api` re-exports for plugins. A declared
  field can no longer be named `check`, `check_problems` or `found_formats`.

## 0.51.2

### Patch Changes

- 0057d72: `deliveries` and `with-deliveries` take `fields=<name>,…` (TYTO-784, ADR 0213): the declared
  fields a recipe lists always have their columns, empty when no record holds them, merged in
  alphabetical order with the ones the records hold, so a step that reads one runs on the first
  run. A fixed or invalid name is refused at `fields=` under the verb's own code, and
  `with-deliveries` refuses a table that already has a `record_` column a listed name would add.
  The two codes' summaries say so, and the desktop's recipe form shows the new field in
  Portuguese.

## 0.51.1

### Patch Changes

- 99e90f3: A recipe brings each row's delivery record beside its own columns with
  `with-deliveries by=<column>` (TYTO-779, ADR 0213): the folder the column
  names, matched whatever its case, gives its record's fields as `record_`
  columns, `record_link` a link; `record_folder` is empty where the row has no
  folder, and so is every other brought cell. It reads the folders once per run
  and writes nothing; it refuses with `E_RECIPE_WITH_DELIVERIES`, and the two
  delivery warnings name the verb that reported them.
  The desktop's recipe form shows the new verb in Portuguese.

## 0.51.0

### Minor Changes

- a73ab4e: A delivery record keeps the fields a recipe declares (ADR 0213): any name in
  `to-delivery fields=` outside the fixed set is a text field, stored in the
  record's `fields` map with its base in `written.fields`, merged like a fixed
  field and taken by `keep=` and `inbound=`. A name `deliveries` already gives
  as a column is refused at the argument, and one two edits from a fixed field
  warns. `deliveries` adds declared fields as columns, alphabetical, after the
  fixed ones. `to-delivery create=no` updates only folders that exist and names
  the rows it skipped. The desktop's recipe form shows `create=` in Portuguese.
- 1134d6e: The one-image table shares its width by reading every cell of a column: from the minimums, the
  leftover goes where it makes the table shortest, so one long cell in a row held tall by another
  column no longer takes the room. A `::tabela` line with no `|` that starts with `*` is a note,
  set small under the table; a `\` inside a row is a line break in that cell. A long
  parenthesised phrase may break, its last word never alone, and a dash stays with the word
  before it. A title the author broke into lines keeps exactly those
  lines, set smaller until each fits whole. In briefs, a lone `*` nothing on its line closes is a literal asterisk (ADR 0214),
  and a `Break` the author typed carries `typed: true`.

## 0.50.0

### Minor Changes

- fb4d987: `to-delivery` gains `keep=<field>,…`: for the named fields an empty incoming cell leaves the
  record's value and its base as they are, the step's note warns on every run, and a plan line
  written for another field says `kept: copy (source empty)`. `mergeDeliveryRecord` takes the kept
  fields and names them in `held`. The desktop's recipe form shows the option's help in Portuguese.

## 0.49.0

### Minor Changes

- 560d12e: `deliveries` reads every delivery record under the project's `delivery.parent` back as one row
  per delivery, keyed by the record's key, with `formats` as the text `to-delivery` reads, so a
  recipe that writes the rows back plans nothing (ADR 0211). A record that does not read is a
  `W_RECIPE_DELIVERY_RECORD` warning naming its folder. `to-delivery` takes
  `inbound=<field>:<winner>,…`, the fields an outside value may change, each with a required
  winner, `record` or `row`; `state` may be mapped only when it is declared inbound. In
  `@tyto/core`, `mergeDeliveryRecord` takes the winners and names each both-changed field it
  settles; `@tyto/io`'s `workspaceDeliveryPorts` gains `list`; `@tyto/plugin-api` re-exports
  `DeliveryListing`; the window gains the step forms' Portuguese.
- 2d49c56: A delivery may exist without a brief (ADR 0210): core gains the delivery record kept at
  `editaveis/delivery.json`, its schema (`deliveryRecordSchema`), `parseDeliveryFormats` for
  `feed:3,story:1`, and `mergeDeliveryRecord`, the field-by-field merge against what a recipe last
  wrote, so a person's edit is kept and unchanged values plan nothing. The code
  `E_RECIPE_DELIVERY` is added for the `to-delivery` sink that follows.

## 0.48.0

### Minor Changes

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

- 5bb9f91: A slot nests inside another by its `per`, to any depth (TYTO-709, ADR 0207). `per` may now
  name another `per` slot (`paragrafo: { per: bloco }`, `bloco: { per: lamina }`), and a
  directive belongs to the nearest open occurrence of its parent above it. A template reads a
  slide's own slots flat in `context.slots`, as before, and deeper values in an optional `slots`
  on their parent: `context.slots.bloco.slots?.paragrafo`. No protocol bump.

  **Breaking for one rare case:** an indented `::` line is now a directive, exactly as at
  column 0 (ADR 0202 decision 3). A brief that used an indented `::` as text — 0 of 405 `.brief`
  files measured on the maintainer's machine — now reads it as a directive, usually
  `E_UNKNOWN_SLOT`; write `\::` to keep it text. An indented `//` is still a comment.

  `@tyto/core`: `slotDepth` is exported; the manifest refuses a `per` cycle, a `per` chain that
  does not end at the repeatable slot, and `multiple` below the slide. A new brief's skeleton
  writes a required nested slot under its required parent, one level deeper.

  `@tyto/brief-lang`: `formatBrief` takes an optional `depthOf` and indents each directive by
  its depth in the template's tree.

  `@tyto/editor`: Format Brief reads the depth from the analysis's manifest; `briefBlocks` gives
  each block its `depth` and `parent`; the breadcrumb names the chain
  (`::lamina 2 › ::bloco › ::paragrafo`) and Go to Block indents a nested label.

  `@tyto/plugin-api`: a test pins that nested slots cross to an isolated template (test only).

- 4c9efc2: A brief writes a formula between two `$`: `$F = \frac{1}{40·10^{-3}} = 25\ Hz$` draws a
  stacked fraction, `^` a superscript and `_` a subscript (TYTO-734, ADR 0206). Money stays
  text: a `$` opens a formula only before a character that is not a space and closes one only
  before a character that is not a digit, so `R$ 50` and `R$50 a R$60` hold none. An unknown
  command, a bad group or an empty formula is `E_FORMULA_COMMAND`, `E_FORMULA_GROUP` or
  `E_FORMULA_EMPTY` on the characters at fault, and the formula is drawn as written.

  `@tyto/core`: the AST's `Inline` gains `Formula { kind: 'formula', source, math, children,
range }`. `children` holds the formula's linear reading as plain text, so a traversal that
  reads rich text through `children` keeps working; a `switch` over `inline.kind` that is
  exhaustive stops compiling until it handles `formula`. `runsOf` turns a `Formula` into a
  `FormulaRun` in the style around it. `layoutFormula` now places a text piece word by word
  and draws no space, so an HTML document no longer drops the space after a fraction.
  A fraction now has 0.12 em of room on each side, outside its rule
  (`FRACTION_SIDE`), so it is 0.24 em wider than before.

  `@tyto/raster`: the visual suite renders the reference formula from a brief (test only).
  `@tyto/plugin-api`: a test handles the new inline (test only).

- 5def566: Several values of a nested slot in one parent (TYTO-746, ADR 0207 note of 2026-11-16).
  `multiple: true` may now be declared on any `per` slot, at any depth: with
  `bloco: { per: lamina, multiple: true }`, every `::bloco` in the same slide is a value of its
  own, with its own body and nested slots, in brief order. A template still reads
  `context.slots.bloco` as the first one, and iterates every one through its new optional
  `occurrences` (`slot.occurrences ?? [slot]`). A manifest that declares no `multiple` resolves
  to exactly what it did. An image slot `per` the repeatable slot keeps ADR 0160's pictures among
  a slide's lines.

  `@tyto/core`: on a `multiple` slot `max` counts occurrences per parent, and one past it is
  `E_BAD_SLOT_VALUE` at its own line; `min` on a `multiple` slot, and `multiple` without `per`,
  are manifest errors. `listsOccurrences` is exported.

  `@tyto/brief-lang`, `@tyto/editor`, `@tyto/plugin-api`: tests only — a fixture with two blocks
  per slide and two paragraphs per block, the block list, breadcrumb, Go to Block and fold over
  siblings, and `occurrences` crossing to an isolated template.

## 0.47.0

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

## 0.46.0

### Minor Changes

- a232861: The command panel has aliases and variables (TYTO-536). `alias entrega='render --delivery'`
  saves an alias in the `commandAliases` setting, and `unalias` removes one; a workspace's own
  aliases, in the new `aliases` key of `.tyto/project.json`, win name by name.
  An alias expands once and its line is taken literally. `set name=value` sets a variable for the
  session, read as `$name` inside a word, never in single quotes and never from the environment.
  A restricted folder's aliases are withheld (`W_PROJECT_ALIASES_WITHHELD`), and a refused line
  that came from an alias names it, and where it is defined, in its sentence and its box.
- 54bbebf: TYTO-679: a template's context carries `artworks`, every artwork of the brief in order with its
  adjustments (ADR 0203), so a slide can tell where it stands: a bare `{continua}` after an answer
  can stay an answer. Adjustments only, aligned with `artwork.index`, and optional on the type.
- 85f200f: TYTO-714: `decide` with `clear=push` holds the clears of a run that look like a lost read. When
  the `local=` column is missing or empty on every row while `last` holds values, no clear is
  pushed and one `W_RECIPE_DECIDE_CLEAR_COLUMN` names the column; when a run would push more
  clears than the new `clear-limit=<n>|none` (5 when not given), none is pushed and one
  `W_RECIPE_DECIDE_CLEAR_LIMIT` gives the count. A held clear is a `hold` row whose decided value
  is the last one, so the state does not advance. The desktop's recipe form gains the
  `clear-limit` field's Portuguese help, and the user manual a section on syncing a field both
  ways.

### Patch Changes

- 917636f: TYTO-727: a recipe's header takes `const name = value`, a value used as `{name}` that nothing
  outside the recipe overrides, and the generic verb `set name = <aggregate>` keeps one value
  computed from the table (`count`, `min`, `max`, `first`, `last` or `sum` of a column) for the
  steps below it. `param`, `const` and `set` share one set of names, and a `set` name is known only
  below its step (ADR 0199). The notebook's runner hands a slice the values its reused `set` cells
  computed, and reruns every cell when a const changes. `E_RECIPE_PARAM`'s summary names the three.

## 0.45.0

### Minor Changes

- 46a013d: The command line signs in through the browser (TYTO-683, ADR 0194). `tyto signin <plugin> [id]`
  runs the sign-in the desktop runs and keeps the refresh token in the system keychain through
  `@napi-rs/keyring` (at most 2,560 bytes a value, no plaintext fallback); `--client` asks for
  the OAuth client a manifest leaves out, never reading it from the command line. `tyto signout`
  forgets it. Every command that loads plugins answers `host.signin.accessToken` from it, and
  `E_SIGNIN_REQUIRED` now says how to sign in on the host that answers it, through the new
  optional `HostCapabilities.describeSignin`. The window's command panel refuses both commands.
- ef76145: A plugin's panel no longer reads a credential in plaintext (TYTO-641, ADR 0173). The desktop
  answers a panel's `credentials` request with the new diagnostic code `E_PANEL_CREDENTIAL_READ`,
  whose message names `call`, before any permission check or keychain read; a panel reaches a
  secret's effect by asking its own plugin through `call`. A panel still stores and forgets its
  plugin's declared keys with `storeCredential` and `deleteCredential`.
- 1fae4a5: TYTO-640: `fileSafeName` keeps the base letter of an accented Latin letter (`Matemática` →
  `Matematica`, `Straße` → `Strasse`), drops a trailing dot or space, and gives a Windows device
  name (`CON`, `nul.brief`, `COM1`…) a `_` on its stem. Both callers change with it: a `to-brief`
  row named `Matemática` writes `Matematica.brief`, and a format named `miniatura-vídeo` is
  delivered as `miniatura-video-01.png` (ADR 0053, note of 2026-11-12). Names that were already
  ASCII-safe are unchanged.
- 30bb335: TYTO-675 (ADR 0139 note of 2026-11-12): a recipe template writes an ISO-8601 instant as
  wall-clock time in the run's zone with the filter `local:<format>`, as in
  `compose day="{due|local:yyyy-MM-dd}"` or `{due|local:dd/MM/yyyy HH:mm}`, so a delivery at
  22:00 in São Paulo stays on its day. The format takes the tokens `age format=` reads (dd, MM,
  yyyy, HH, mm); a letter outside a token is refused with `E_RECIPE_TEMPLATE`. `RunClock` gains
  an optional IANA `timeZone`: with it the wall clock is read through `Intl.DateTimeFormat`, with
  its daylight-saving rules; without it through `offsetMinutes`. The desktop's clock names the
  zone of the `recipeTimeZone` setting. A cell that is not an instant with `Z` or an offset is
  written empty and counted by the new warning `W_RECIPE_LOCAL_UNREAD` in `@tyto/core`.
- 399281d: A recipe can report to a person with `warn when="<where>" message="<template>"`: one `W_RECIPE_WARN` warning per row the expression keeps, in table order, naming the row's key, its message filled from the row with `compose`'s `{column|filter}` templates or read from a data file. The table passes on unchanged, so the warning outlives a later `where` that drops the row. One step lists at most 100 rows and adds one warning counting the rest. `@tyto/core` gains the `W_RECIPE_WARN` code; the `warn` form joins `GENERIC_VERB_FORMS`.

### Patch Changes

- d700cf3: A panel's call now reaches its own plugin by plugin and panel id together, and answers the same
  in process as isolated (TYTO-644, ADR 0173). **Breaking for a host calling these directly:**
  `panelCallerOf(registry)` now returns `(plugin, panelId, request)` instead of
  `(panelId, request)`, and reads the registry's new `ownedPanels()`, so two plugins that each
  contribute a `settings` panel can no longer reach each other's; `callPanel(panel, request,
plugin)` takes the contributing plugin's name as a third argument. An in-process `call` whose
  answer the isolation protocol refuses — `{ ok: true, value }` without `diagnostics`, a value
  over 1 MiB or not JSON, anything that is not a result — is refused as `E_PLUGIN_PROTOCOL`
  naming the plugin, exactly as the same plugin running isolated, rather than passed (missing
  `diagnostics`) or refused as `E_PANEL_CALL`. The isolation protocol does not change.
  `@tyto/core` updates the `E_PANEL_CALL` and `E_PLUGIN_PROTOCOL` summaries to match; the
  desktop passes the panel's plugin to `callPanel`.
- ca2bc10: A plugin file source may be an `archive`: a `.zip` over https or on the machine, with `{ref}`
  in its location, fetched without Git and pinned in the lock by the sha256 of its bytes
  (ADR 0197). `PluginFilesCopy` names `location` and `pin` in place of `git` and `commit`.

## 0.44.0

### Minor Changes

- 9aa8b41: TYTO-402, ADR 0176: the pure functions the window authors recipes with. `recipeSkeleton` writes
  a new recipe that runs as made; `GENERIC_VERB_FORMS` gives every generic verb's fields and
  `formOfArguments` a contributed verb's; `formatStep` writes a form's values as one recipe line
  that parses and reads back through `valuesOfStep`; `referencesOf` lists the data files and
  included recipes a recipe names. `@tyto/core` gains `E_RECIPE_FORM`.
- 68a241a: TYTO-671, ADR 0193: `call`'s adapter and the workspace's allow-list. `.tyto/project.json` learns
  `recipes.call.hosts`, read from trusted sheets only, a later sheet's list replacing an earlier
  one whole, as `ResolvedProject.callHosts`. `@tyto/io` adds `recipeCallPorts`: the platform's
  `fetch` with no redirect followed, an abort at the deadline, the host re-checked with `URL`
  against the list, the credential read and set as the header on the host's side, the response's
  body never read, and every failure said with the credential replaced by `[credential]`. The
  recipe runner takes a `calls` option and binds it to each run's folder. `tyto mcp`'s
  `run_recipe` plans `call` against the list and `TYTO_RECIPE_CREDENTIAL_<NAME>` and sends nothing.
- fe22e84: TYTO-671, ADR 0193: `call url=<https address> token=<credential> body=<json>`, a generic action
  that plans one POST per row to a host the workspace allows and sends nothing until Apply. The
  body is JSON whose strings are `{column}` templates; the verb names the credential and never
  holds it. `CallPorts` is the port a host lends through `createVerbRegistry({ calls })`, and
  `recipeRegistriesOf` forwards its own `calls` option. `@tyto/core` gains `E_RECIPE_CALL`.
- 0ed9eba: TYTO-402, ADR 0176 decision 5: `lintVocabulary` checks a `*.vocab.json` where it is written, its
  rules, rewrites and lookups by their verbs' schemas and its filters, patterns, templates and
  replacements at the file's characters, mapped through the JSON string escapes;
  `vocabularySkeleton` writes one that lints clean. `@tyto/recipe` depends on `jsonc-parser`, the
  reader `@tyto/io` uses for data files. `@tyto/core` gains `E_VOCABULARY_SYNTAX` and
  `E_VOCABULARY_SHAPE`.

## 0.43.1

### Patch Changes

- 4cae56d: A plugin can have the host send a credential in a header, `host.fetch(url, { credentialHeaders })`,
  without ever holding it, only to a host a `net:` permission of its own names (`E_CREDENTIAL_HOST`
  otherwise). `host.storage` keeps small durable JSON records under the plugin's data folder,
  kept by updates and a wiped cache and removed with the plugin (`E_PLUGIN_STORAGE`). ADR 0191; the
  isolation protocol is 24.
- 94c593c: A plugin that declares `window:tools` lists and calls the window's tools in process with
  `host.window.tools()` and `host.window.callTool(name, input)` (ADR 0190): the same server an agent
  connected to the window reaches, under the same trust, `agentsListen` and restricted-folder
  refusals, with edits as proposals. The isolation protocol is 23. `E_WINDOW_UNAVAILABLE`,
  `E_WINDOW_AGENTS_OFF` and `E_WINDOW_RESTRICTED` now say "asked to reach the window".

## 0.43.0

### Minor Changes

- 7345ac7: TYTO-657, ADR 0184: a plugin may ship its own program and open a terminal for it. A manifest's
  new `programs` maps a declared `process:<name>` to a script inside the plugin's folder, which
  the host runs on its bundled Node instead of looking the name up on `PATH`; the port's
  `startProcess` receives that script as a fifth argument. `host.terminal.open(name, args)` asks
  the host for a terminal tab running a declared program, one open at a time
  (`PLUGIN_TERMINAL_LIMIT`), behind `checkedTerminal` and the optional port
  `HostCapabilities.openTerminal`. New codes `E_PROCESS_SCRIPT_MISSING`, `E_TERMINAL_UNAVAILABLE`
  and `E_TERMINAL_LIMIT`. `RPC_PROTOCOL_VERSION` is 22. The install prompt says when a program is
  the plugin's own code, what still holds it and what does not, and that the plugin may open a
  terminal tab running its programs.

## 0.42.0

### Minor Changes

- cd096ab: A panel contribution may register `call(request)` (TYTO-372, ADR 0173): its page asks the
  plugin's own process to do work, `{ method, params? }` in and JSON out, with the method matching
  `^[a-z][\w.-]{0,99}$`, both sides at most 1 MiB of JSON and an isolated plugin's call under the
  30 s deadline of every call. `@tyto/plugin-api` gains `callPanel` and `panelCallerOf`, the host's
  half, which find the panel by the caller's id and refuse a request that names a plugin or a
  panel; `RPC_PROTOCOL_VERSION` is 17. `@tyto/core` gains the diagnostic code `E_PANEL_CALL`. The
  desktop does not offer `call` to a page yet. `@tyto/command-line` changes only a test, which
  now reads the protocol from `RPC_PROTOCOL_VERSION` instead of a literal.
- ed7a364: A plugin may declare a browser sign-in and ask the host for its access token (TYTO-374,
  ADR 0174). The manifest gains `signin: { <id>: { authorize, token, clientId, scopes,
clientSecret? } }`, each entry paired with a `signin:<id>` permission; endpoints are `https`,
  or `http` on `127.0.0.1` and `localhost` only, and `clientSecret` is documented as not a
  secret. `host.signin.accessToken(id)` answers a token through the optional
  `HostCapabilities.signinAccessToken` port: an undeclared id is `E_PERMISSION`, nobody signed in
  is `E_SIGNIN_REQUIRED`, and a host without the port, as the CLI, is `E_SIGNIN_UNAVAILABLE`.
  `host.credentials` refuses every key beginning `signin:`. `RPC_PROTOCOL_VERSION` is 18, and
  `testPlugin` takes `signins` and offers `signOut`. `@tyto/core` gains the two codes. No host
  runs a sign-in yet.
- 4a91cef: A recipe's views read rows from main in pages, and `show` checks its view (TYTO-379, ADR 0171).
  `RunOptions.views` and `VerbContext.views` map a view name to the arguments it reads
  (`ViewArgumentSpec`: `column`, `columns`, `values` or `choice`); with a list, `show` refuses a
  view not in it as `E_RECIPE_VIEW` (new in core) at the view's word, and an unknown, missing or
  stray argument at its range, columns resolved through the aliases. Without a list `show` takes
  any one name, as before. Every cell carries `Cell.view`, the last `show` at or above it with its
  arguments, and `run` hands the list and the included recipe's view on. The `sort` verb's order
  is exported as `compareCells`. In the desktop, main passes the notebook's views (`table`,
  `summary`) to every run, the cell on the wire carries its view, and two channels read a cell's
  kept table: `recipe:rows` answers a page of it sorted and filtered in main over indices, never
  moving the recipe's rows, with the Summary's totals over the rows the filter keeps, and
  `recipe:copy` writes rows to the clipboard as quoted tab-separated text built from the whole
  values. A page names the run it reads and a newer one answers `stale`. The Table view follows.
- 4db076c: A recipe gains the generic sink `to-brief template=<name> into=<folder> name=<column>
slots=<slot>:<column>,…` (TYTO-380, ADR 0172): it plans one brief per row in the chosen template,
  each marked new or overwriting, and writes them on Apply through `ToBriefPorts` the host lends
  through `createVerbRegistry({ briefs })` and `recipeRegistriesOf`'s `briefs` option; a file
  changed since the plan fails that write while the others apply. `@tyto/brief-lang` gains
  `writeBrief`, which writes a brief from a template name and slot values and parses it back,
  refusing a value that holds a brace. `@tyto/core` gains `fileSafeName`, which the pipeline's
  `artifactName` now calls, and the diagnostic code `E_RECIPE_BRIEF`.
- c0875cc: A plugin may declare `process:<name>` and start that one program through the host (TYTO-568,
  ADR 0182). The name is bare: no path, wildcard or extension. `host.process.start(name, args)`
  answers a long-lived handle with `write`, `end`, `kill`, `onStdout`, `onStderr` and `exited`,
  behind the optional `HostCapabilities.startProcess` port and `checkedProcesses`: an undeclared
  name is `E_PERMISSION`, a host without the port (the CLI) is `E_PROCESS_UNAVAILABLE`, a third
  running program is `E_PROCESS_LIMIT`, and a write after the end is `E_PROCESS_EXITED`. A
  plugin's programs end when it stops. `RPC_PROTOCOL_VERSION` is 19. `@tyto/core` gains six
  `E_PROCESS_*` codes, and the install prompt names each program a plugin may start. No host
  starts a program yet.
- 64a7b70: A plugin that declares a `process:<name>` can ask for the window's MCP server and hand it to
  the agent it starts (TYTO-569, ADR 0183). `host.window.agentServer()` answers
  `{ name: 'tyto', command, args, env }`, the shape ACP's `session/new` takes in `mcpServers`:
  the bundled Node, the relay Open an Agent Here names, and `TYTO_WINDOW` and `TYTO_HOME` only,
  which the host's check enforces with a strict schema. A plugin with no program is
  `E_PERMISSION`, the CLI is `E_WINDOW_UNAVAILABLE`, and the desktop refuses `agentsListen` off
  (`E_WINDOW_AGENTS_OFF`) and a restricted folder (`E_WINDOW_RESTRICTED`), read at each call.
  `RPC_PROTOCOL_VERSION` is 20. The install prompt's `process:` paragraph now says that the
  program can also reach the Tyto window as an agent, with its edits arriving as proposals.

## 0.41.0

### Minor Changes

- 6b193ff: The contract an Apply runs on (ADR 0170). A planned operation may carry the plugin's own
  `payload`, at most 2,048 bytes of JSON, which `checkPlan` refuses past; a verb may declare
  `apply(plan)`; an applied operation may say `reason` and `appliedAt`; each cell holds what it
  asked `remember` to store; `stateToCommit` stamps an applied row's puts with `applied_at`, so a
  later run reads `last_applied_at`; and a recipe's header may say `apply auto`, any other word
  after `apply` being a syntax error. Core adds `E_RECIPE_APPLY`, the refusal of an Apply whose
  shown plan holds a write the verb no longer declares. Nothing applies yet: the host's Apply
  lands in the next pull requests of TYTO-378.
- fb529a1: Apply in the recipe notebook's runner (ADR 0170). Main stamps an id on each plan a cell makes
  and keeps the plan object itself; `recipe:apply` names a cell and that id, and main hands that
  kept plan back to its verb, refusing a plan replaced by a later run, one applied already, and
  one whose cell did not run this time. Applies are one at a time per recipe, and a click applies
  in a restricted folder too, with its sections withheld. After an Apply the recipe's state is
  committed from the outcome of every plan cell, a plan never applied counting as skipped, and
  only while every cell is ok; otherwise the plan is applied and the cell says it was not
  remembered (`W_RECIPE_NOT_REMEMBERED`, new in core). A recipe whose header says `apply auto`
  applies the plans a Run makes, in cell order, in a trusted folder only; elsewhere the Run stops
  at the plan with `held: 'apply'`. The cell on the wire carries its plan's first 50 lines, its id,
  whether it can be applied, and how its Apply went. The notebook's Apply button follows.

## 0.40.0

### Minor Changes

- f658466: A rich-text slot may declare `frontmatterMarks: true` in the manifest when its template draws
  `**…**` and `{key:value}…{/}` in a frontmatter value itself (through template-kit's
  `richTextOfPlain`). On such a slot `W_MARKUP_IN_FRONTMATTER` no longer calls that subset
  literal text; any other markup still warns, and every slot that does not declare it warns as
  before (TYTO-622).
- 4a7c29d: A `TYTO_HOME` too deep for the copies fetched under it is now reported instead of crashing:
  `E_TYTO_HOME_PATH_TOO_LONG` names the folder and the length of the longest path a fetch writes
  there. The plugin files' sync checks it before the first fetch (on Windows a copy reaches the
  home's length plus 172, against a limit of 259), and turns a path the system refuses under the
  home (`ENAMETOOLONG`, or Windows' `ENOENT` over the limit) into the same error, as the gallery's
  index fetch does. `tyto render`, `tyto plugin sync` and the gallery commands print it
  (TYTO-470).
- 8d081ec: A plugin file now says when a pack it fetched holds templates none of its entries names:
  `W_PLUGIN_FILE_TEMPLATE_UNNAMED`, once per pack at the first entry that fetched it, names them
  and says to add an entry for each with the same git and ref. A brief naming one of them still
  gets `E_UNKNOWN_TEMPLATE`, now with a hint that the pack holds it. `tyto render` and the
  desktop app's problems panel show both. The registry keeps what a root with `only` skipped, in
  `TemplateRegistry.unoffered` (TYTO-615).

### Patch Changes

- 6f4c86e: On a rich-text slot that declares `frontmatterMarks: true`, `min` and `max` now count the
  words a frontmatter value draws, without the `**` and `{key:value}`…`{/}` syntax, as they
  count a directive's text. Counted as written, two colour marks in one title overran a `max`
  the same words met as a directive: the slot was refused with `E_BAD_SLOT_VALUE` and the
  template drew its default title in its place, with neither colour (TYTO-634).

## 0.39.0

### Minor Changes

- d2ca2f1: `@tyto/core/template` exports `fallbackChain`, the symbol fallback chain of ADR 0168, so a template's faces test derives the chain's faces instead of copying the rule (TYTO-619). The kit's `rebreak` never inserts a break before a standalone math operator, keeping ADR 0169's rule when it pulls a word down to an orphan (TYTO-617), and `highlightsFromValues` takes the template's declared faces and snaps `highlight-weight` to the nearest of them, a tie going to the heavier (TYTO-619). The default `KEEP_TOGETHER_RULES` keep a number with its unit of measure from a closed list (`3 s`, `10 kg`, `25 °C`), and leave a word that only starts like a unit (`3 salas`) breakable (TYTO-620).

## 0.38.0

### Minor Changes

- b5d2c00: A line never starts with a standalone math operator (ADR 0169): the space before `·`, `=`, `×`, `→` and the like is no longer a break, so `Q = U · A · ΔT` may end a line on an operator but never start one with it. `isStandaloneOperator` is exported from `@tyto/core` and `@tyto/core/template`.

## 0.37.0

### Minor Changes

- 6d363a3: TYTO-484: `@tyto/fonts` bundles Noto Sans Math 400, the symbol face. A glyph a run's face
  lacks is measured and drawn, glyph by glyph, in Noto Sans Math and then Source Sans 3: the
  split spans enter the IR, so what is measured is what is drawn. `W_GLYPH_MISSING` names a
  character no face draws. A code template lists the chain under `faces:` (ADR 0168).
- 7c650a4: A template says which of its files is missing (TYTO-502). `@tyto/core` adds
  `W_TEMPLATE_FILE_MISSING` to the closed list a template may report, naming the artwork, the
  format, the template and the path it asked `context.files` for. `@tyto/house-style` gains
  `requiredImage`, and the product banner reports a format whose `assets/bg-<format>.png` is
  missing instead of drawing it on plain paper in silence. The report carries the path, so the
  plugin RPC protocol is 15.
- d1cd8ba: TYTO-554: `runsOf` takes bold and italic as a partial style, so bold can change the colour
  (a number still means a weight). The kit gains `highlights(spec)` — bold, italic and named
  marks as data, varied per place with `.with()` — `highlightsFromValues` for the shared value
  names, `richTextOfPlain` for `**…**` and marks in frontmatter text, and `TextStyle.highlights`.

## 0.36.1

### Patch Changes

- e94aa55: `@tyto/template-kit` takes `ORPHAN_WORD_LIMIT` from `@tyto/core/template`, which now exports it, instead of the `@tyto/core` root (TYTO-517). Since 0.7.0 a template that bundled the kit inlined the core root's font reader and YAML parser, and came out about three times its size.

## 0.36.0

### Minor Changes

- 93fb9c9: A slide places several pictures where its body says (TYTO-498, ADR 0160 amended 2026-10-31). A manifest may declare `multiple: true` on a `per` image slot; then each `::imagem` after the same `::lamina` adds a picture, its first line is the path, and the indented lines under it continue the slide's body. The slide's value carries `blocks`, its body in order with the pictures among the text; `value` and the slot under its own name are unchanged, so a brief and a template written for one picture per slide render the same. The editor marks such a slot `multiple` when it completes `::`, and the manual's carousel page says how to write it.
- 05c9f83: A template spaces its blocks by weight and keeps orphans off its text (ADR 0167, TYTO-516).
  `@tyto/template-kit` gains `spaceByWeight`, which shares the room between two edges out by
  weight so the gaps scale together and equal outer weights centre the blocks, and `settle`,
  which clears a paragraph's last line of one word with letter spacing and then a smaller size
  within the template's limits. What it cannot clear, `reportOrphan` reports as the new
  `W_TEMPLATE_ORPHAN` warning, which `@tyto/core` adds to the closed list a template may report.
  The report carries the word, so the plugin RPC protocol is 14.

### Patch Changes

- 9021b50: Rename shadowing local bindings without changing behavior and enforce the no-shadow lint rule.
- 147eafa: A shadow's blur and a layer blur are the Gaussian's standard deviation everywhere, as CSS
  `drop-shadow()` and `blur()` already read them (ADR 0156, 2026-10-31 note). `export-svg`
  and the spread filter in `export-html` no longer halve it, so the SVG and a spread shadow
  draw what the HTML and the PNG drew; no PNG of a shadow without a spread changes.
  `export-svg` gives a filter the frame plus three deviations of room instead of a fixed
  margin of the node, which cut a wide blur off a small node. The raster suite compares
  the HTML and SVG renders of a shadow, a spread and a blur.

## 0.35.0

### Minor Changes

- 6881557: New warning `W_DELIVERY_ASSET_KEPT` (TYTO-499, ADR 0161): a delivery's assets folder already holds a different file under the name an image of the brief would be copied to, so the person's file is kept and that image is not copied.
- 4168183: Ten diagnostic codes for the gallery (TYTO-503, ADR 0162): `E_GALLERY_INDEX_SYNTAX`, `E_GALLERY_INDEX_ENTRY`, `W_GALLERY_INDEX_KEY_UNKNOWN`, `E_GALLERY_INDEX_FETCH`, `W_GALLERY_INDEX_OFFLINE`, `E_GALLERY_ENTRY_UNKNOWN`, `E_GALLERY_ENGINE`, `E_GALLERY_NOT_INSTALLED`, `E_GALLERY_ENTRY_EDITED` and `E_GALLERY_WRITE`. All non-fatal.

### Patch Changes

- fc3bee5: Tests and comments stop naming the production templates as if they were built in (TYTO-436): a test's template name is invented or one of the pack's test templates, and a comment about a template in its own repository names the repository. No behaviour changes.

## 0.34.0

### Minor Changes

- 503f924: An installed plugin's code template reads files from its own folder (TYTO-478, ADR 0062). `context.files.image` and `context.files.svg` answer what the host read from the template's folder inside the installed plugin, and a declared image value's default resolves against the same folder; `tyto render` and the desktop embed those bytes in the export. **Breaking for plugins: the protocol is 12** (ADR 0149 point 4), because a template's `build` now carries a fourth argument, `ShippedFiles`, which a guest on 11 refuses. A path out of the folder, an absolute one or a file the host did not read answers `undefined`, and the folder's reader skips a link that leads out of it.
- 6d431f6: An installed plugin's code template can no longer make an export embed a file it was not handed (TYTO-479, ADR 0062). Before, a frame naming an image by an absolute `path`, or by an `id` leading out of the brief's folder, drew any image on the disk with no diagnostic. Every picture in such a frame must now be one the host sent that call — the template's own folder, or a ref in its context such as a slot's picture or a declared value — and any other costs the frame as the new `E_PLUGIN_TEMPLATE_ASSET`, naming the plugin, the template and the asset. The protocol stays 12.
- eca9871: A template knows an image's width and height (TYTO-481, ADR 0158). `AssetRef` gains an optional `size: { w, h }`, read by the host off the header of a brief's image, a plugin-served image or a file in the template's own folder, and absent when no header parsed. `imageHeight(asset, width, fallback)` in `@tyto/template-kit` sizes a frame to it, so a frame follows the picture without a proportion written on the slide. **Breaking for plugins: the protocol is 13** (ADR 0149 point 4), because a guest on 12 refuses a ref that carries `size`.
- b7c5136: A slide carries its own slots (TYTO-482, ADR 0160). A manifest slot declared `per: lamina` takes one value per slide, written as `::imagem` after that slide's `::lamina`; it resolves like any other image, a missing file is reported at that line, and a template reads `slots.imagem` as this slide's picture. `ResolvedArtwork` gains `slots` and `missingRequiredSlots`, and a required `per` slot stamps only the slide that lacks it. The editor marks the slot `per lamina` and the skeleton writes it under every slide.
- 0164874: `tyto delivery new <name> [--template <name>]` makes a delivery: one folder per piece of work, named after its ticket, with `assets/`, `editaveis/` and the brief as `editaveis/<name>.brief` (TYTO-489, ADR 0157). The project file and a work profile gain the `delivery` key (`parent`, `folders`, `brief`, `exports`, `formats`, `types`), merged one subkey at a time; `parent` stays inside the workspace folder for every sheet. An existing delivery folder is reused, an existing brief is refused with `E_DELIVERY_BRIEF_EXISTS` and nothing written, and a name a folder cannot have is `W_DELIVERY_NAME_INVALID` (ADR 0114's profile rule, up to 100 characters, NFC). `@tyto/core` now holds `briefSkeleton` and `skeletonText`, which `@tyto/editor` re-exports unchanged.
- cd14464: `deliveryOfBrief(delivery, briefPath)` answers the delivery a brief is the brief of, or `undefined`: its name, its folder, where its artwork goes and where its report goes (TYTO-490, ADR 0157 §6). It is lexical and reads no disk. The new code `E_BRIEF_NOT_IN_DELIVERY` refuses a delivery's export of a brief in none. `E_DELIVERY_FOLDER_BLOCKED` is now worded for every export that makes a folder, not only a delivery.

### Patch Changes

- b40dea8: **File ▸ Delivery: New…** (`delivery.new`) makes a delivery in the open folder from the window (TYTO-489, ADR 0157): the command bar asks for its name, saying as you type why a name cannot be a folder's, then for a template or none; main makes the folder and the brief, which opens in a new tab and is selected in the Explorer, with the "/" menu when no template was chosen. A refusal is said in the status bar. A delivery a link inside the workspace would carry outside it is now `E_DELIVERY_PATH_OUTSIDE` instead of `W_PROJECT_PATH_OUTSIDE`, whose text is about an untrusted folder's key.

## 0.33.0

### Minor Changes

- f612e26: TYTO-462: a plugin file's configuration applies only to the template its entry fetched. When a project folder template, the built-in pack or another plugin wins the name, the entry configures nothing (its aliases do not load, the bare name renders with the winner's own defaults) and `W_PLUGIN_FILE_TEMPLATE_SHADOWED` says so at the entry's name in the file. In `@tyto/core`, a `TemplateRoot` may carry an `origin`, answered by the registry's `originOf`, and a `ConfiguredTemplate` may carry the `plugin` it was fetched from and its `range`. In `@tyto/plugin-api`, a `PluginFileTemplate` carries its `range`. `@tyto/io` tags each configured template with the plugin whose copy fetched it, and leaves out one no copy fetched.
- 096f80e: A plugin file's configuration may restrict its formats with `formats:` beside `brand:` (TYTO-475, ADR 0155 decision 6). A brief, a run's `--formats` or the Export dialog asking that configuration for another format gets `E_UNKNOWN_FORMAT` under the name the brief wrote, with a hint naming the configuration; a configuration without one takes its entry `default`'s. A format the template does not render, a list with nothing left, or a `brief.formats` default outside the restriction is the new `W_CONFIGURATION_FORMATS_INVALID`. The desktop's template list offers a restricted configuration only its formats.

## 0.32.0

### Minor Changes

- c590e01: TYTO-433: the desktop fetches the templates the plugin files name (ADR 0151). Main runs the sync `tyto render` runs when the app starts, when the window opens a workspace folder, and on Plugins: Sync Plugin Files and Plugins: Update Plugin Files (`plugin-files:sync`; the update moves every ref). The fetched copies run as a plugin set of their own, beside the installed plugins, started again when a sync changes which copies load; their template packs are searched after the built-in pack and before the installed ones, offer only the templates their files name, and leave out an installed plugin a copy replaces. A failed fetch is a row in the problems panel naming the repository, and the copy fetched before keeps loading; `templates:changed` tells the window to list and compile again. A permission prompt is a native box, recorded in `plugins.json` by name. A restricted folder's plugin files are neither fetched nor loaded, and are `W_PROJECT_PLUGIN_FILES_WITHHELD` in the trust strip's count. A fetched plugin contributes templates only in the window for now. `@tyto/io` adds `syncPluginFiles`, both folders' sync moved from the CLI, with the built-in names, the path display and the permission answer as parameters, plus `machinePluginFiles`, `projectPluginFiles` and `NO_PLUGIN_FILES`; the CLI composes it unchanged. `@tyto/core` adds `W_PROJECT_PLUGIN_FILES_WITHHELD`. A failed fetch or a refused commit is now printed by the CLI, and shown by the window, under the plugin file that named the source (`onSourceProblem` on `syncPluginFolder` and `syncPluginFiles`).
- e7588e9: TYTO-440: a plugin file's configuration sets the brief's side under `brief:` (ADR 0151). `slots` fills a slot that does not repeat when the brief leaves it unset, `formats` says what renders when the brief lists none, `skeleton` keeps the text a new brief starts with, and `editor` sets a `max` per slot, tighter than the manifest's. The brief wins every one. `@tyto/plugin-api`'s `parsePluginFile` keeps the block with each part's range (`PluginFileConfiguration.brief` is now a `ConfigurationBrief`), and warns on a key that is not one of the four. `@tyto/core`'s `resolveTemplateConfigurations` checks it against the manifest once and hands it on as `TemplateSelection.brief`; `resolve` applies it. New warnings: `W_CONFIGURATION_BRIEF_INVALID` and `W_EDITOR_RULE_LOOSER` at the plugin file's line, `W_SLOT_OVER_CONFIGURED_LIMIT` at the brief's. Nothing crosses to a plugin's process, so the protocol is unchanged. The manual's Plugins page describes it in both editions.
- 4388575: TYTO-455 (ADR 0155): a plugin file's configuration picks its brand, and the brand kit carries the brand's accent. A configuration may write `brand:`; the template is then handed that brand's kit in `context.brand` instead of its manifest's — the configuration's own brand, else its entry `default`'s, else the manifest's. A brief cannot name a brand. `@tyto/core`'s `BrandKit` gains `colors?: { accent? }` (`BrandColors`, `brandColorsSchema`; closed and strict, a hex accent only), `TemplateSelection` and `ResolvedBrief` gain `brand`, `resolveTemplateConfigurations` takes optional `kitBrands`, and two warnings join: `W_CONFIGURATION_BRAND_INVALID` for a brand spelled against the manifest's rule, and `W_BRAND_KIT_MISSING` at the plugin file's line for a brand no installed kit offers (a manifest's brand with no kit stays silent). `@tyto/plugin-api`'s `parsePluginFile` keeps `brand` with its range. **The isolation protocol is 11**, because a kit with colours crosses in the strict template-call and `brand-kit` schemas: a plugin process on 10 is refused at `hello`, and this release is the breaking minor ADR 0149 point 4 requires. After it is published, the contract-update workflow (ADR 0154) opens the pull request that moves `tyto-template-tabela`, `tyto-template-concursos-abertos` and the plugin repositories onto it. `@tyto/house-style` adds `accentOf(kit, fallback)`, and the house's compositions (`simuladosDaSemana`, `oneImageTable`, `productBanner`) draw the kit's accent over their own; the built-in templates, azul's `agenda-semana` and `aprovados` included, do the same, with today's colour as the fallback, so every render without a kit is byte-identical. `tyto render` passes the installed kits' brands, so the CLI reports `W_BRAND_KIT_MISSING`; the desktop already draws a configuration's kit, and reports the warning in a later change. The manual's Plugins page describes it in both editions.
- e2b72a7: TYTO-456: `tyto plugin list [folder]` shows what the plugin files name, below the installed plugins: the plugin, machine or project, git, ref, the locked commit and whether a render loads it (`approved`, `not approved`, `not synced`, `refused`), then every alias as `alias → template (configuration)`. It reads the files, their lock, the cached copy's manifest and the approvals; it fetches nothing and runs no plugin. `--json` adds `pluginFiles` and `aliases`; `--active` keeps the approved copies. In a restricted workspace, `tyto render` and `tyto plugin list` name the project's `.tyto/plugin-files` as left out, in the words `tyto plugin sync` already used (ADR 0111). A plugin-file diagnostic about no file the run names (`W_PLUGIN_FILE_FETCH`, say) prints with no path instead of under the brief's name. `@tyto/core` exports `configurationAlias`, the `<template>-<configuration>` rule; `@tyto/io` exports `locationOf`. The manual's Plugins page describes the listing in both editions.

## 0.31.0

### Minor Changes

- a5912e7: TYTO-439: plugin files resolve configurations and aliases (ADR 0151, ADR 0153). A configuration in `~/.tyto/plugin-files/*.yaml` or a trusted workspace's `.tyto/plugin-files/*.yaml` is reached by its alias — `<template>-<configuration>` when the file writes none — and the entry's `default` by the template's own name; every other configuration starts from the `default`. `tyto render` and `tyto watch` render an alias as its template with that configuration's values, the template's defaults under them and a caller's over them. A fetched pack offers only the templates its files name. `@tyto/core` adds `resolveTemplateConfigurations`, the `TemplateConfigurations` a `resolve` and a job look a name up in first, `ResolvedBrief.configuration` and `values`, `TemplateRoot` (`loadTemplateRegistry` takes a root that offers only some names) and `E_TEMPLATE_ALIAS_TAKEN`; each value is checked once, in the file that wrote it. `@tyto/plugin-api` keeps a range per configuration value, adds `configuredTemplates`, and carries `values` in a template call: **the isolation protocol is 10**, so a plugin process on 9 is refused at `hello`, and a manifest whose `engine` asks for `^0.7` is refused by this release's engine check until its range moves. `@tyto/io` adds `pluginFileImages`, which reads an image path relative to its file and keeps it inside the workspace or `TYTO_HOME`, `SyncedFolder.files` and `InstalledPacks.owners`. `@tyto/pipeline`'s `JobPorts` takes `configurations`.

## 0.30.0

### Minor Changes

- 7115286: TYTO-432: the CLI fetches what the plugin files name (ADR 0151). `tyto plugin sync` reads `~/.tyto/plugin-files/*.yaml` and a trusted workspace's `.tyto/plugin-files/*.yaml`, fetches each source with the person's own `git` into `~/.tyto/cache/plugin-files/`, and pins the commit in `plugin-files.lock.json`; `--update` moves a branch, and nothing else does. `tyto render` runs the same sync without moving anything, so it reaches the network only for a copy that is missing, and loads each copy as an installed plugin. A source that cannot be reached loads the copy fetched before and says so. `tyto plugin clean` deletes the copies no lock names. `@tyto/plugin-api` gains the plugin-file parser and the lock's schema, `@tyto/io` the fetch, cache and lock adapters, and `@tyto/core` the `*_PLUGIN_FILE_*` diagnostic codes.
- 46a0b89: TYTO-438: a template's manifest may declare what a configuration can change in it, under `values` — each a `color`, `length`, `number`, `face` or `image`, with its default and, for a length or a number, its limits (ADR 0153). `compile` hands the template the resolved values as `context.values`, the defaults overlaid by `CompileOptions.values`, and a supplied value the template did not declare, of the wrong kind or outside its limits is a warning at its range (`W_TEMPLATE_VALUE_UNKNOWN`, `W_TEMPLATE_VALUE_INVALID`) while the default stands. A template reads them with `numberValue`, `colorValue`, `faceValue` and `imageValue` from `@tyto/core/template`. `compileTemplate` in `@tyto/template-kit/testing` takes `values`. The house's one-image table reads its title gap, title and body size limits, optical drop and colours this way (`TABLE_VALUE_DEFAULTS`), and the built-in `tabela-roxo` declares them, drawing the same bytes when nothing is configured. Nothing reads a plugin file's configuration yet (TYTO-439), and values do not cross to a template in a plugin's process yet.

## 0.29.0

### Minor Changes

- d4a6939: TYTO-206 (ADR 0073): `settings.json` becomes a JSON-with-comments file the person owns. `plugin-api` gains the `configuration` extension point (`registerConfiguration`, `registry.configurations()`, `InProcessHost.configure`, `resolveSettings`), and the desktop app's four settings are declared through it by a built-in `desktop` plugin, under their existing names. Reading is tolerant one key at a time; a bad value costs that key alone and is a diagnostic with a range (`E_SETTINGS_SYNTAX`, `W_SETTING_UNKNOWN`, `W_SETTING_UNPREFIXED`, `W_SETTING_INVALID`, new in `core`). The app's screens edit the file in place, keeping comments and writing only keys that differ from their defaults, and never write a file that does not parse. The previous-version import accepts a commented `settings.json`.
- 7342c02: TYTO-207 (ADR 0074): every key the window answers now comes from one keybinding table. `@tyto/editor` gains a pure resolver (`parseKey`, `resolveKeybindings`, `keymapSetFor`, `windowBindingsOf`, `shownBindingsOf`) over six closed contexts, `vimMode` and `createEditor` take their vim set as an option, and `setKeymaps` swaps both modes' bindings in place. `plugin-api`'s `editor.keymap` gains an optional `when` and is consumed by the desktop for the first time. `core` gains six codes (`E_KEYBINDINGS_SYNTAX`, `W_KEYBINDING_UNKNOWN_COMMAND`, `W_KEYBINDING_INVALID_KEY`, `W_KEYBINDING_UNKNOWN_CONTEXT`, `W_KEYBINDING_DUPLICATE`, `W_KEYBINDING_LOCKED`). The desktop's `Mod-K` listener becomes a window dispatcher for global keys, registered once. No default key changes.
- 15997e9: TYTO-208 (ADR 0077): three codes for colour themes — `E_THEME_INVALID` (the file cannot be used; the base theme of its kind applies), `W_THEME_TOKEN_UNKNOWN` and `W_THEME_COLOR_INVALID`. None is fatal.
- 93fcb8b: An artwork file another program holds open is now an internal failure worth retrying, not an error about the brief (TYTO-245, ADR 0108).

  **`ArtifactSink.write` returns `Promise<Diagnostics>`** (`@tyto/pipeline`), and so does `TaskOutput.write` (`@tyto/io`). A sink answers what it can explain — `E_OUTPUT_FILE_BLOCKED` for a folder at the artwork's name — and `runJob` fails that one frame with it and writes the others. A rejection is no longer turned into `E_OUTPUT_WRITE`: `runJob` starts no further frame, lets the ones in flight settle and rejects with the sink's cause. A sink of your own returns `[]` where it used to return nothing.

  `@tyto/core`: `E_OUTPUT_WRITE` is no longer produced and stays in the catalogue, documented as retired by ADR 0108. `E_OUTPUT_FILE_BLOCKED` is no longer fatal: on an artwork it costs that file, and the report that names it survives.

- ea97dc3: TYTO-254 (ADR 0145): an installed plugin's settings work in the desktop. `settings.json` is checked against the built-ins' settings and the installed plugins' together, so `<plugin>.<key>` is suggested in the settings tab, checked with a ranged `W_SETTING_INVALID`, and delivered to the plugin's process: the window's plugin host is configured on every reading, and each export's host before the installed plugins are activated into it. The tab's validation, its outline and the launch log wait for the installed plugins to start, and the file is read again then. A key of an installed plugin that is disabled, failed or refused is the new warning `W_SETTING_PLUGIN_NOT_RUNNING`, which names the plugin, instead of `W_SETTING_UNKNOWN`.
- c005b91: TYTO-270: a workspace's `.tyto/project.json`, or the work profile it names, can declare export presets (ADR 0126): `"exportPresets": { "entregas": { "formats": ["grid-1x1", "story"], "folder": "entregas" } }`, with `types` defaulting to `png` and `folder` to the project's `output`. Presets merge by name, profile then folder; a preset's `folder` resolves against the open workspace folder whichever sheet wrote it, and a restricted folder confines it there (`W_PROJECT_PATH_OUTSIDE`, the preset is dropped). A preset with no folder and no `output` is `W_PROJECT_PRESET_NO_FOLDER`. `core` resolves them into `ResolvedProject.exportPresets`; `@tyto/io` reads nested ranges and follows a preset's folder through `realpath`. The window lists each preset in the command bar as "Export: <name>" (`export.preset:<name>`, bindable in `keybindings.json`) and runs it through the export box, which opens already running and removes what the previous export left as before.
- 2495d0d: TYTO-277: five diagnostic codes for the person's snippets file (ADR 0082). `E_SNIPPETS_SYNTAX` when the file is not JSON with comments or not a map of snippets, which keeps the last file that read; `W_SNIPPET_INVALID` for an entry not shaped like `{ prefix, body, description?, template? }`; `W_SNIPPET_UNSUPPORTED_BODY` for a body using VS Code syntax Tyto does not translate (variables, transforms, nested fields); `W_SNIPPET_CHOICE_FLATTENED` when a choice field is inserted as its first option; and `W_SNIPPET_UNKNOWN_TEMPLATE` for a snippet limited to a template that is not installed.
- 6abf89f: TYTO-278: a workspace folder's `.tyto/project.json` names its asset, template and font folders, its output folder and one section per plugin (ADR 0112). `core` resolves the file key by key from a list of sheets, so a work profile slots in later without a new signature, confines a restricted sheet's folders lexically and withholds its plugin sections (ADR 0111), and declares the `TrustStore` port. `@tyto/io` reads the file with ranges, follows every folder a restricted workspace names through `realpath` so a link inside that leads out is refused too, finds the workspace above a brief, never reads the folder whose `.tyto` is `TYTO_HOME`, and keeps approvals in `TYTO_HOME/trust.json` with `fsTrustStore`. `briefAssetResolver` takes the workspace's asset folders after the brief's own.
- 53e01c3: TYTO-280: a plugin can supply images and fonts (ADR 0117). `@tyto/plugin-api` has two new extension points, `asset-source` (URI schemes such as `drive:`) and `font-source` (families), each with a `fetch` an installed plugin answers from its own process; the call carries the plugin's own section of the project file, absent when the folder withheld it. `@tyto/io`'s `sourceCache` asks them once and keeps the answer in `TYTO_HOME/cache/sources/<plugin>/`, named by a hash, so the next render asks nothing; a restricted folder reads the cache and fetches nothing. `@tyto/core`'s `AssetResolver` gains an optional `explain`, and a source's failure is `E_ASSET_SOURCE_FAILED` or `W_FONT_SOURCE_FAILED`. `@tyto/fonts`' library gains `refresh()`, and `@tyto/pipeline`'s `loadResources` may ask for one more compile once a fetched face arrives.
- ae75027: TYTO-281: a template's font this machine lacks is fetched from Google Fonts on first use (ADR 0120). `@tyto/google-fonts` is a new built-in `font-source`, pure, that reaches Google only through `host.fetch` and knows which families Google serves from a bundled snapshot; the face is cached in `TYTO_HOME` and every later render reads it. A missing family nobody can supply — CircularXX — is never fetched and gets one line, the new `W_FONT_UNAVAILABLE` in `@tyto/core`, naming the substitute and the free alternatives the template's manifest lists under the new `fonts` key. `tyto render` and `tyto watch` turn it off with `--no-google-fonts` or `TYTO_GOOGLE_FONTS=off`, and then a missing face is `W_FONT_SUBSTITUTED` exactly as before.
- fe85505: A list setting can be checked one entry at a time (TYTO-301, ADR 0091). A `configuration`
  contribution may declare `entries: { schema, unique }`; then an entry the schema refuses, or one
  that repeats an earlier entry when `unique` is set, is left out and reported as the new warning
  `W_SETTING_ENTRY_INVALID` at that entry, and the rest of the list still applies. `SettingEntry`
  gains `entryRanges`, so a reader can say where each entry of a list was written. Both are
  optional: every existing setting and reader behaves as before.
- 5a0c7c5: An object setting can be checked one member at a time (TYTO-301, ADR 0091). A `configuration`
  contribution may declare `members: { key, schema }`; then a member whose name `key` refuses is
  `W_SETTING_ENTRY_INVALID` at the name, one whose value `schema` refuses is `W_SETTING_INVALID` at
  the value under the dotted key, either is left out, and the rest still apply. `SettingEntry` gains
  `memberRanges`. Both are optional. `@tyto/core` adds the warning `W_SETTING_LOW_CONTRAST`, for a
  colour setting that applies although the text it leaves reads under 4.5:1.
- 8e9c9c4: TYTO-329: `*italic*` exports. `@tyto/fonts` ships Source Sans 3 Italic (400) and Bold Italic (700) from the same 3.052R release as Regular and Bold, so a brief with italic over a built-in template no longer compiles cleanly and then stops at export with `E_EXPORT_FONT_UNRESOLVED`. A face the font source still cannot answer is now reported by `compile` as `E_FONT_FACE_UNAVAILABLE`, an error that is not fatal, on the text that asks for it, so the Problems panel and `tyto render` say so before the export (ADR 0110). The raster visual suite asks for weight 300 where it asked for italic as the face nobody ships; the user manual drops its warning against italic in both editions.
- ab9512e: TYTO-330 (ADR 0109): new warning `W_REDUNDANT_BREAK`, not fatal — a `\` at the end of a block line that the next block line already breaks.
- d3df40e: Requested formats now narrow the brief's own list instead of being ignored (TYTO-332, ADR 0107). `ResolveOptions.formats` on a brief whose frontmatter lists formats keeps the listed ones it also names, in the brief's order; a requested format the template renders but the brief does not list is the new non-fatal error `E_FORMAT_NOT_IN_BRIEF`, on the frontmatter's `formats` line. A brief with no list is unchanged. `listedFormats` is exported: the frontmatter's `formats` as a list, a scalar read as a list of one.

  **Behaviour change for callers that pass `formats`:** a brief listing `[feed, story]` resolved with `formats: ['feed']` now renders `feed` only, where it used to render both.

- 4aba89c: TYTO-347: a workspace's `.tyto/project.json` can name a work profile, a sheet many folders share (ADR 0114). `"profile": "saude"` reads `TYTO_HOME/profiles/saude/profile.json`, trusted by where it lives; a path names a profile file elsewhere, which is its own source in `trust.json` and is confined to its own folder until it is trusted. The profile's keys come first and the folder's win key by key. `core` reads the key with `profileReferenceOf`, refuses a restricted folder a profile path outside it, ignores a profile's own `profile` key (`W_PROFILE_NESTED`), and says in `ResolvedProject.origins` which sheet each value came from; `W_PROJECT_PROFILE_UNSUPPORTED` is replaced by `W_PROJECT_PROFILE_INVALID` and `W_PROJECT_PROFILE_MISSING`. `@tyto/io`'s `loadWorkspace` reads the profile with its own trust answer and follows its paths through `realpath`. `tyto render` uses it, prints a profile's problems against the profile's file, `--trust` covers the folder and its profile for the run, and `tyto trust remove` takes a profile file's approval back. The window resolves a folder's profile through the same loader; showing it is the next change.
- 58f54d6: TYTO-370 (ADR 0134): an installed plugin can store and forget its own secrets. `host.credentials` is now a function with two methods: `host.credentials(key)` reads as before, `host.credentials.set(key, value)` stores, and `host.credentials.delete(key)` forgets and answers whether there was a value. Both need the same `credentials:<key>` permission, so an undeclared key is `E_PERMISSION`, in process and across the isolation boundary. A value is a non-empty string of at most 16 KiB in UTF-8 (`CREDENTIAL_VALUE_LIMIT_BYTES`); over it is the new `E_CREDENTIAL_TOO_LARGE` from `@tyto/core`. `HostCapabilities` gains optional `storeCredential` and `deleteCredential`; a host without them answers the new `E_CREDENTIAL_READ_ONLY`. The isolation protocol is 5. The desktop stores in the keychain, under the `plugin:<name>:<key>` account it already reads, lets a plugin's panel store and forget its own declared keys, and holds the plugins screen to the same 16 KiB. `tyto` stays read-only: a plugin's `set` or `delete` there is `E_CREDENTIAL_READ_ONLY`, naming the environment variable to set instead.
- 7a5f578: TYTO-371 (ADR 0138): a plugin gets a private cache and the open workspace's files through the host. `PluginHost` gains `host.cache` — `get(key)` answers `{ bytes, storedAt }` or `undefined`, `put(key, bytes | string)` answers `{ storedAt }`, `delete(key)` whether there was an entry, `list(prefix)` `{ key, storedAt, size }[]` — which needs no permission, and `host.workspace` — `read(path)` and `write(path, bytes | string)`, which resolves to `null` — behind the new `workspace:read` and `workspace:write` permissions. `HostCapabilities` gains six optional ports (`cacheGet`, `cachePut`, `cacheDelete`, `cacheList`, `workspaceRead`, `workspaceWrite`) and an optional `hostName`; `checkedCapabilities` refuses an undeclared access, a cache key that is empty or over 1 KiB (`PLUGIN_CACHE_KEY_LIMIT_BYTES`), an entry or file over 32 MiB (`PLUGIN_FILE_LIMIT_BYTES`), a path that leaves the folder lexically and a write into `.tyto/`. `@tyto/core` adds `E_PLUGIN_CACHE`, `E_WORKSPACE_FILE` and `E_WORKSPACE_FILE_RESTRICTED`. The isolation protocol is 6. No host implements the ports yet; until one does, both answer a refusal naming the host.
- 3355317: TYTO-375 (ADR 0133), second half: the recipe package gains its last three generic verbs. `join <prefix> left="…" right="…" on=<column> [bring=…]` pairs rows of the one table on a key column, which may hold a list on either side; the right side is consumed into `<prefix>_<column>` columns, and `<prefix>_match` says `paired`, `ambiguous (N candidates)`, `no key` or `no pair`, an ambiguous key never pairing. `derive <name>…` runs registered derivations, awaiting each, after checking the columns it requires and before trusting the columns it promised. `run <recipe> name=value…` includes another recipe at its line through the `resolveRecipe` port, refusing a cycle. A verb's output now carries `keeps` (a list) instead of `keep`, and its context carries the verb registry and the recipes running. `core` gains `E_RECIPE_DERIVATION`, `E_RECIPE_RUN` and `W_RECIPE_JOIN_AMBIGUOUS`.
- eb55249: TYTO-375 (ADR 0128), first half: a new pure package, `@tyto/recipe`, holds the table that passes between recipe verbs (`Table`, `Column`, `Row`, `Provenance`), the `*.recipe` parser (`parseRecipe`: header, `|` description, `param` lines, one verb per line, every diagnostic with a range), the `where` filter grammar ported from Buraqueira's `flow.py` (`parseWhere`: `=`, `!=`, `~`, `!~`, `in`, `not in`, `is [not] empty`, `AND` only, values compared without case or accents), and the runner (`runRecipe`, asynchronous, one cell per line). The generic verbs `where`, `select`, `sort`, `show` and `keep` are registered by `createVerbRegistry`, which accepts only namespaced verbs from plugins; `createDerivationRegistry` starts empty. Aliases are input-only. `join`, `derive` and `run` follow in the second half. `core` gains the `E_RECIPE_*` codes and `W_RECIPE_WHERE_EMPTY`.
- a2b7fbd: TYTO-376 (ADR 0135), second half: a plugin can contribute recipe actions and sinks. A `recipe-verb` of kind `action` or `sink` is accepted now; it declares `writes`, the kinds of write its plans may hold, a subset of a new top-level `writes` in `tyto-plugin.json`, and is refused at load otherwise (a source or a transform declaring `writes` is refused too). Its `plan(request)` answers a `Plan` — `{ target, operations: [{ write, rowKey?, description }], count }`, new in `@tyto/recipe` with `checkPlan` and `PLAN_LIMITS` — and **nothing is written**: the plan rides the cell's result (`Cell.plan`, `VerbOutput.plan`), and the table passes through to the next cell. The host refuses a plan holding a write the verb did not declare, a `count` that is not the number of operations, a `rowKey` the table does not hold, or more than 10,000 operations, with the new `E_RECIPE_PLAN` from `@tyto/core`, placed at the verb. `tyto` loads an installed plugin that contributes them.
- 532221f: TYTO-376 (ADR 0135), first half: a plugin can contribute recipe verbs and derivations. `@tyto/plugin-api` has two new extension points, `recipe-verb` (a paged `source` or a `transform`, with its arguments declared as a small closed schema) and `recipe-derivation` (for `derive`), both named `<namespace>.<name>` in the one `namespace` a manifest now declares and owns alone; a second plugin claiming a loaded plugin's namespace is refused with `E_PLUGIN_NAMESPACE_TAKEN`, and an `action` or `sink` verb is refused until the second half. They cross to an installed plugin's process, and `recipeRegistriesOf(registry)` hands the recipe runner its verb and derivation registries. `@tyto/recipe` gains `checkTable`, `readArguments` and `pagedSource`, which loops a source page by page under provisional ceilings (8 MiB and 5,000 rows per page, 100,000 rows, 1,000 pages) and refuses a repeated cursor or a truncated page rather than answer a partial table; a plugin's derivation may be namespaced. `@tyto/core` gains `E_PLUGIN_NAMESPACE_TAKEN`, `E_RECIPE_TABLE`, `E_RECIPE_SOURCE` and `E_RECIPE_VERB`. `tyto` loads an installed plugin that contributes them.
- 5f98674: TYTO-394 (ADR 0136): `where` can match a cell against a pattern, with `matches "<pattern>"` and `not matches "<pattern>"`. Patterns are `tyto-pattern/1`: JavaScript syntax with the flags `iu`, where `\b`, `\w` and `\d` (and `\B`, `\W`, `\D`) know every Unicode letter and digit. A guard refuses backreferences, lookaround and nested quantifiers at compile time, a pattern holds at most 512 characters, and a cell is tested on its first 4,096. `@tyto/recipe` exports `compilePattern` for the verbs that will match text next; `@tyto/core` gains `E_RECIPE_PATTERN` and `E_RECIPE_PATTERN_UNSAFE`. A recipe's `{param}` no longer catches the braces of `\p{…}`, `\P{…}` or `\u{…}`.
- cfa70ff: TYTO-395 (ADR 0137): a recipe verb can read configuration from a JSON file beside the recipe, written `@./vocab.json#/kinds` (a JSON Pointer into the file) or `@./vocab.json` for the whole document. `@tyto/recipe` gains the optional `resolveData` port in `RunOptions` and `VerbContext` (passed on by `run`) and `readDataArgument`, which parses the reference, walks the pointer and checks the slice with the verb's Zod schema, reporting every refusal at the argument. `@tyto/io` gains `workspaceDataResolver`, which reads JSON with comments relative to the recipe's folder, confined to the workspace lexically and after `realpath`, refuses every file in a restricted workspace and caps a file at 1 MiB, and `readJsoncValue`. `@tyto/plugin-api` re-exports the `DataResolver` type. `@tyto/core` gains `E_RECIPE_DATA`, `E_RECIPE_DATA_RESTRICTED`, `E_RECIPE_DATA_SYNTAX` and `E_RECIPE_DATA_SHAPE`.
- bdab5da: TYTO-396 (ADR 0136): three generic recipe verbs that carry a company's rules as configuration. `rules into=<columns> using=<table>` classifies each row by an ordered table of `{ when, set }` entries, where `when` is a `where` expression (`matches` included), the first entry a row satisfies decides, and an empty `when` is the default; the table is a data reference or JSON written inline at the end of the line. `compose <column>="<template>" [skip-empty] [required]` fills a text column from `{column|filter}` placeholders with the filters `slug`, `trim`, `upper` and `lower`. `collect <column> from=a,b,c [skip-empty]` gathers columns into a list column, the keys a row offers `join`. `@tyto/recipe` exports `parseTemplate`, `bindTemplate` and `TEMPLATE_FILTERS`; `@tyto/core` gains `E_RECIPE_RULES` and `E_RECIPE_TEMPLATE`.
- eb0694a: TYTO-397 (ADR 0136): three more generic recipe verbs driven by configuration. `extract <column> pattern=<pattern> [into=<columns>|into=<prefix>*]` writes one text column per named group of a `tyto-pattern/1` pattern, `null` where it does not match. `rewrite <column> into=<column> using=<list>` applies an ordered list of `{ pattern, replace }` steps, each to every match, where `replace` puts a named group back with `$<name>` and writes a dollar as `$$`. `urls into=<column> from=a,b host=<hosts> [first]` gathers the links on the hosts named from text and list cells, the first column before the second, cut at a Markdown or HTML wrapper and without a trailing full stop or comma, each once; `first` writes a link column with the first one. Patterns, lists and hosts may be data references. `@tyto/core` gains `E_RECIPE_REWRITE`.
- dded20c: TYTO-399 (ADR 0139): a recipe run reads time from an injected clock, and the generic verb `age`. `RunOptions` and `VerbContext` take an optional `clock` (`now()` and `offsetMinutes(at)`), the machine's clock and zone by default (`systemClock`), which `run` hands to the recipe it includes and no plugin receives. `age <column> format="dd-MM HH:mm,dd-MM" [year=infer-past] into=<column>` writes the hours since each cell's stamp, in whole minutes over 60, reading the stamp as wall-clock time in the clock's offset with the formats tried in order (tokens dd, MM, yyyy, HH, mm; one or two digits; no time is midnight). A format without yyyy needs `year=infer-past`, which takes the clock's year or the year before, whichever first reads no later than a day after now. An empty cell has no age; one no format reads has none either, counted by one `W_RECIPE_AGE_UNREAD` warning per step, a new code in `@tyto/core`.
- e4ce1e8: TYTO-401 (ADR 0140): a recipe remembers applied rows between runs. `RunOptions` and `VerbContext` take an optional `state`, the `RecipeState` port (`read(store, keys)` and `write(store, puts, deletes)`), which `run` hands to the recipe it includes and `@tyto/plugin-api` names. `last <store> [by=<column>] [columns=a,b] [prefix=last_]` adds `last_<column>` for each stored column and `last_stored_at`, null for a row with no entry. `remember <store> columns=a,b [by=<column>] [when=…] [forget-when=…]` writes nothing during the run: its requests ride `RecipeRun.remembers`, and `stateToCommit(remembers, outcome)` returns what the host stores after an apply, dropping every row with an operation that did not apply and committing nothing for a preview. Both verbs fail with `E_RECIPE_STATE`, a new code in `@tyto/core`, where the host keeps no state.
- fdcfda9: TYTO-401 (ADR 0140): `rollup <column> parent=<column> [when="<where>"]` counts, on each row that is another row's parent, its children that `when` keeps, and leaves every other row empty; children whose parent is not in the table count nowhere and raise `W_RECIPE_ROLLUP_ORPHANS`, a new warning in `@tyto/core`. `stamp <column> when="<where>" format="dd-MM HH:mm" [clear-when="<where>"]` writes the run clock's wall-clock time into the empty cells of the rows `when` keeps, never overwrites a cell that holds something, and empties the cell on the rows `clear-when` keeps. `age` takes `month-into=<column>`, the month the stamp files under as `yyyy-MM`. A parent's decision is a few rollups and a `rules` table, and the 72-hour hold is `age` and `where`.
- 4186112: TYTO-417 (ADR 0141): a plugin contributes vim mappings through a new `editor.vim` point, the seventeenth. `registerVim({ id, title?, mappings, ex? })` registers data only: each mapping binds `keys`, in an optional vim `context`, to an `operation` named by `@tyto/editor`, with optional `args`; each ex command runs a command id. It crosses an isolated plugin's boundary as data, and `registry.vim()` lists it. In `@tyto/editor`, `defineVimOperation(name, { kind: 'action' | 'operator', run })` names an operation and `setVimContributions(contributions, enabledIds)` maps the enabled contributions into the engine and unmaps the rest, per window and idempotently, so a switched-off key does what vim does by default again. A contribution that cannot be applied is left out whole with `E_VIM_CONTRIBUTION`, a new code in `@tyto/core`.

### Patch Changes

- 08b936d: TYTO-207: `E_KEYBINDINGS_SYNTAX` now says what the desktop does with it — the last keybindings
  file that read without one stays in effect — instead of applying every entry that parsed.
- 3921252: TYTO-423: the `E_RECIPE_STATE` summary names `recall` beside `last` and `remember`.

## 0.28.0

### Minor Changes

- b20fe47: A file sitting where a delivery needs a folder is now an error diagnostic instead of a crash
  (TYTO-129). `fsDeliveryOutput` returns `Result<DeliveryOutput, Diagnostic[]>` instead of
  throwing when a file holds the name of the delivery folder or of `editaveis/`, and
  `deliverAssets` answers a file holding `assets/` the same way. Both use the new code
  `E_DELIVERY_FOLDER_BLOCKED`, which names the path. A folder that really cannot be written to
  (no permission, full disk) still throws.

  **Breaking for `@tyto/io` callers:** check `.ok` on what `fsDeliveryOutput` returns before you
  use the output.

  `tyto render --folder` exits 1 with that diagnostic, where it used to exit 2 with a stack
  trace, so a caller that follows the render contract no longer retries forever. The desktop
  export box shows it under "Finished with problems" instead of the raw `ENOTDIR` text.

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

- 4532332: A folder sitting where Tyto writes a file is now an error diagnostic instead of a crash
  (TYTO-243, the mirror of TYTO-129). The copied brief, `template.txt`, `result.json`, an image
  in `assets/` and an artwork file are all covered, under `--folder` and, for `result.json` and
  the artwork, under `--out` too. The new code `E_OUTPUT_FILE_BLOCKED` names the path. A file
  held open by another program, a folder without permission and a full disk still throw.

  **Breaking for `@tyto/io` callers:** `TaskOutput.finish` and `DeliveryOutput.describeTemplate`
  now return `Promise<Diagnostics>`. Report what they answer: `finish`'s diagnostics cannot be in
  the `result.json` that was not written, and `describeTemplate`'s belong in the one `finish`
  writes.

  `tyto render --folder` exits 1 with that diagnostic, where it used to exit 2 with a stack
  trace for every file but the artwork. The artwork was already exit 1, and its `E_OUTPUT_WRITE`
  now carries the same sentence instead of the raw `EPERM … rename` text. The desktop export box
  shows the diagnostic under "Finished with problems" instead of an `EPERM` failure.

## 0.27.0

### Minor Changes

- 37fd201: TYTO-230: a brand kit's logo may be toned layers — `{ box, layers: [{ tone, d, fillRule }] }`, with `tone` `primary` or `secondary` and still no colour — as well as one `MarkShape`, which keeps working as all `primary`; and a kit may carry a `wordmark` under the same rules (ADR 0066). A mark's paths together are bounded by `MARK_PATH_LIMIT`, and a toned mark has at most `MARK_LAYER_LIMIT` (16) layers. The isolation protocol is now version 4. The built-in templates map each tone to a colour of their own, and `banner-roxo` draws the kit's wordmark in its square format; without a kit their output is unchanged.
- 7950dc3: TYTO-223: a plugin contributes a brand kit — a logo mark and a signature per brand id — through
  the new `brand-kit` extension point, and a template reads the kit of its own manifest's `brand`
  from `context.brand` (ADR 0063). `TemplateContext` gains the required `brand` field; a context
  built by hand passes `noBrandKit`. `CompileOptions` and `JobPorts` take `brandKits`, which
  `PluginRegistry.brandKitsByBrand()` merges: the plugin registered first keeps a brand, and
  `W_BRAND_KIT_SHADOWED` names the one it hid. The kit is data and crosses to an installed code
  template with the call, so the isolation protocol is now version 3. `Mark` moves to
  `@tyto/core` as `MarkShape`; `@tyto/template-kit` still exports it as `Mark`.
- 8300c78: TYTO-214: a code template reads the files in its own folder through `context.files.image(path)`
  and `context.files.svg(path)` (ADR 0062). `TemplateContext` gains the required `files` field, and
  a context built by hand passes `noFiles`. `bundledTemplateSource` takes an optional
  `readFiles(directory)`; without it, a bundled template is handed no files, as before. An
  installed plugin's code template is handed `noFiles`.
- 8ca8eed: TYTO-205: a delivery carries its brief in `editaveis/` and the images the brief used in `assets/` (ADR 0057). The desktop export box now delivers into the picked folder — artwork at the top, `editaveis/`, `assets/` — and `tyto render --folder` gains `assets/` under its `<out>/<brief-name>/` level. The copied brief's image paths name the copies, and a brief in a folder named `editaveis` also reads `../assets`, so it renders again from where it sits. `E_ASSET_NOT_FOUND` names the folders actually searched.
- a84b756: TYTO-127: exporting again into a folder used before removes what the previous export wrote there and this one did not produce, and says so (ADR 0054). It applies to `tyto render --folder` and to the desktop's export box. `--out`, `tyto watch` and the queue panel are unchanged.

  A carousel edited from four slides down to three no longer delivers the fourth, and a delivery made before ADR 0053 loses its `lamina-*` files on the first export after the upgrade. Only a file the previous `result.json` listed can go, and only while its size is still the recorded one. A file somebody added or replaced by hand stays. Each removal is a `W_LEFTOVER_REMOVED` warning on stderr, in `result.json` and in the export box. A kept file is a `W_LEFTOVER_KEPT` with the reason, and a previous report that cannot be read is a `W_PREVIOUS_RESULT_UNREADABLE`.

  `@tyto/io`: `fsTaskOutput` takes `removeLeftovers` and, like `fsDeliveryOutput`, returns a `ReusableTaskOutput` whose `removeLeftovers(run)` is called before `finish`.

- a33a192: TYTO-188: each local queue folder chooses which file types its tasks produce, in the queue
  panel's "Produces" row, installed exporters' kinds included. A folder nobody chose for still
  produces PNG alone. A chosen kind whose plugin was removed is left out with a new
  `W_QUEUE_KIND_UNAVAILABLE` warning instead of failing the task (ADR 0061).
- 733f779: TYTO-194: formats are named by piece kind, and each format says which kind it is (`docs/format-kinds.md`, ADR 0051).

  **Briefs must be edited.** The built-in pack's `retrato` is now `grid`, and `feed` is now `grid-1x1`; `story` is unchanged. All four built-in templates take a major version (`agenda-semana` 4.0.0, `aprovados` 4.0.0, `carrossel-lista` 3.0.0, `promo-curso` 3.0.0). A brief that still writes the old ids is told the format is not defined.

  ```
  before                          after
  formats: [retrato]              formats: [grid]
  formats: [feed, story]          formats: [grid-1x1, story]
  lamina-1-retrato.png            lamina-1-grid.png
  artwork-1-feed.png              artwork-1-grid-1x1.png
  ```

  The pixels are unchanged: every built-in example renders identical to the previous ids, 14 of 14 files, and only the file names change.

  `formats.yaml` entries gain an optional `kind` (`grid`, `story`, `banner`, `capa-ebook`, `thumbnail`), and `@tyto/core` exports `pieceKinds`, which derives what a template makes from its formats and whether it repeats: a repeating grid is a `carrossel`, a repeating story is `stories`. `tyto template new` and `tyto plugin new` scaffold `grid` by default. An installed plugin whose templates declare `feed` needs a project `formats.yaml` that defines it, or its own ids moved to the new names.

- d4aac5b: TYTO-189: an installed plugin can ship code templates, and they run in its own thread. A folder
  in an installed pack with a `manifest.yaml` and no `template.html` is drawn by the pack's new
  `build(template, context)`, called through the isolation with the 30 s deadline. The frame is
  checked against the IR, and a timeout, throw or refused answer is `E_PLUGIN_TEMPLATE`, which
  costs that frame and not the render. `context.measure` still answers synchronously. The manifest
  lists the faces it measures under `faces:`, and those cross with the call. A face installed on
  the machine crosses only under the `font:<family>` permission (`W_PLUGIN_FONT_WITHHELD` otherwise).
  `tyto plugin new --code` scaffolds one that installs and renders on the first try. `compile` is
  unchanged for every other template, and `compileDeferred` is the new path (ADR 0048).
- 94fdee3: TYTO-50: the desktop lists an installed plugin's templates in the Template picker and previews
  and exports with them, searched after a chosen folder and the built-in pack and checked by the
  CLI's own rule (ADR 0046), now `installedPacks` in `@tyto/io`. A plugin refused over its pack is
  a row in the problems panel and is kept out of the preview, the panels and the export. Installing
  a folder that holds a link no longer fails with an internal error on Windows: a link inside the
  folder is copied as its target, and one that leads out or nowhere is `E_PLUGIN_LINK`, exit 1.
  `PluginStore.add` answers a `Result`.
- eaf6ece: TYTO-195: a template's manifest can name its brand (`brand: azul`), lower case letters, digits and single hyphens (ADR 0052). It is optional, so existing manifests still load. The built-in templates name theirs: `agenda-semana` and `aprovados` are `azul`, `carrossel-lista` and `promo-curso` are `tyto-demo`. No brief changes and no render changes.
- cd25d2d: TYTO-50: an installed template pack now reaches a render. `tyto render` and `tyto watch` search
  the templates an installed plugin registers, after the project's and the built-in pack's, and a
  name an earlier source holds is reported as `W_TEMPLATE_SHADOWED`. A pack's `directory` must be
  relative to the plugin's installed folder and stay inside it (`E_PLUGIN_PACK_DIRECTORY`), and every
  template in it must be markup (`E_PLUGIN_PACK_CODE`). Either refusal skips the whole plugin
  (ADR 0046). `tyto plugin new <name>` scaffolds a template pack that installs and renders
  unedited, and `docs/plugin-authoring.md` walks one from scaffold to render.
- 5c0611f: TYTO-49: plugin directives (ADR 0043). A plugin registers a `directive` contribution whose `id`
  is its namespace, with the `names` it answers and a `transform` that turns `::ns/name` into
  ordinary slot directives, which `resolve` checks against the manifest as if they were typed. The
  directive's adjustments are the plugin's arguments, handed over parsed and ranged, and the host
  stamps every range in the answer. `ResolveOptions.directives` and `JobPorts.directives` take the
  host's point through `directiveResolverOf`. The CLI wires it into every render, and an installed
  plugin's transform runs in its worker under the per-call deadline. The editor offers `ns/name`
  after `::`. Without the plugin the brief still gives `E_UNKNOWN_DIRECTIVE` on the name, and a
  plugin's refusal of its arguments is the new `E_DIRECTIVE_ARGUMENT`.
- 82927c8: TYTO-48: `PluginHost` gains `fetch` and `credentials` (ADR 0042). `host.fetch` reaches only the
  hosts a manifest declares as `net:<host>`, `net:*.<domain>` or `net:*`, never follows a redirect,
  and rejects anything else with `E_PERMISSION`; `host.credentials(key)` resolves only a
  `credentials:<key>`, and in the CLI reads it from `TYTO_PLUGIN_<NAME>_<KEY>`. The check runs on
  the host's side, for isolated and in-process plugins alike. Every call to an isolated plugin, and
  its activation, has a 30 s deadline: past it the frame answers `E_PLUGIN_TIMEOUT`, the worker is
  ended, and the timeout is recorded as a crash.
- a69f493: TYTO-48: an installed plugin runs in a worker thread of its own, and the `PluginHost` it holds is
  a proxy whose every call is a Zod-checked message (ADR 0041). `@tyto/plugin-api` gains the
  protocol, the `PluginChannel` port, `runGuest` and `connectIsolatedPlugin`; `Exporter.exportFrame`
  may return a `Promise`, which the job awaits. A plugin whose thread ends unasked costs the frames
  waiting on it (`E_PLUGIN_CRASHED`, non-fatal) and is shown as `crashed` in `plugin list` until it
  is installed or enabled again; the history is `crashes.json`, beside `plugins.json`, and
  `plugins.json` now drops keys it does not know instead of refusing the file. The thread is a crash and API boundary, not a sandbox, and the
  install prompt says so.
- 64c75bb: TYTO-47: plugins can be installed. `tyto plugin install <folder|git-url|npm-spec>` checks the
  manifest's `engine` against `PLUGIN_API_VERSION` (the plugin API's own version, ADR 0040), shows
  the permissions — recorded, not yet enforced — and copies the plugin to `~/.tyto/plugins/`;
  `remove`, `disable` and `enable` change what is activated, and `plugin list` gains a status column
  and `--active`. `InProcessHost.tryActivate` activates an installed plugin as data rather than
  throwing, and a plugin whose contribution id is taken is refused by name while the render goes on
  (`W_PLUGIN_SKIPPED`). `ArtifactKind` is open, so `--types` accepts any kind an installed exporter
  declares, and a document exporter's `extension` and `mime` name the file; `artifactExtension` and
  `artifactMimeType` are replaced by `artifactEncoding`, and `artifactName` takes the extension.
- 091e2a2: Run each installed plugin in the CLI confined to its own folder by Node's permission model
  (TYTO-186, ADR 0049).

  - **CLI**: a plugin's process is a child process started with `--permission` and read access to
    its installed folder and its bootstrap only, both as real paths. It cannot read other files,
    write, start a process or a worker, or load an addon, and its environment is empty. The
    bootstrap (`dist/guest/plugin-guest.js`) inlines everything it imports. Before the plugin's
    code is imported, the process tries to read a file outside its grant. A plugin whose process
    could read it, or did not say, is refused with `E_PLUGIN_SANDBOX`, which names the runtime.
    The network stays advisory on Node 22 and 24: `net:` filters `host.fetch` only. The install
    prompt says so.
  - **`@tyto/plugin-api`**: `RPC_PROTOCOL_VERSION` is 2, and `hello` carries a `sandbox` report.
    `runGuest` takes that report, `connectIsolatedPlugin` and `startInstalledPlugins` take
    `requireSandbox`, `PluginProcessRequest` gains `directory`, and `PluginStore` gains
    `linksLeaving`, which every load asks before a plugin starts.
  - **`@tyto/core`**: `E_PLUGIN_SANDBOX` is new. `E_PLUGIN_LINK` is also reported at load, and its
    message no longer names install.
  - **`@tyto/io`**: `fsPluginStore` implements `linksLeaving`.
  - **Desktop**: unchanged in behaviour. It does not require the sandbox yet, because a
    `utilityProcess` accepts `--permission` and does not enforce it. The bundled Node that will
    confine it comes in the second TYTO-186 pull request.

- e35546e: TYTO-201: an optional `selo` slot on `agenda-semana` (4.2.0), `aprovados` (4.2.0), `simulados-semana-ocre` and `simulados-semana-vinho` (1.1.0) — an art 1080 × 140 glued to the foot of the last grid slide, never on a story. With it the page above shrinks by 140: the middle centres above the seal and the footer stands on it. Write `selo: ./selo.png` in the frontmatter. The kit gains `sealed`, and `selo` joins the standard slot vocabulary as a reserved `image` name.
- 7659e7e: `tyto template check` warns with `W_SLOT_VOCABULARY` when a manifest names a slot against the
  standard vocabulary in `docs/slot-vocabulary.md`: a known synonym (`emblema` for `imagem`,
  `slide` for `lamina`, `cor` for `tom`…), a reserved name with the wrong shape, or a repeatable
  slot not named `lamina`. It is a warning and never fatal, and a name the document does not list
  is never flagged. `checkSlotVocabulary` is exported from `@tyto/core`.

  The template scaffold (`tyto template new`, the desktop's New template, `tyto plugin new`)
  names its look-variant slot `tom` instead of `cor`, so a new template starts without the
  warning. A scaffolded brief writes `tom: laranja`.

- 525639b: TYTO-202: a template reports warnings beside its frame (ADR 0058). `TemplateContext` gains `report`, which takes one of a closed list of codes — the first is `W_TEMPLATE_OVERFLOW` — and `compile` writes the catalog's diagnostic with the artwork, the format and the range of the directive the artwork came from. An installed code template's reports cross back from its plugin's process beside the frame, as `ok({ frame, reports })`, checked against that list. `reportOverflow` in `@tyto/template-kit` reports content that runs past the page, and the weekly mock-exam agendas use it: a slide that runs off the grid now renders with a warning instead of being cut in silence. A context built by hand passes `reportNothing`.

### Patch Changes

- 0937670: TYTO-204: an asset path in a brief is read as written, from the brief's folder first, and from `assets/` beside the brief when nothing is there (ADR 0056). The same rule holds in `tyto render`, `tyto watch`, the desktop queue, preview, export box and the template editor's preview, so a folder with its images in `assets/` renders the same in the CLI and in the app. `./assets/logo.png` now resolves everywhere, and when a file of the same name exists both beside the brief and in `assets/`, the one beside the brief wins. `tyto render --assets <dir>` still names the one folder searched, with no fallback. `E_ASSET_NOT_FOUND` now says it looked in `assets/` too.

  `@tyto/io` migration: `BriefTask.assetBase` is now `briefDirectory` (the brief's folder); resolve assets with `briefAssetResolver`.

- bf7c79a: TYTO-224: the built-in brands and templates are renamed by colour. The brand ids are `azul`, `roxo`, `ocre` and `vinho`; the templates are `simulados-semana-roxo`, `simulados-semana-ocre`, `simulados-semana-vinho`, `tabela-roxo` and `banner-roxo`, and `agenda-semana` and `aprovados` keep their names. A brief naming a template by its previous name must use the new one. Every template draws the same bytes as before for the same brief; the examples of `aprovados`, `banner-roxo`, `simulados-semana-vinho` and `tabela-roxo` now carry invented copy of the same shape. `@tyto/core`'s message for a malformed `brand` gives `azul` as its example.

## 0.26.0

### Minor Changes

- 17ad960: TYTO-162: a template can ask how big a text node will be before it places it (ADR 0038).

  `TemplateContext.measure(node)` returns the `TextMeasurement` — lines, width, height — that
  `compile` will lay the node out at, from the same `measureText` over the same faces, or
  `undefined` when nothing can measure. `measureNothing` is the answer for a context with no faces.
  `measureText` accepts a node without an id (`MeasurableText`), so a template measures the draft it
  is about to place.

  **Breaking for anyone who builds a `TemplateContext` by hand**: `measure` is now required.

## 0.25.0

### Minor Changes

- b587f0d: TYTO-182: a face can come from the machine that renders, and a missing one is drawn and reported
  (ADR 0037).

  `FontRef.source` gains `'system'`, asked for with `systemFont(family)`. `@tyto/fonts`'
  `createFontLibrary({ describe: describeFace })` reads the platform's font folders, matches a file
  on its own tables, and answers the exporters and measurement from the same file. Where the machine
  lacks the face it draws the bundled Source Sans 3 at the nearest weight and raises
  `W_FONT_SUBSTITUTED`, in `result.json` and in the desktop preview.

  `agenda-semana` now draws in CircularXX: Black for the cover, Medium for the discipline, date and
  session title, Light for the professor and the handle.

  `JobPorts.loadResources` may answer with diagnostics. `sceneResources` no longer lists a declared
  font at 400 when its runs already draw it. The desktop export now measures text, as the CLI and
  the preview do.

## 0.24.0

### Minor Changes

- 8b24969: TYTO-151 — a new version of the desktop app offers, once, to bring the templates folder, the
  panel layout and the recent files across from the highest older version on the machine (ADR
  0036). The older version's folder is copied, never moved; declining is recorded in the new
  folder and not asked again. Saved sign-ins travel only when the person ticks a separate,
  unticked box. Anything the older folder could not give is a new `W_IMPORT_SKIPPED` warning in
  the log, and never stops the app from opening.

## 0.23.0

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

## 0.22.2

### Patch Changes

- 353c83d: TYTO-166 — ADR 0005 gave a template two routes and only one of them ran. A template whose body
  is code could be written, and nothing could draw it.

  **The gap was narrower than it looked.** `compile` already executes any `Template`; it calls
  `template.build(context)` and does not care where the object came from. What was missing was
  the wiring that hands it one: both composition roots composed `markupTemplateSource` and no
  other source.

  **`bundledTemplateSource` is that wiring, and it is not a loader.** Nothing reads a path,
  imports a module or executes anything a scan discovered. It serves code the build already
  holds — a first-party template compiled and shipped with the application, exactly like the
  built-in pack — and pairs each function with the manifest the registry already parsed.

  The refusal it does not touch stays where it was: running code that arrived in a folder is the
  plugin host's job, with its permissions and its isolation (ADR 0007). A `template.ts` dropped
  into a template directory is inert, and there is a test that says so rather than a comment.

  **The manifest stays YAML and a module never declares its own.** The registry answers what
  templates exist and what each declares without importing a line of template code, so a picker
  can list templates nobody asked to run; a manifest written in TypeScript would make opening
  that picker execute every template on the machine. So a module contributes only its `build`,
  and the two meet in the source, which is the first place that has both.

  **A name with two bodies is refused rather than resolved.** Shipped code plus a `template.html`
  in the same folder is the new `E_TEMPLATE_AMBIGUOUS`. It is not `E_TEMPLATE_DUPLICATE`, which
  is about two folders: the registry sees one manifest here and is right to, so only whoever
  loads the build can notice. A silent winner would be a template that changes behaviour the day
  somebody edits the file it was ignoring.

  **Measured.** 63 tests in `@tyto/pipeline`, including two that drive `runJob` end to end with a
  code template — real parser, real `resolve`, real `compile`, shipped exporters — to PNG and
  SVG. The three promises of the new module were perturbed to prove the suite protects them:
  skipping the ambiguity check reddened **1 of 61**, returning a wrapper instead of the function
  that was handed over reddened **1 of 61**, and answering the unknown-manifest case here instead
  of delegating reddened **1 of 61**.

  **Composed in three places**, so the window and the terminal agree: the CLI's `templateWiring`,
  the desktop's export path, and the desktop's preview. A preview that could not draw a code
  template would send somebody to the CLI to find out whether their work rendered.

  **`BUILT_IN_TEMPLATE_BUILDS` ships empty**, and `@tyto/templates` gains `@tyto/core` as a
  dependency because a template written in TypeScript imports the SDK by necessity. The first
  entry is the Agenda carousel (TYTO-167). A pack that shipped a code template before anybody
  had written one would be the mistake ADR 0022 recorded about itself.

  **`W_UNUSED_SLOT` cannot fire on this route**, and `docs/template-authoring.md` now says so.
  `renderedSlots` is derived by reading a markup body; a function has no body to read, so
  `resolve` is told nothing rather than told "none". The silence means _nobody checked_, not
  _every slot is drawn_.

## 0.22.1

### Patch Changes

- 91b6bc5: Dependency bumps in the prod group: `yaml` 2.9.0 → 2.9.1, `zod` 4.6.1 → 4.6.5, and
  `@codemirror/commands`, `@codemirror/state` and `@codemirror/view` to their latest patches.

  These are dependencies of what ships, so they get a patch and a line in the changelog rather
  than passing through unnamed. Written by hand because Dependabot cannot write a changeset — it
  has no idea this repository uses them — which is what makes every one of its PRs arrive red on
  `changeset status`. TYTO-155 is the card for fixing that properly.

## 0.22.0

### Minor Changes

- 5309eb2: TYTO-107 — a stage may produce a value and still report errors

  A brief with one error anywhere used to render nothing. It now renders the slots that are
  fine and reports the one that is not, because severity and fatality are two questions and
  they were one field (ADR 0025).

  **`Ok<T>.warnings` is `Ok<T>.diagnostics`.** It no longer holds only warnings: a non-fatal
  error rides the ok branch beside the part of the value that survived. A code declares
  `fatal` beside `severity` in the catalogue, `fromPartial(value, items)` is what a stage with
  something partial to hand back returns, and `hasFatal` is the test. `fromDiagnostics` is
  unchanged and is still right for a stage with nothing partial to offer. `withWarnings` is
  `withDiagnostics`.

  **Severity still decides the exit code.** A partly rendered brief is `hasErrors` and fails a
  build; what changed is that it also writes its artifacts, so `result.json` is
  `status: error` with a non-empty `artifacts` — the state `docs/render-contract.md` now calls
  _rendered, with errors_.

  **`E_SYNTAX` split three ways**, because fatality is a property of the code: `E_SYNTAX` is a
  line of the brief body and is not fatal, `E_FRONTMATTER_SYNTAX` is the block that names the
  template and is, and `E_TEMPLATE_SYNTAX` is a `template.html` and is. `docs/diagnostic-codes.md`
  publishes the whole list with the reason for each entry.

  **A failed frame no longer costs the report.** `runJob` returns its `JobReport` with the
  errors riding along, so the eleven frames of twelve that rendered are listed rather than
  dropped — `result.json` used to say `artifacts: []` over a folder the same run had written
  nine files into.

  `E_MISSING_REQUIRED_SLOT` and the unresolved-export codes stay fatal on purpose: each would
  leave a hole in the artwork that nothing in the artwork names, and art that looks finished
  with a slot silently empty is the failure this card had to avoid.

## 0.21.1

### Patch Changes

- ca8f122: Say in `face.ts` that fontkit's purity is a property of the export condition (TYTO-71).

  The note there claimed `core` stays pure because "fontkit publishes a browser build through
  its `exports` map", which is true and stops one step short of the thing a reader needs.
  fontkit ships two builds and the map picks between them by condition; the `node` one imports
  `fs`. Nothing in this file decides which is resolved, so the note now says where that
  decision does live, and points at ADR 0010 and the check that measures it.

  Comment only — no behaviour changes, and no call site moves.

- 2cea94a: Adjacent runs that would draw the same thing are one run (TYTO-72).

  `runsOf` emitted one `TextRun` per `text` inline and never looked back at what it had just
  pushed. The split that produced is not `a **b** c` — that is three inlines with two styles
  and correctly stays three runs. It is a mark the template never declared: `styled` passes
  those children through with the surrounding style _exactly_, so `Turma {cor:roxo}nova{/} de
setembro` in a template with no `.cor-roxo` became three runs that draw identically. An
  editor opening the SVG found three text boxes edge to edge where there should be one.

  The runs now merge when `font`, `size`, `weight`, `style`, `color` and `decoration` all
  match. A `LineBreak` is never a merge target, so leading, trailing and consecutive breaks
  are untouched (ADR 0016).

  The merged run's origin is the union of both sources, which is the decision this needed
  rather than a detail: `W_TEXT_OVERFLOW` finds a slot by asking which one _contains_ a run's
  origin, so the union stays inside the directive and the warning still points at the whole
  answer the author gave.

  The artwork is unchanged. Measured on `promo-curso` at feed size, the sentence above goes
  from four spans to two — the two that remain are the line the layout wrapped.

## 0.21.0

### Minor Changes

- eb57af0: TYTO-66 find the built-in templates without being pointed at them

  `loadTemplateRegistry` takes a search path instead of one root: `roots: string | readonly
string[]`, in precedence order, **earlier wins** (ADR 0020). The string form is unchanged
  and behaves exactly as it did.

  Two collisions, two answers. Two folders inside one root stays `E_TEMPLATE_DUPLICATE`,
  because directory order is nobody's decision. The same name in a later root is the new
  `W_TEMPLATE_SHADOWED`, on the `ok` branch, naming both folders — that order is one somebody
  chose. A root listed twice is de-duplicated, so a folder cannot shadow itself. `Err` is now
  reserved for _every_ root being unreadable; one bad root beside a good one is a failure on
  that root.

  `@tyto/templates` exports `BUILT_IN_TEMPLATES_DIRECTORY` and `BUILT_IN_TEMPLATE_NAMES`, and
  adds `./package.json` to its `exports` so a composition root can locate the folder. The
  package stays pure: it names its subfolder and reads nothing.

  `tyto render` now finds `promo-curso` and `carrossel-lista` with no `--templates` flag, and
  a project's own template of that name wins over the built-in.

## 0.20.0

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

## 0.19.0

### Minor Changes

- 9b44b9d: `min` on a non-repeatable rich-text slot is enforced (TYTO-67).

  `slotSchema` accepted it, `docs/template-authoring.md` said it counted characters, and
  `resolve` had no branch for it at all: `titulo: { type: rich-text, min: 10 }` parsed,
  rendered, and never once complained about a two-character title. A rule the manifest takes
  and nothing applies is worse than no rule, because the author trusts it.

  It is an **error**, `E_BAD_SLOT_VALUE`, carrying the range of the directive that set the
  value — the same code, shape and range behaviour `max` already had two lines below it. The
  card left the severity open and listed a warning as the alternative; the deciding evidence
  is that `finish()` already reports both ends of the pair as errors on a **repeatable** slot,
  and the document calls `min` and `max` one pair with two meanings. A warning here would have
  given two keys three behaviours across two slot kinds, which is a rule nobody can hold.

  `max` is unchanged and now pinned by a test that asserts its whole message, so this card
  could not move the other end of the pair while adding one.

## 0.18.0

### Minor Changes

- 4519c36: A failed read says which kind of file failed (TYTO-73).

  `E_TEMPLATE_READ` was the code for reading anything at all. Three call sites emitted it and
  only two of them read a template: `loadFormats` used it for a missing `formats.yaml`, which
  is the project's file and belongs to nobody's template. The message was accurate — _"Could
  not read 'formats.yaml': ENOENT"_ — so nothing on a terminal was ever misleading. The cost
  landed on anything that reads the **code** rather than the sentence: a handler, a grep, and
  the diagnostics panel E9.3 will need, which has to tell "your project is misconfigured"
  apart from "this template is broken" because the two have different people fixing them.

  So `formats.yaml` gets `E_FORMATS_READ`, next to the `E_FORMATS_SYNTAX` and
  `E_FORMATS_SHAPE` it already had — read, then parse, then validate, three ways one file
  fails, in the order it fails them. The card proposed `E_CONFIG_READ`; the catalogue already
  names its families after the file, and inventing a second scheme for the same file would
  have been the smaller mistake replacing the larger one.

  `E_TEMPLATE_READ` keeps the two call sites that do read a template — a folder, a
  `manifest.yaml`, a `template.html` — and its message now says so, which also settles a
  second duplicate: it and `E_INPUT_READ` had byte-identical templates and no stated
  difference. `codes.test.ts` now refuses any two codes that share a message, so the next one
  fails in CI instead of being found by reading.

  **Breaking for anything matching on the code.** A consumer watching for `E_TEMPLATE_READ` on
  a missing `formats.yaml` now sees `E_FORMATS_READ`, and the rendered message for a real
  template read gains the word "template".

## 0.17.0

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

## 0.16.0

### Minor Changes

- a40f4d9: Inline markup in a frontmatter scalar is now a warning (E3.5).

  `titulo: Direito **Constitucional**` in the frontmatter renders the asterisks, where the
  same words after `::titulo` come out bold. The scalar is still accepted — a one-line title
  is why the frontmatter carries scalar slots at all — but a rich-text slot set that way now
  reports `W_MARKUP_IN_FRONTMATTER`, naming the markup it found and the directive to write
  instead.

  Warning rather than error, because the brief still means something; and not parsed, because
  `core` may not import `brief-lang` and moving the inline layer is a larger decision than
  this one.

  The detector is a second and cruder reader of the inline syntax, so it errs quiet: two
  asterisks before it calls something italic, a `{/}` before it calls something a mark, and
  the backslash last. `Promo 2 * 3 vagas` is not a warning.

## 0.15.0

### Minor Changes

- 04c076c: A directive is ranged twice: the whole of it, and its name (E3.4).

  `Directive` gains `nameRange`, a span over the name alone. It takes in the namespace and
  its slash — `::ai/caption` underlines `ai/caption` — and leaves out the `::`, which is the
  only way to write a directive and therefore never the part that is wrong.

  `resolve` reports `E_UNKNOWN_SLOT` and `E_UNKNOWN_DIRECTIVE` against it. A misspelled name
  on a directive with a three-line body used to underline all four lines, because `range` was
  the only span there was. Every other diagnostic keeps the range it had: they are about the
  value, and the value is the body.

  A frontmatter key is already its own name, so that half of `E_UNKNOWN_SLOT` needed nothing.

## 0.14.1

### Patch Changes

- 15dfa8b: Close three loose ends left open by E3.3 and E4.1 (E4.7).

  `min` and `max` are now refused where they would count nothing. They mean occurrences on a
  repeatable slot and characters on every other one, and only `rich-text` has characters — so
  `{ type: image, max: 60 }` is `E_MANIFEST_SHAPE` at `slots.<name>.max` instead of a cap that
  silently never fires. Adding `repeat: true` makes the same pair meaningful again for any
  type.

  A repeat count below `min` now carries a range. There is no occurrence to point at when the
  brief wrote none, so it falls back to the span `E_MISSING_REQUIRED_SLOT` already uses rather
  than arriving somewhere an editor cannot draw it. Too _many_ is unchanged: the first
  occurrence over the limit is right there and still takes the blame.

  `IDENTIFIER` in `template/manifest.ts` is the grammar's `identifier` token written a second
  time — `brief-lang` depends on `core`, so it cannot be imported from where it belongs. A new
  check in `tools/repo-checks` translates the token into a regex and compares the two, so
  moving one without the other fails `pnpm check` instead of drifting in silence.

## 0.14.0

### Minor Changes

- 2f72340: Text is measured and wrapped in the IR (E4.5).

  `compile` now takes `faces`, a `FaceCache` built from the new `FontSource` port, and uses it
  to decide where every line of a `TextNode` ends. The breaks come back as `LineBreak` runs,
  so both exporters draw the same lines instead of each guessing — which closes ADR 0019's
  "an SVG does not wrap". `overflow: 'shrink'` is resolved the same way: the runs come out at
  the size that fits and the node becomes `'clip'`, because the shrink has happened.
  `W_TEXT_OVERFLOW` reports what still does not fit, naming the brief's directive and
  carrying its range.

  Measuring is fontkit over the bundled outlines, and it agrees with Chromium: on the
  `text.feed` corpus the line counts match exactly and the block heights are within 0.0125px,
  against a ±1px criterion.

  `JobPorts.faces` passes the cache through `@tyto/pipeline`. Both options are optional and a
  caller that omits them gets exactly the previous behaviour — no adapter supplies fonts to a
  production job yet, so nothing changes for the CLI until one does.

## 0.13.0

### Minor Changes

- e994ca9: TYTO-33 — what the `tyto` command needed from the packages under it.

  `core`: `ResolveOptions.formats`, the `--formats` flag's way in. It is a **fallback and not
  an override**, mirroring `ResolveOptions.template`: the frontmatter's `formats` still wins,
  so there is one rule for a reader rather than two. A format it names that the manifest does
  not render is the same `E_UNKNOWN_FORMAT` the frontmatter would get, with no range attached
  because a flag is not a position in a file. New diagnostic code `E_INPUT_READ`, for a file a
  command was pointed at and could not open — `E_TEMPLATE_READ` was the nearest thing and its
  summary is about templates.

  `pipeline`: `JobRequest.formats`, passed straight to `resolve`. The job does not filter
  frames afterwards — a frame nobody asked for should never be built, not built and dropped.

  `io`: `fsTaskOutput(directory)`, the `TaskOutput` over one folder that `fsOutbox` is now
  written in terms of. `tyto render --out <dir>` writes into exactly the folder it was given
  (`docs/integrations.md`), while the outbox derives `<root>/<id>/out` from a task id; the
  atomic write underneath is the part neither may have its own copy of. Also
  `fileTemplateAssets(...)`, which reads the files beside a `template.html` that its `src=`
  attributes name — `markupTemplateSource` has always left that to whoever composes it, and
  before this nothing did, so a template with a `<vector src>` could not render.

## 0.12.0

### Minor Changes

- 3a782b3: `runJob`: a brief in, artifacts out. It composes `parseBrief` → `resolve` → `compile` → `export` → `raster` with every capability injected as a port, names each artifact `<artwork>-<format>.<ext>` (ADR 0011), limits how many frames raster at once, and reports progress through a tagged `JobEvent` union. A three-slide brief in two formats asked for as PNG and SVG produces twelve files.

  Two ports are declared here because nothing else could: `TemplateSource`, since `TemplateRegistry` reads manifests and `compile` needs a build function, and `ArtifactSink`, implemented by `io` in E6.2 — a job with no sink returns its artifacts in memory and opens no files. Every frame is attempted individually with `exportFrameHtml`/`exportFrameSvg`, so one broken frame of twelve is reported alongside the other eleven instead of replacing them; an `AbortSignal` stops the job handing anything further to the sink.

  `@tyto/core` gains two diagnostic codes for what a job can report and no stage could: `E_RENDER_FAILED` for a frame that produced no bytes, and `E_OUTPUT_WRITE` for one that could not be written.

## 0.11.0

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

## 0.10.0

### Minor Changes

- 7d0ebce: Parse `template.html` into a template function (TYTO-24)

  `@tyto/template-lang` now has its own Lezer grammar for the HTML-like markup and
  `compileTemplate(source, { manifest, assets })`, which returns the same `Template` a
  `template.ts` exports — so `compile` cannot tell the two authoring paths apart. The markup
  path additionally reports `renderedSlots`, which is what `resolve` needs to emit
  `W_UNUSED_SLOT`.

  Three contradictions inside `docs/template-authoring.md` are settled in the same pass:
  `content: slot(…)` is gone (`slot="x"` is the only way to draw a slot), `bg` and `format`
  join the frame's accepted attributes, and `@each <slot>` is documented as a scope rather
  than a loop.

  `@tyto/core` gains `E_UNSUPPORTED_TAG`, `E_UNSUPPORTED_ATTRIBUTE` and `E_TEMPLATE_MARKUP`,
  and exports `didYouMean`/`editDistance` — `resolve` and the template parser both need the
  same suggestion budget.

## 0.9.0

### Minor Changes

- 1c5982c: Add the project's format catalogue, `formats.yaml`.

  `parseFormats(source, path)` and `loadFormats(fileSystem, path)` read a mapping of format
  id to `{ w, h, label? }` — the one place a number like 1080×1920 is written. `compile` now
  takes a `FormatCatalogue` and hands each template call `context.size`, so a template states
  its layout and not its canvas, and two templates cannot disagree about what `story` is. A
  template rendering a format the project does not define is `E_FORMAT_NOT_DEFINED`, raised
  once before any frame is built.

  The YAML-to-diagnostic machinery `parseManifest` used is now shared
  (`src/config/yaml-source.ts`), so both files report the path of the offending key and a
  range over its value the same way.

  New diagnostic codes: `E_FORMATS_SYNTAX`, `E_FORMATS_SHAPE`, `E_FORMAT_NOT_DEFINED`.
  `compile` takes a third argument.

## 0.8.0

### Minor Changes

- 56fa7c1: Add `defineTemplate`, `runsOf` and the `compile` stage.

  `compile(resolved, template)` expands the repeatable slot into one `Artwork` per
  occurrence, calls the template once per (artwork, format), collects the fonts and assets
  the resulting scene reached for, and validates the whole thing with `parseScene`. Nothing
  a template throws escapes: a `TemplateError` surfaces the diagnostic it built and anything
  else becomes `E_TEMPLATE_CRASH` (ADR 0014).

  `defineTemplate(manifest, build)` pairs a manifest with that function. Its context carries
  the format, the artwork's id, index and count, every slot with the repeatable one already
  resolved to this artwork, that artwork's adjustments, and an `idPrefix` a template must
  pass to `frame()` — it carries both the artwork and the format, because either alone
  collides.

  `runsOf(text, style, options)` turns the rich text of a brief into `TextRun[]`: bold
  becomes a weight, italic a style, a `Break` a `LineBreak` run (ADR 0016), and a mark
  whatever the template maps it to.

## 0.7.0

### Minor Changes

- a51c3e8: Make a line break a run in the Scene IR (ADR 0016).

  `TextRun` is now a discriminated union: `TextSpan { kind: 'text', … }` or
  `LineBreak { kind: 'break' }`. A break is a member of the run list rather than a `\n`
  inside a span's text, so no exporter has to scan a string to find one — the same rule that
  keeps colour structured. `compile` (E4.2) now has somewhere to put the `Break` inline that
  `parseBrief` produces for a trailing `\` and for a block line boundary.

  Leading, trailing and consecutive breaks are legal; a `LineBreak` carries no styling.
  `E_SCENE_EMPTY_TEXT` widens from "no runs" to "nothing to draw", so a text node whose runs
  are all breaks is now caught by the invariant that already caught an empty one.

  The template SDK gains `lineBreak()` beside `run()`, and `run()` returns a tagged
  `TextSpan`.

## 0.6.0

### Minor Changes

- 6acd5a9: Add `resolve`: `BriefAst` × manifest → `ResolvedBrief`.

  `resolve(ast, { registry, assets, template?, renderedSlots? })` validates a brief against
  the template it names — slot existence and types, required slots, repeat counts, enum
  values, adjustments allowed per slot, asset existence through the new `AssetResolver`
  port, and formats — and produces typed slot values plus one artwork per occurrence of the
  repeatable slot. Every diagnostic carries the range of the directive or frontmatter key
  that caused it, and `E_UNKNOWN_SLOT` suggests the declared name a typo is closest to.

  **The brief AST types moved from `@tyto/brief-lang` to `@tyto/core`**, where `Scene`
  already lives: `resolve` consumes a `BriefAst` and `core` cannot import `brief-lang` back.
  `brief-lang` re-exports them, so imports from it keep working. `BriefAst.frontmatter` is
  now a `Frontmatter` — `data`, per-key `ranges` and the block `range` — rather than a bare
  record, which is what lets a diagnostic point at one key.

  New diagnostic codes: `E_NO_TEMPLATE`, `E_UNKNOWN_TEMPLATE`, `E_UNKNOWN_FORMAT`,
  `E_BAD_SLOT_VALUE`.

## 0.5.0

### Minor Changes

- 5880068: Add the template manifest schema and `TemplateRegistry`.

  `templateManifestSchema` and `parseManifest(source, path)` validate a `manifest.yaml`,
  reporting every problem in one pass with the YAML path of the offending key and the range
  of the value under it. Beyond the shape it enforces the rules a shape cannot state: one
  repeatable slot per manifest, enum values and defaults, `applies` naming a declared slot,
  and slot names the brief language can actually write.

  `loadTemplateRegistry(fileSystem, root)` discovers templates by folder through the new
  `FileSystem` port, reading manifests and never `template.ts` or `template.html`. It
  exposes `list()`, `get()`, `formatsOf()` and `directoryOf()`, and keeps per-folder
  failures beside the templates that loaded.

  New diagnostic codes: `E_MANIFEST_SYNTAX`, `E_MANIFEST_SHAPE`, `E_TEMPLATE_DUPLICATE`,
  `E_TEMPLATE_READ`.

## 0.4.0

### Minor Changes

- 8636b0c: Add `parseBrief`, which turns the Lezer tree into a typed `BriefAst`.

  `brief-lang` now exports `parseBrief(text): Result<BriefAst, Diagnostic[]>` and the AST
  types (`BriefAst`, `Directive`, `Adjustment`, `Inline` and its members). Frontmatter is
  parsed with `yaml`; syntax errors and invalid frontmatter come back as `E_SYNTAX`
  diagnostics with a range, one per position.

  `core` gains the `E_SYNTAX` code, which the parse stage needed and the catalog did not
  have.

## 0.3.1

### Patch Changes

- 66713e2: Add `E_TEMPLATE_CRASH` to the diagnostic catalog: a template that throws something other than a `TemplateError` is a bug in third-party code, and the compile stage turns it into a diagnostic instead of letting it crash the app or the CLI.

  ADR 0014 records the decision the code was already assuming — `color()` throws rather than returning a `Result`, and `compile` is the single `catch` where that stops.

## 0.3.0

### Minor Changes

- 44aaffc: Add `SceneVisitor<T>` and `walk()`, the one traversal of the Scene IR. Every node is handed a `VisitContext` carrying the accumulated transform as a `Matrix`, the effective opacity, the ancestor chain, and the frame and format it belongs to, so no exporter composes any of that a second time. A visitor never recurses: `walk()` descends and gives `group()` the results its children already produced. Hidden nodes are visited rather than skipped — a mask is often `visible: false` and still has to be rendered — and the decision to ignore one belongs to the visitor.

  Ships the first two callers: `parseScene`'s invariants, and `frameBounds`/`sceneBounds`, which give the axis-aligned box the visible nodes occupy. Bounds are layout bounds, not ink: stroke overhang and effects are excluded. `Bounds.exact` is false when a node did not fully declare its own box — a text sized by its content, or one that may `grow` — so the box is at least that large and never smaller, and a caller that must not clip knows to pad until E4.5 measures laid-out text.

- a0174c5: Add the template SDK at `@tyto/core/template`: `frame`, `group`, `rect`, `text`, `image` and `vector`, plus the values that feed them — `color`, `solid`, `linearGradient`, `radialGradient`, `imagePaint`, `stop`, `font` and `run`. A template writes what differs and the builders fill the rest with the IR defaults, so a bare rect still carries an identity transform, opacity 1, blend normal and an empty effect list.

  The six node builders return drafts; `frame()` turns them into IR by assigning every id a template left out, derived from the node's position (`feed.0`, `copy.0`) so it is stable across runs. A frame only sees its own subtree, so `idPrefix` is how an assembler keeps ids unique across artworks.

  Misuse is a type error where a type can hold it: a text without runs and a gradient with fewer than two stops do not compile. A hex string's contents cannot be checked by a type, so `color('#gggggg')` throws a `TemplateError` carrying a ready `E_TEMPLATE_VALUE` diagnostic — a bad colour literal is a bug in code, not something a brief author can cause.

## 0.2.0

### Minor Changes

- a0eac58: Add the Scene IR: the Zod schema for `Scene`, `Artwork`, `Frame` and the five node kinds, with types inferred from the schema rather than written twice. `parseScene` validates the shape and then the four cross-node invariants from `docs/ir-schema.md` — unique ids, a mask that points at a real non-descendant node, fonts and assets declared on the scene, no text without runs — and reports every problem it finds, each naming the id at fault.

## 0.1.0

### Minor Changes

- aa3772e: Add the error vocabulary the rest of the pipeline is built on: `Result` with its combinators, `Diagnostic` and the `E_*`/`W_*` catalog, and source-range helpers. Warnings travel on the success branch (ADR 0013). `docs/diagnostic-codes.md` is generated from the catalog by `pnpm docs:gen`.
