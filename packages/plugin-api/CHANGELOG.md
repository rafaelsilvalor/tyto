# @tyto/plugin-api

## 0.33.1

### Patch Changes

- Updated dependencies [6ffb85d]
  - @tyto/core@0.62.0
  - @tyto/recipe@0.14.10

## 0.33.0

### Minor Changes

- f2391aa: A brief may name its own colours (ADR 0233, TYTO-911). `colors: { vermelho: '#e30613' }` in the
  frontmatter is a reserved key: each entry is checked as a mark name and a hex colour
  (`W_BRIEF_COLOR_INVALID` otherwise) and reaches the template as `context.colors`.
  `highlightsFromValues` resolves a colour mark the template does not define against those colours,
  after the template's own names, and reports `W_TEMPLATE_MARK_UNKNOWN` for a name nobody defines;
  the host writes it at the mark's range. The plugin protocol is 33: the call carries `colors` and
  the report schema has the new code. A brief without `colors` compiles byte for byte as before.

### Patch Changes

- Updated dependencies [f2391aa]
  - @tyto/core@0.61.0
  - @tyto/recipe@0.14.9

## 0.32.1

### Patch Changes

- Updated dependencies [5021080]
  - @tyto/core@0.60.0
  - @tyto/recipe@0.14.8

## 0.32.0

### Minor Changes

- 5981718: A brand kit may carry a background pattern (ADR 0228, TYTO-842): `BrandKit.pattern`, a tile of toned layers, each filled or stroked, with no colour and no opacity. `brandKitSchema` checks it under a toned mark's bounds, the plugin protocol is 32, and `drawPattern` in `@tyto/house-style` lays the tile over an area in the inks and the opacity the template picks, cut by a mask it names. A template that does not call it draws what it drew before.

### Patch Changes

- Updated dependencies [5981718]
  - @tyto/core@0.59.0
  - @tyto/recipe@0.14.7

## 0.31.0

### Minor Changes

- 8264b41: A slide's own block adds to the shared ones instead of replacing them; a `shared` slot may be `multiple`; `{nome: …}` names a shared block and an empty directive inside a slide places it there; `context.order` carries each block's value and the `anchored` place (ADR 0227, TYTO-838).

### Patch Changes

- Updated dependencies [8264b41]
  - @tyto/core@0.58.0
  - @tyto/recipe@0.14.6

## 0.30.0

### Minor Changes

- 3b06a14: TYTO-837: a template running in its plugin's process may send back `W_TEMPLATE_LOW_CONTRAST`
  (two hex colours, a ratio from 1 to 21); anything else in it is refused as `E_PLUGIN_PROTOCOL`.
  The RPC protocol is 31.

### Patch Changes

- Updated dependencies [4387c26]
- Updated dependencies [3b06a14]
  - @tyto/core@0.57.0
  - @tyto/recipe@0.14.5

## 0.29.0

### Minor Changes

- 65053a6: TYTO-823: a template running in its plugin's process receives `order` with the call, its
  artwork's written blocks in drawing order (ADR 0225). Each entry is a slot name and a place,
  `before`, `own` or `after`; an entry carrying anything else is refused before the template runs.

### Patch Changes

- Updated dependencies [65053a6]
  - @tyto/core@0.56.0
  - @tyto/recipe@0.14.4

## 0.28.2

### Patch Changes

- Updated dependencies [8fe6719]
  - @tyto/core@0.55.1
  - @tyto/recipe@0.14.3

## 0.28.1

### Patch Changes

- Updated dependencies [2df7157]
  - @tyto/core@0.55.0
  - @tyto/recipe@0.14.2

## 0.28.0

### Minor Changes

- 422cf7c: A plugin may register an `image-decoder` (TYTO-742, ADR 0223): `{ id, extensions, decode }`,
  where `decode(file, { layer })` answers a PNG of at most 32 MiB (`IMAGE_DECODER_MAX_BYTES`).
  The file is never handed over as a path: `file` is `{ token, name, size }`, and the plugin reads
  it in parts with `host.decoding.read(token, { offset, length })`, a token good for its own plugin
  until the call answers; any other is `E_PERMISSION`. `decodeGrants()` is the host's token table,
  `decoderFor` picks a decoder by extension, and `HostCapabilities.decodeReadPart` is the new port.
  `@tyto/plugin-api/testing`'s harness gains `decode(name, bytes, { layer })`.
  `RPC_PROTOCOL_VERSION` is 30.

## 0.27.0

### Minor Changes

- 6f50dd3: An exporter may answer a file's bytes (ADR 0221): `exportFrame` returns
  `Result<string | Uint8Array>`, and an isolated exporter's byte answer crosses the boundary,
  so `RPC_PROTOCOL_VERSION` is 29. A guide layer may carry its `raster`, and the pipeline's
  new `rasterizeGuideLayers` stage draws every layer but `arte` through the HTML exporter and
  the rasterizer before the render, when `JobRequest.guide` asks `compile` for a guide; the
  bytes reach the exporters' store through the new `JobPorts.storeAssets`. A render without a
  guide is unchanged.

### Patch Changes

- Updated dependencies [833e7ec]
- Updated dependencies [7e43e5c]
- Updated dependencies [6465865]
- Updated dependencies [cfd96ff]
- Updated dependencies [6f50dd3]
- Updated dependencies [0f19f1f]
  - @tyto/core@0.54.0
  - @tyto/recipe@0.14.1

## 0.26.0

### Minor Changes

- 1ac3ef7: A plugin action can finish a long write within one Apply (TYTO-791, ADR 0216). An `apply`
  answer may say an operation should `continue`, with a `progress` line of at most 80
  characters; the host asks again for those operations within the same Apply, up to 120 more
  calls per batch, and a cancel read between calls leaves what was in progress `failed` as
  unfinished. The plugin protocol moves from 27 to 28; a plugin built before it runs
  unchanged. The desktop shows the progress under the plan with Cancel beside it, and
  `tyto recipe run --apply` prints it on stderr and stops at the first Ctrl+C, exiting 1.
- c3fc939: `apply together`, a recipe header line, applies every plan of a run in order with one
  confirmation (TYTO-758, ADR 0219): `RecipeRunner.applyTogether` applies each cell's plan as
  its own Apply would and stops at the first cell that is refused or fails an operation,
  leaving the plans below for the next run (`E_RECIPE_APPLY_TOGETHER`). Under it, a plugin's
  step plans against the renames a `rename-exports` above it planned: `host.workspace` reads,
  stats and lists the new names while that plan call runs, and nothing else is read ahead.
  `tyto recipe run --apply` applies such a recipe this way; the window's single Apply follows.

### Patch Changes

- 912e97e: `rename-exports stem=<column> [digits=2] [path=<column>]` renames the images exported into
  each delivery to the names it ships under, `<stem>-01.png` and on (TYTO-758, ADR 0218). The
  numbers follow the record: the images each format owes, in the record's order of formats,
  then any other image by name. Running it plans one line per file whose name changes; Apply
  renames each delivery whole or not at all, failing it when a file changed since the plan or
  a new name was taken, and never renames a file over another one. `core` gains
  `deliveryExportNames`, the workspace ports a confined `rename`, and the step form its fields,
  with their help in Portuguese.
- Updated dependencies [1ac3ef7]
- Updated dependencies [c3fc939]
- Updated dependencies [5f0d18c]
- Updated dependencies [912e97e]
  - @tyto/recipe@0.14.0
  - @tyto/core@0.53.0

## 0.25.0

### Minor Changes

- 48cca9b: A delivery's exports are checked against its record (TYTO-757, ADR 0215). `deliveries` gives
  every row `check` (`ready`, `incomplete` or `in-progress`), `check_problems`, each problem
  named, and `found_formats`, the shapes of the PNG and JPEG images at the root of the
  delivery's `exports` folder, read from their headers. The project file's `delivery.sizes`
  gives each format name its pixel size; a name it leaves out falls back to the format
  catalogue, which `tyto recipe run` and `tyto mcp` lend. `core` owns the one shape snapping,
  `aspectOf` and `aspectsText`, which `@tyto/plugin-api` re-exports for plugins. A declared
  field can no longer be named `check`, `check_problems` or `found_formats`.

### Patch Changes

- Updated dependencies [48cca9b]
  - @tyto/core@0.52.0
  - @tyto/recipe@0.13.0

## 0.24.4

### Patch Changes

- Updated dependencies [0057d72]
  - @tyto/recipe@0.12.0
  - @tyto/core@0.51.2

## 0.24.3

### Patch Changes

- 99e90f3: A recipe brings each row's delivery record beside its own columns with
  `with-deliveries by=<column>` (TYTO-779, ADR 0213): the folder the column
  names, matched whatever its case, gives its record's fields as `record_`
  columns, `record_link` a link; `record_folder` is empty where the row has no
  folder, and so is every other brought cell. It reads the folders once per run
  and writes nothing; it refuses with `E_RECIPE_WITH_DELIVERIES`, and the two
  delivery warnings name the verb that reported them.
  The desktop's recipe form shows the new verb in Portuguese.
- Updated dependencies [99e90f3]
  - @tyto/core@0.51.1
  - @tyto/recipe@0.11.0

## 0.24.2

### Patch Changes

- Updated dependencies [a73ab4e]
- Updated dependencies [1134d6e]
  - @tyto/core@0.51.0
  - @tyto/recipe@0.10.0

## 0.24.1

### Patch Changes

- Updated dependencies [fb4d987]
  - @tyto/core@0.50.0
  - @tyto/recipe@0.9.0

## 0.24.0

### Minor Changes

- 37ecddd: A plugin with `workspace:read` can read a workspace file of any size in parts with
  `host.workspace.read(path, { offset, length })`, and stat and list the open folder with
  `host.workspace.stat(path)` and `host.workspace.list(path)` (ADR 0212). The plugin protocol is
  now 27.

## 0.23.0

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
- 2683219: `to-delivery name=<column> fields=<field>:<column>,…` keeps one delivery folder per row under the
  project's `delivery.parent`, with `assets/`, `editaveis/` and its record at
  `editaveis/delivery.json` (ADR 0210). It plans one operation per folder that changes, keeps a
  field a person edited, plans nothing on a second run over the same rows, and names a refused row
  in the cell's note. `@tyto/plugin-api` re-exports `ToDeliveryPorts`; `@tyto/io` gains
  `workspaceDeliveryPorts`, which the shared recipe runner lends to every host; the window gains the
  step form's Portuguese.

### Patch Changes

- Updated dependencies [560d12e]
- Updated dependencies [2d49c56]
- Updated dependencies [2683219]
  - @tyto/core@0.49.0
  - @tyto/recipe@0.8.0

## 0.22.2

### Patch Changes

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

- Updated dependencies [7ddffdd]
- Updated dependencies [5bb9f91]
- Updated dependencies [4c9efc2]
- Updated dependencies [5def566]
  - @tyto/core@0.48.0
  - @tyto/recipe@0.7.2

## 0.22.1

### Patch Changes

- Updated dependencies [d52b7b7]
- Updated dependencies [052247d]
  - @tyto/core@0.47.0
  - @tyto/recipe@0.7.1

## 0.22.0

### Minor Changes

- 54bbebf: TYTO-679: a template running in its plugin's process receives `artworks`, every artwork's
  adjustments (ADR 0203), with the call. Each entry holds adjustments alone; a call carrying more
  is refused before the template runs.

### Patch Changes

- Updated dependencies [a232861]
- Updated dependencies [54bbebf]
- Updated dependencies [0c38153]
- Updated dependencies [85f200f]
- Updated dependencies [8700e87]
- Updated dependencies [917636f]
  - @tyto/core@0.46.0
  - @tyto/recipe@0.7.0

## 0.21.0

### Minor Changes

- 46a013d: The command line signs in through the browser (TYTO-683, ADR 0194). `tyto signin <plugin> [id]`
  runs the sign-in the desktop runs and keeps the refresh token in the system keychain through
  `@napi-rs/keyring` (at most 2,560 bytes a value, no plaintext fallback); `--client` asks for
  the OAuth client a manifest leaves out, never reading it from the command line. `tyto signout`
  forgets it. Every command that loads plugins answers `host.signin.accessToken` from it, and
  `E_SIGNIN_REQUIRED` now says how to sign in on the host that answers it, through the new
  optional `HostCapabilities.describeSignin`. The window's command panel refuses both commands.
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
- 0ff1b0d: A contributed recipe verb's argument may carry `description`, at most 1,000 characters
  (`ARGUMENT_DESCRIPTION_MAX_LENGTH`), and `formOfArguments` shows it as the field's help in the
  step form (TYTO-687). An isolated plugin's crosses the strict `recipe-verb` schema: isolation
  protocol 26. One over the bound is refused at load with the same `E_PLUGIN_ACTIVATE` in
  process as isolated.
- 4526606: Browser sign-in's host side moves out of the desktop's main so a second host can compose it
  (TYTO-683): the PKCE flow, the token endpoint and the sign-in service are exported by
  `@tyto/plugin-api`, with the loopback listener as a port (`CallbackListen`), and its adapter
  `listenForCallback` by `@tyto/io`. The desktop composes them as before; nothing a person sees
  changes.
- 89efc2d: A recipe transform is handed `refresh: true` on a run without cache, as a source's `page` is
  (TYTO-681): Fetch again and every scheduled run. Isolation protocol 25; `testPlugin`'s
  `runRecipe` takes `refresh`.
- ca2bc10: A plugin file source may be an `archive`: a `.zip` over https or on the machine, with `{ref}`
  in its location, fetched without Git and pinned in the lock by the sha256 of its bytes
  (ADR 0197). `PluginFilesCopy` names `location` and `pin` in place of `git` and `commit`.

### Patch Changes

- Updated dependencies [46a013d]
- Updated dependencies [d267e4a]
- Updated dependencies [b250bc7]
- Updated dependencies [61edee2]
- Updated dependencies [d700cf3]
- Updated dependencies [ef76145]
- Updated dependencies [0ff1b0d]
- Updated dependencies [928e28b]
- Updated dependencies [1fae4a5]
- Updated dependencies [3ff3d59]
- Updated dependencies [672be6c]
- Updated dependencies [30bb335]
- Updated dependencies [e34def6]
- Updated dependencies [399281d]
- Updated dependencies [ca2bc10]
- Updated dependencies [b704587]
  - @tyto/core@0.45.0
  - @tyto/recipe@0.6.0

## 0.20.0

### Minor Changes

- e7c1db1: TYTO-671, ADR 0193: the window sends a recipe's `call` requests. A person stores the credential
  a `call` line names in the plugins screen's new Recipe credentials section, write-only, kept in
  the keychain under `recipe:<name>`, listed by name and forgotten from there; Apply then sends
  each planned request to a host the trusted folder's `recipes.call.hosts` allows. `recipe:` is
  reserved in `@tyto/plugin-api` (`RECIPE_CREDENTIAL_KEY_PREFIX`) like `signin-client:`: no
  plugin's `credentials:` permission or `host.credentials` call reaches it. `@tyto/recipe` exports
  `CALL_CREDENTIAL_NAME`, and its "store it first" refusal names the screen and the CLI's variable.
- fe22e84: TYTO-671, ADR 0193: `call url=<https address> token=<credential> body=<json>`, a generic action
  that plans one POST per row to a host the workspace allows and sends nothing until Apply. The
  body is JSON whose strings are `{column}` templates; the verb names the credential and never
  holds it. `CallPorts` is the port a host lends through `createVerbRegistry({ calls })`, and
  `recipeRegistriesOf` forwards its own `calls` option. `@tyto/core` gains `E_RECIPE_CALL`.
- fb2a524: TYTO-390, ADR 0192: a plugin's `signin.<id>` may leave `clientId` out, and the person types the
  OAuth client in the plugins screen. The client is kept in the keychain under
  `signin-client:<plugin>:<id>`, write-only like a credential; a manifest that declares its client
  still wins, a `clientSecret` without a `clientId` is refused, and saving or clearing the client
  ends the sign-in made with the previous one. `signin-client:` is reserved from a plugin's own
  credentials, as `signin:` is.

### Patch Changes

- Updated dependencies [9aa8b41]
- Updated dependencies [68a241a]
- Updated dependencies [e7c1db1]
- Updated dependencies [fe22e84]
- Updated dependencies [0ed9eba]
  - @tyto/recipe@0.5.0
  - @tyto/core@0.44.0

## 0.19.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [4cae56d]
- Updated dependencies [58baf48]
- Updated dependencies [94c593c]
  - @tyto/core@0.43.1
  - @tyto/recipe@0.4.0

## 0.18.0

### Minor Changes

- 846274c: Every program the desktop starts for a plugin is told the plugin's data folder in
  `TYTO_PROGRAM_DATA` (`PROGRAM_DATA_VARIABLE`, ADR 0187): `~/.tyto/data/plugins/<name>`, created at
  the first start that passes every refusal, kept across the plugin's updates and deleted when the
  plugin is removed (`pluginDataDirectory`, `fsPluginStore.remove`).

## 0.17.0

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

### Patch Changes

- Updated dependencies [7345ac7]
  - @tyto/core@0.43.0
  - @tyto/recipe@0.3.1

## 0.16.0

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
- 046a5b9: A program a plugin starts now says where it runs (TYTO-569, ADR 0182 note of 2026-11-09).
  `host.process.start` answers a handle with `cwd`, the absolute folder the host started it in:
  the open workspace, or the home folder with none open, which a plugin hands its agent as ACP's
  `session/new` `cwd`. The port's `StartedProcess` carries `cwd` too, and `checkedProcesses`
  refuses and ends a program whose adapter reports none. `RPC_PROTOCOL_VERSION` is 21. The
  desktop reports the folder it spawned the program in.
- 64a7b70: A plugin that declares a `process:<name>` can ask for the window's MCP server and hand it to
  the agent it starts (TYTO-569, ADR 0183). `host.window.agentServer()` answers
  `{ name: 'tyto', command, args, env }`, the shape ACP's `session/new` takes in `mcpServers`:
  the bundled Node, the relay Open an Agent Here names, and `TYTO_WINDOW` and `TYTO_HOME` only,
  which the host's check enforces with a strict schema. A plugin with no program is
  `E_PERMISSION`, the CLI is `E_WINDOW_UNAVAILABLE`, and the desktop refuses `agentsListen` off
  (`E_WINDOW_AGENTS_OFF`) and a restricted folder (`E_WINDOW_RESTRICTED`), read at each call.
  `RPC_PROTOCOL_VERSION` is 20. The install prompt's `process:` paragraph now says that the
  program can also reach the Tyto window as an agent, with its edits arriving as proposals.

### Patch Changes

- 092d29e: The desktop writes briefs with `to-brief` (TYTO-380, ADR 0172). `@tyto/io` adds
  `workspaceBriefPorts`, the verb's ports over a workspace folder: `stat` answers the SHA-256 of a
  file's bytes (`briefDigest`), `write` lands the brief whole and creates its folder, and both
  confine the real path again after following links, refuse `.tyto/` and refuse a folder that is
  not trusted, asked on every call. `@tyto/plugin-api` names `ToBriefPorts` and `BriefFolder`, so
  the adapter implements a port from it. The desktop's recipe runner binds the ports per run and
  per Apply to the recipe's workspace and trust, with templates looked up as the preview looks up
  a brief's `template:`.
- Updated dependencies [98322e5]
- Updated dependencies [cd096ab]
- Updated dependencies [ed7a364]
- Updated dependencies [4a91cef]
- Updated dependencies [4db076c]
- Updated dependencies [321e1f4]
- Updated dependencies [3642f9a]
- Updated dependencies [a8b91a3]
- Updated dependencies [c0875cc]
- Updated dependencies [64a7b70]
  - @tyto/recipe@0.3.0
  - @tyto/core@0.42.0

## 0.15.0

### Minor Changes

- 97c8598: An action or a sink may register `apply` (TYTO-378, ADR 0170). `apply(request)` is handed one
  batch of at most 100 operations of the plan a person was shown (`APPLY_BATCH`), with the
  step's arguments, the plan's target and the plugin's section, and answers one
  `{ status, reason? }` per operation in the same order. A planned operation may carry the
  plugin's own `payload`, which now crosses the isolation boundary. `recipeRegistriesOf` gives
  such a verb `apply(plan)`: before any call it looks the verb up again and checks the kept plan
  against the writes the verb declares now, refusing the whole Apply with `E_RECIPE_APPLY`; it
  maps each answer onto the shown plan's row and stamps `appliedAt` from its own clock (the new
  `now` option); a batch with no readable answer is `failed` with `APPLY_NO_ANSWER` and every
  later batch `skipped`. **Breaking for plugins: the isolation protocol is 16**, so a plugin
  process on 15 is refused at `hello`; a plugin that registers `apply` writes
  `"engine": ">=0.15"`. The example recipe plugin's `example.mark` applies its plan into its
  private cache. `@tyto/command-line` changes only a test.

### Patch Changes

- Updated dependencies [6b193ff]
- Updated dependencies [fb529a1]
  - @tyto/recipe@0.2.0
  - @tyto/core@0.41.0

## 0.14.3

### Patch Changes

- Updated dependencies [6f4c86e]
- Updated dependencies [f658466]
- Updated dependencies [4a7c29d]
- Updated dependencies [8d081ec]
  - @tyto/core@0.40.0
  - @tyto/recipe@0.1.12

## 0.14.2

### Patch Changes

- Updated dependencies [d2ca2f1]
  - @tyto/core@0.39.0
  - @tyto/recipe@0.1.11

## 0.14.1

### Patch Changes

- Updated dependencies [b5d2c00]
  - @tyto/core@0.38.0
  - @tyto/recipe@0.1.10

## 0.14.0

### Minor Changes

- 7c650a4: A template says which of its files is missing (TYTO-502). `@tyto/core` adds
  `W_TEMPLATE_FILE_MISSING` to the closed list a template may report, naming the artwork, the
  format, the template and the path it asked `context.files` for. `@tyto/house-style` gains
  `requiredImage`, and the product banner reports a format whose `assets/bg-<format>.png` is
  missing instead of drawing it on plain paper in silence. The report carries the path, so the
  plugin RPC protocol is 15.

### Patch Changes

- Updated dependencies [6d363a3]
- Updated dependencies [7c650a4]
- Updated dependencies [d1cd8ba]
  - @tyto/core@0.37.0
  - @tyto/recipe@0.1.9

## 0.13.1

### Patch Changes

- Updated dependencies [e94aa55]
  - @tyto/core@0.36.1
  - @tyto/recipe@0.1.8

## 0.13.0

### Minor Changes

- 9bcb68b: `tyto gallery list | install | update` reads the curated index when neither `--index` nor `TYTO_GALLERY_INDEX` names one (TYTO-506, ADR 0162): `DEFAULT_GALLERY_INDEX`, a plain git location exported by `@tyto/plugin-api`. `--index` wins over the variable, and the variable over the default.
- 05c9f83: A template spaces its blocks by weight and keeps orphans off its text (ADR 0167, TYTO-516).
  `@tyto/template-kit` gains `spaceByWeight`, which shares the room between two edges out by
  weight so the gaps scale together and equal outer weights centre the blocks, and `settle`,
  which clears a paragraph's last line of one word with letter spacing and then a smaller size
  within the template's limits. What it cannot clear, `reportOrphan` reports as the new
  `W_TEMPLATE_ORPHAN` warning, which `@tyto/core` adds to the closed list a template may report.
  The report carries the word, so the plugin RPC protocol is 14.

### Patch Changes

- 9021b50: Rename shadowing local bindings without changing behavior and enforce the no-shadow lint rule.
- Updated dependencies [9021b50]
- Updated dependencies [93fb9c9]
- Updated dependencies [147eafa]
- Updated dependencies [05c9f83]
  - @tyto/core@0.36.0
  - @tyto/recipe@0.1.7

## 0.12.0

### Minor Changes

- 4168183: The gallery index (TYTO-503, ADR 0162). `parseGalleryIndex` reads `index.yaml`, tolerant per entry with ranged diagnostics; `galleryStatus` measures each entry against a folder's plugin files and lock (installed, update available, not installed, and whether its `engine` admits this Tyto); `sameRepository` compares two spellings of one git location. `addTemplateEntries`, `moveEntryRef` and `newPluginFileText` write a plugin file by splicing its own bytes, then refuse an edit that would change any entry it did not mean to.

### Patch Changes

- fc3bee5: Tests and comments stop naming the production templates as if they were built in (TYTO-436): a test's template name is invented or one of the pack's test templates, and a comment about a template in its own repository names the repository. No behaviour changes.
- Updated dependencies [fc3bee5]
- Updated dependencies [6881557]
- Updated dependencies [4168183]
  - @tyto/core@0.35.0
  - @tyto/recipe@0.1.6

## 0.11.0

### Minor Changes

- 503f924: An installed plugin's code template reads files from its own folder (TYTO-478, ADR 0062). `context.files.image` and `context.files.svg` answer what the host read from the template's folder inside the installed plugin, and a declared image value's default resolves against the same folder; `tyto render` and the desktop embed those bytes in the export. **Breaking for plugins: the protocol is 12** (ADR 0149 point 4), because a template's `build` now carries a fourth argument, `ShippedFiles`, which a guest on 11 refuses. A path out of the folder, an absolute one or a file the host did not read answers `undefined`, and the folder's reader skips a link that leads out of it.
- eca9871: A template knows an image's width and height (TYTO-481, ADR 0158). `AssetRef` gains an optional `size: { w, h }`, read by the host off the header of a brief's image, a plugin-served image or a file in the template's own folder, and absent when no header parsed. `imageHeight(asset, width, fallback)` in `@tyto/template-kit` sizes a frame to it, so a frame follows the picture without a proportion written on the slide. **Breaking for plugins: the protocol is 13** (ADR 0149 point 4), because a guest on 12 refuses a ref that carries `size`.

### Patch Changes

- Updated dependencies [503f924]
- Updated dependencies [6d431f6]
- Updated dependencies [eca9871]
- Updated dependencies [b7c5136]
- Updated dependencies [b40dea8]
- Updated dependencies [0164874]
- Updated dependencies [cd14464]
  - @tyto/core@0.34.0
  - @tyto/recipe@0.1.5

## 0.10.0

### Minor Changes

- f612e26: TYTO-462: a plugin file's configuration applies only to the template its entry fetched. When a project folder template, the built-in pack or another plugin wins the name, the entry configures nothing (its aliases do not load, the bare name renders with the winner's own defaults) and `W_PLUGIN_FILE_TEMPLATE_SHADOWED` says so at the entry's name in the file. In `@tyto/core`, a `TemplateRoot` may carry an `origin`, answered by the registry's `originOf`, and a `ConfiguredTemplate` may carry the `plugin` it was fetched from and its `range`. In `@tyto/plugin-api`, a `PluginFileTemplate` carries its `range`. `@tyto/io` tags each configured template with the plugin whose copy fetched it, and leaves out one no copy fetched.
- 096f80e: A plugin file's configuration may restrict its formats with `formats:` beside `brand:` (TYTO-475, ADR 0155 decision 6). A brief, a run's `--formats` or the Export dialog asking that configuration for another format gets `E_UNKNOWN_FORMAT` under the name the brief wrote, with a hint naming the configuration; a configuration without one takes its entry `default`'s. A format the template does not render, a list with nothing left, or a `brief.formats` default outside the restriction is the new `W_CONFIGURATION_FORMATS_INVALID`. The desktop's template list offers a restricted configuration only its formats.

### Patch Changes

- Updated dependencies [f612e26]
- Updated dependencies [096f80e]
  - @tyto/core@0.33.0
  - @tyto/recipe@0.1.4

## 0.9.0

### Minor Changes

- e7588e9: TYTO-440: a plugin file's configuration sets the brief's side under `brief:` (ADR 0151). `slots` fills a slot that does not repeat when the brief leaves it unset, `formats` says what renders when the brief lists none, `skeleton` keeps the text a new brief starts with, and `editor` sets a `max` per slot, tighter than the manifest's. The brief wins every one. `@tyto/plugin-api`'s `parsePluginFile` keeps the block with each part's range (`PluginFileConfiguration.brief` is now a `ConfigurationBrief`), and warns on a key that is not one of the four. `@tyto/core`'s `resolveTemplateConfigurations` checks it against the manifest once and hands it on as `TemplateSelection.brief`; `resolve` applies it. New warnings: `W_CONFIGURATION_BRIEF_INVALID` and `W_EDITOR_RULE_LOOSER` at the plugin file's line, `W_SLOT_OVER_CONFIGURED_LIMIT` at the brief's. Nothing crosses to a plugin's process, so the protocol is unchanged. The manual's Plugins page describes it in both editions.
- 4388575: TYTO-455 (ADR 0155): a plugin file's configuration picks its brand, and the brand kit carries the brand's accent. A configuration may write `brand:`; the template is then handed that brand's kit in `context.brand` instead of its manifest's — the configuration's own brand, else its entry `default`'s, else the manifest's. A brief cannot name a brand. `@tyto/core`'s `BrandKit` gains `colors?: { accent? }` (`BrandColors`, `brandColorsSchema`; closed and strict, a hex accent only), `TemplateSelection` and `ResolvedBrief` gain `brand`, `resolveTemplateConfigurations` takes optional `kitBrands`, and two warnings join: `W_CONFIGURATION_BRAND_INVALID` for a brand spelled against the manifest's rule, and `W_BRAND_KIT_MISSING` at the plugin file's line for a brand no installed kit offers (a manifest's brand with no kit stays silent). `@tyto/plugin-api`'s `parsePluginFile` keeps `brand` with its range. **The isolation protocol is 11**, because a kit with colours crosses in the strict template-call and `brand-kit` schemas: a plugin process on 10 is refused at `hello`, and this release is the breaking minor ADR 0149 point 4 requires. After it is published, the contract-update workflow (ADR 0154) opens the pull request that moves `tyto-template-tabela`, `tyto-template-concursos-abertos` and the plugin repositories onto it. `@tyto/house-style` adds `accentOf(kit, fallback)`, and the house's compositions (`simuladosDaSemana`, `oneImageTable`, `productBanner`) draw the kit's accent over their own; the built-in templates, azul's `agenda-semana` and `aprovados` included, do the same, with today's colour as the fallback, so every render without a kit is byte-identical. `tyto render` passes the installed kits' brands, so the CLI reports `W_BRAND_KIT_MISSING`; the desktop already draws a configuration's kit, and reports the warning in a later change. The manual's Plugins page describes it in both editions.

### Patch Changes

- Updated dependencies [c590e01]
- Updated dependencies [e7588e9]
- Updated dependencies [4388575]
- Updated dependencies [e2b72a7]
  - @tyto/core@0.32.0
  - @tyto/recipe@0.1.3

## 0.8.0

### Minor Changes

- a5912e7: TYTO-439: plugin files resolve configurations and aliases (ADR 0151, ADR 0153). A configuration in `~/.tyto/plugin-files/*.yaml` or a trusted workspace's `.tyto/plugin-files/*.yaml` is reached by its alias — `<template>-<configuration>` when the file writes none — and the entry's `default` by the template's own name; every other configuration starts from the `default`. `tyto render` and `tyto watch` render an alias as its template with that configuration's values, the template's defaults under them and a caller's over them. A fetched pack offers only the templates its files name. `@tyto/core` adds `resolveTemplateConfigurations`, the `TemplateConfigurations` a `resolve` and a job look a name up in first, `ResolvedBrief.configuration` and `values`, `TemplateRoot` (`loadTemplateRegistry` takes a root that offers only some names) and `E_TEMPLATE_ALIAS_TAKEN`; each value is checked once, in the file that wrote it. `@tyto/plugin-api` keeps a range per configuration value, adds `configuredTemplates`, and carries `values` in a template call: **the isolation protocol is 10**, so a plugin process on 9 is refused at `hello`, and a manifest whose `engine` asks for `^0.7` is refused by this release's engine check until its range moves. `@tyto/io` adds `pluginFileImages`, which reads an image path relative to its file and keeps it inside the workspace or `TYTO_HOME`, `SyncedFolder.files` and `InstalledPacks.owners`. `@tyto/pipeline`'s `JobPorts` takes `configurations`.

### Patch Changes

- Updated dependencies [a5912e7]
  - @tyto/core@0.31.0
  - @tyto/recipe@0.1.2

## 0.7.0

### Minor Changes

- 7115286: TYTO-432: the CLI fetches what the plugin files name (ADR 0151). `tyto plugin sync` reads `~/.tyto/plugin-files/*.yaml` and a trusted workspace's `.tyto/plugin-files/*.yaml`, fetches each source with the person's own `git` into `~/.tyto/cache/plugin-files/`, and pins the commit in `plugin-files.lock.json`; `--update` moves a branch, and nothing else does. `tyto render` runs the same sync without moving anything, so it reaches the network only for a copy that is missing, and loads each copy as an installed plugin. A source that cannot be reached loads the copy fetched before and says so. `tyto plugin clean` deletes the copies no lock names. `@tyto/plugin-api` gains the plugin-file parser and the lock's schema, `@tyto/io` the fetch, cache and lock adapters, and `@tyto/core` the `*_PLUGIN_FILE_*` diagnostic codes.

### Patch Changes

- Updated dependencies [7115286]
- Updated dependencies [46a0b89]
  - @tyto/core@0.30.0
  - @tyto/recipe@0.1.1

## 0.6.0

### Minor Changes

- a558c12: A source's `page` request carries `refresh: true` on a run without cache, so the source skips its private cache and fetches; an ordinary run carries no key. The isolation protocol moves to 9, so a plugin process on 8 is refused at `hello`. The desktop's recipe notebook hands the flag on when a run is asked to start fresh.

## 0.5.0

### Minor Changes

- d4a6939: TYTO-206 (ADR 0073): `settings.json` becomes a JSON-with-comments file the person owns. `plugin-api` gains the `configuration` extension point (`registerConfiguration`, `registry.configurations()`, `InProcessHost.configure`, `resolveSettings`), and the desktop app's four settings are declared through it by a built-in `desktop` plugin, under their existing names. Reading is tolerant one key at a time; a bad value costs that key alone and is a diagnostic with a range (`E_SETTINGS_SYNTAX`, `W_SETTING_UNKNOWN`, `W_SETTING_UNPREFIXED`, `W_SETTING_INVALID`, new in `core`). The app's screens edit the file in place, keeping comments and writing only keys that differ from their defaults, and never write a file that does not parse. The previous-version import accepts a commented `settings.json`.
- 7342c02: TYTO-207 (ADR 0074): every key the window answers now comes from one keybinding table. `@tyto/editor` gains a pure resolver (`parseKey`, `resolveKeybindings`, `keymapSetFor`, `windowBindingsOf`, `shownBindingsOf`) over six closed contexts, `vimMode` and `createEditor` take their vim set as an option, and `setKeymaps` swaps both modes' bindings in place. `plugin-api`'s `editor.keymap` gains an optional `when` and is consumed by the desktop for the first time. `core` gains six codes (`E_KEYBINDINGS_SYNTAX`, `W_KEYBINDING_UNKNOWN_COMMAND`, `W_KEYBINDING_INVALID_KEY`, `W_KEYBINDING_UNKNOWN_CONTEXT`, `W_KEYBINDING_DUPLICATE`, `W_KEYBINDING_LOCKED`). The desktop's `Mod-K` listener becomes a window dispatcher for global keys, registered once. No default key changes.
- 15997e9: TYTO-208 (ADR 0077): a twelfth extension point, `theme` — `{ id, label, kind, path }`, a data-only JSON colour theme inside the plugin's folder. `registerTheme` and `registry.themes()`; an isolated plugin may contribute one. `isThemeColor` (the colour grammar that also refuses CSS injection), `isThemePath` and `resolveThemeColors`, which fills every token a theme leaves out from the base theme of its kind.
- 3921252: TYTO-254 (ADR 0145): an installed plugin can declare a setting. `registerConfiguration` takes a `form` instead of a `schema` — a scalar of one type with JSON Schema's bounds, an enum, a `tyto-pattern/1` pattern, `format: 'uri'`, or a list of one scalar; no object, no secret — which the host converts with `settingSchemaOf` and validates like any setting, with the same ranged `W_SETTING_INVALID`. The `configuration` point crosses the isolation boundary as data; an isolated plugin that passes a Zod `schema` is refused by name and told to use `form`. The isolation protocol is 7: the host sends a plugin its settings in a `configure` message whenever its host is configured, `InProcessHost.configure` emits a new `configured` host event, and `host.config` in the plugin's process answers the newest. The CLI never reads the window's `settings.json`: an installed plugin's settings take their defaults there.
- cbbf6df: TYTO-272: the `members` rule of an object setting takes `schemaByName`, a schema per member name used instead of `schema` for that member, so one object can hold members with different bounds — a size per area where each area has its own largest size. A member its own schema refuses is still `W_SETTING_INVALID` at that value, and the others apply.
- 53e01c3: TYTO-280: a plugin can supply images and fonts (ADR 0117). `@tyto/plugin-api` has two new extension points, `asset-source` (URI schemes such as `drive:`) and `font-source` (families), each with a `fetch` an installed plugin answers from its own process; the call carries the plugin's own section of the project file, absent when the folder withheld it. `@tyto/io`'s `sourceCache` asks them once and keeps the answer in `TYTO_HOME/cache/sources/<plugin>/`, named by a hash, so the next render asks nothing; a restricted folder reads the cache and fetches nothing. `@tyto/core`'s `AssetResolver` gains an optional `explain`, and a source's failure is `E_ASSET_SOURCE_FAILED` or `W_FONT_SOURCE_FAILED`. `@tyto/fonts`' library gains `refresh()`, and `@tyto/pipeline`'s `loadResources` may ask for one more compile once a fetched face arrives.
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
- bf3fd0e: TYTO-304: a setting may say what each of its values does. `ConfigurationContribution` gains an
  optional `options: { value, description }[]`, and `entries` and `members` gain one each; they
  are help for the settings tab and never a rule, and an option the setting's own schema refuses
  makes the declaration throw. `outlineOf(declared)` reads every declared schema once with Zod's
  `z.toJSONSchema` and answers plain data — description, type in words, default as JSON and the
  accepted values — which is what the desktop sends to its settings tab (ADR 0092).
- 58f54d6: TYTO-370 (ADR 0134): an installed plugin can store and forget its own secrets. `host.credentials` is now a function with two methods: `host.credentials(key)` reads as before, `host.credentials.set(key, value)` stores, and `host.credentials.delete(key)` forgets and answers whether there was a value. Both need the same `credentials:<key>` permission, so an undeclared key is `E_PERMISSION`, in process and across the isolation boundary. A value is a non-empty string of at most 16 KiB in UTF-8 (`CREDENTIAL_VALUE_LIMIT_BYTES`); over it is the new `E_CREDENTIAL_TOO_LARGE` from `@tyto/core`. `HostCapabilities` gains optional `storeCredential` and `deleteCredential`; a host without them answers the new `E_CREDENTIAL_READ_ONLY`. The isolation protocol is 5. The desktop stores in the keychain, under the `plugin:<name>:<key>` account it already reads, lets a plugin's panel store and forget its own declared keys, and holds the plugins screen to the same 16 KiB. `tyto` stays read-only: a plugin's `set` or `delete` there is `E_CREDENTIAL_READ_ONLY`, naming the environment variable to set instead.
- 7a5f578: TYTO-371 (ADR 0138): a plugin gets a private cache and the open workspace's files through the host. `PluginHost` gains `host.cache` — `get(key)` answers `{ bytes, storedAt }` or `undefined`, `put(key, bytes | string)` answers `{ storedAt }`, `delete(key)` whether there was an entry, `list(prefix)` `{ key, storedAt, size }[]` — which needs no permission, and `host.workspace` — `read(path)` and `write(path, bytes | string)`, which resolves to `null` — behind the new `workspace:read` and `workspace:write` permissions. `HostCapabilities` gains six optional ports (`cacheGet`, `cachePut`, `cacheDelete`, `cacheList`, `workspaceRead`, `workspaceWrite`) and an optional `hostName`; `checkedCapabilities` refuses an undeclared access, a cache key that is empty or over 1 KiB (`PLUGIN_CACHE_KEY_LIMIT_BYTES`), an entry or file over 32 MiB (`PLUGIN_FILE_LIMIT_BYTES`), a path that leaves the folder lexically and a write into `.tyto/`. `@tyto/core` adds `E_PLUGIN_CACHE`, `E_WORKSPACE_FILE` and `E_WORKSPACE_FILE_RESTRICTED`. The isolation protocol is 6. No host implements the ports yet; until one does, both answer a refusal naming the host.
- a2b7fbd: TYTO-376 (ADR 0135), second half: a plugin can contribute recipe actions and sinks. A `recipe-verb` of kind `action` or `sink` is accepted now; it declares `writes`, the kinds of write its plans may hold, a subset of a new top-level `writes` in `tyto-plugin.json`, and is refused at load otherwise (a source or a transform declaring `writes` is refused too). Its `plan(request)` answers a `Plan` — `{ target, operations: [{ write, rowKey?, description }], count }`, new in `@tyto/recipe` with `checkPlan` and `PLAN_LIMITS` — and **nothing is written**: the plan rides the cell's result (`Cell.plan`, `VerbOutput.plan`), and the table passes through to the next cell. The host refuses a plan holding a write the verb did not declare, a `count` that is not the number of operations, a `rowKey` the table does not hold, or more than 10,000 operations, with the new `E_RECIPE_PLAN` from `@tyto/core`, placed at the verb. `tyto` loads an installed plugin that contributes them.
- 532221f: TYTO-376 (ADR 0135), first half: a plugin can contribute recipe verbs and derivations. `@tyto/plugin-api` has two new extension points, `recipe-verb` (a paged `source` or a `transform`, with its arguments declared as a small closed schema) and `recipe-derivation` (for `derive`), both named `<namespace>.<name>` in the one `namespace` a manifest now declares and owns alone; a second plugin claiming a loaded plugin's namespace is refused with `E_PLUGIN_NAMESPACE_TAKEN`, and an `action` or `sink` verb is refused until the second half. They cross to an installed plugin's process, and `recipeRegistriesOf(registry)` hands the recipe runner its verb and derivation registries. `@tyto/recipe` gains `checkTable`, `readArguments` and `pagedSource`, which loops a source page by page under provisional ceilings (8 MiB and 5,000 rows per page, 100,000 rows, 1,000 pages) and refuses a repeated cursor or a truncated page rather than answer a partial table; a plugin's derivation may be namespaced. `@tyto/core` gains `E_PLUGIN_NAMESPACE_TAKEN`, `E_RECIPE_TABLE`, `E_RECIPE_SOURCE` and `E_RECIPE_VERB`. `tyto` loads an installed plugin that contributes them.
- cfa70ff: TYTO-395 (ADR 0137): a recipe verb can read configuration from a JSON file beside the recipe, written `@./vocab.json#/kinds` (a JSON Pointer into the file) or `@./vocab.json` for the whole document. `@tyto/recipe` gains the optional `resolveData` port in `RunOptions` and `VerbContext` (passed on by `run`) and `readDataArgument`, which parses the reference, walks the pointer and checks the slice with the verb's Zod schema, reporting every refusal at the argument. `@tyto/io` gains `workspaceDataResolver`, which reads JSON with comments relative to the recipe's folder, confined to the workspace lexically and after `realpath`, refuses every file in a restricted workspace and caps a file at 1 MiB, and `readJsoncValue`. `@tyto/plugin-api` re-exports the `DataResolver` type. `@tyto/core` gains `E_RECIPE_DATA`, `E_RECIPE_DATA_RESTRICTED`, `E_RECIPE_DATA_SYNTAX` and `E_RECIPE_DATA_SHAPE`.
- e4ce1e8: TYTO-401 (ADR 0140): a recipe remembers applied rows between runs. `RunOptions` and `VerbContext` take an optional `state`, the `RecipeState` port (`read(store, keys)` and `write(store, puts, deletes)`), which `run` hands to the recipe it includes and `@tyto/plugin-api` names. `last <store> [by=<column>] [columns=a,b] [prefix=last_]` adds `last_<column>` for each stored column and `last_stored_at`, null for a row with no entry. `remember <store> columns=a,b [by=<column>] [when=…] [forget-when=…]` writes nothing during the run: its requests ride `RecipeRun.remembers`, and `stateToCommit(remembers, outcome)` returns what the host stores after an apply, dropping every row with an operation that did not apply and committing nothing for a preview. Both verbs fail with `E_RECIPE_STATE`, a new code in `@tyto/core`, where the host keeps no state.
- 4186112: TYTO-417 (ADR 0141): a plugin contributes vim mappings through a new `editor.vim` point, the seventeenth. `registerVim({ id, title?, mappings, ex? })` registers data only: each mapping binds `keys`, in an optional vim `context`, to an `operation` named by `@tyto/editor`, with optional `args`; each ex command runs a command id. It crosses an isolated plugin's boundary as data, and `registry.vim()` lists it. In `@tyto/editor`, `defineVimOperation(name, { kind: 'action' | 'operator', run })` names an operation and `setVimContributions(contributions, enabledIds)` maps the enabled contributions into the engine and unmaps the rest, per window and idempotently, so a switched-off key does what vim does by default again. A contribution that cannot be applied is left out whole with `E_VIM_CONTRIBUTION`, a new code in `@tyto/core`.
- 885d0f5: TYTO-423 (ADR 0144): a recipe brings back the rows it remembered. `RecipeState`, which `@tyto/plugin-api` names, requires `entries(store)`: every entry a store holds, empty for a store never written and `E_RECIPE_STATE` for one that cannot be read. `recipeStateStore` implements it. `recall <store> [by=<column>] [mark=<column>]` appends one row per stored key the table lacks, after the table's rows and sorted by key, with the key (and the `by=` column) set and every other column null; `mark=` adds a boolean column true on the recalled rows. A recalled key that is already another row's key under `by=` is refused, and a host without state fails as `last` does. An expiry is a recipe pattern (stamp, `age`, `rules`, `remember … forget-when=`), documented in the ADR.
- ffd4770: TYTO-428: every recipe verb call — `page`, `transform` and `plan` — carries `section`, the verb's own plugin's section of the folder's `.tyto/project.json`, absent when the folder has none or is restricted (ADR 0147). `recipeRegistriesOf(contributions, { sectionOf, limits, planLimits })` asks `sectionOf(plugin)` on every call and hands a verb only its own plugin's section; it takes an options object where it took two positional limits. `PluginRegistry.ownedRecipeVerbs()` lists each verb with its plugin. The isolation protocol is 8: a plugin process on 7 is refused at `hello`.
- 431bf23: TYTO-445: `@tyto/plugin-api/testing` runs a plugin the way the app runs it, inside a test. `testPlugin({ manifest, load })` checks the manifest's text as install does, activates the built entry over the real isolation protocol and `tryActivate`, resolves the settings it is handed, and answers either the diagnostics the app would refuse it with or a harness that runs recipes over its verbs with a fixed clock, its project section and in-memory secrets. It reads no folder and does not exercise the sandbox (ADR 0150).

### Patch Changes

- bdab5da: TYTO-396 (ADR 0136): three generic recipe verbs that carry a company's rules as configuration. `rules into=<columns> using=<table>` classifies each row by an ordered table of `{ when, set }` entries, where `when` is a `where` expression (`matches` included), the first entry a row satisfies decides, and an empty `when` is the default; the table is a data reference or JSON written inline at the end of the line. `compose <column>="<template>" [skip-empty] [required]` fills a text column from `{column|filter}` placeholders with the filters `slug`, `trim`, `upper` and `lower`. `collect <column> from=a,b,c [skip-empty]` gathers columns into a list column, the keys a row offers `join`. `@tyto/recipe` exports `parseTemplate`, `bindTemplate` and `TEMPLATE_FILTERS`; `@tyto/core` gains `E_RECIPE_RULES` and `E_RECIPE_TEMPLATE`.
- eb0694a: TYTO-397 (ADR 0136): three more generic recipe verbs driven by configuration. `extract <column> pattern=<pattern> [into=<columns>|into=<prefix>*]` writes one text column per named group of a `tyto-pattern/1` pattern, `null` where it does not match. `rewrite <column> into=<column> using=<list>` applies an ordered list of `{ pattern, replace }` steps, each to every match, where `replace` puts a named group back with `$<name>` and writes a dollar as `$$`. `urls into=<column> from=a,b host=<hosts> [first]` gathers the links on the hosts named from text and list cells, the first column before the second, cut at a Markdown or HTML wrapper and without a trailing full stop or comma, each once; `first` writes a link column with the first one. Patterns, lists and hosts may be data references. `@tyto/core` gains `E_RECIPE_REWRITE`.
- 7704e9c: TYTO-398 (ADR 0136): the generic recipe verb `nearest <prefix> within=<column> among="<where>" by=words(<column>) stopwords=<words> [min-length=<n>] bring=<columns>`. For each row it looks at the other rows of its group that the `among` expression keeps and chooses the only one, or the one sharing the most distinct words of the `by` column (lower case, without the stopwords and words shorter than `min-length`, two by default), the first in table order on a tie and none when no word is shared. What `bring` names is added as `<prefix>_<column>`; nothing is consumed. The stopwords are written inline or read from a data file.
- dded20c: TYTO-399 (ADR 0139): a recipe run reads time from an injected clock, and the generic verb `age`. `RunOptions` and `VerbContext` take an optional `clock` (`now()` and `offsetMinutes(at)`), the machine's clock and zone by default (`systemClock`), which `run` hands to the recipe it includes and no plugin receives. `age <column> format="dd-MM HH:mm,dd-MM" [year=infer-past] into=<column>` writes the hours since each cell's stamp, in whole minutes over 60, reading the stamp as wall-clock time in the clock's offset with the formats tried in order (tokens dd, MM, yyyy, HH, mm; one or two digits; no time is midnight). A format without yyyy needs `year=infer-past`, which takes the clock's year or the year before, whichever first reads no later than a day after now. An empty cell has no age; one no format reads has none either, counted by one `W_RECIPE_AGE_UNREAD` warning per step, a new code in `@tyto/core`.
- 320c0c7: TYTO-399 (ADR 0136): two generic recipe verbs and numeric comparison in `where`. `map <column> using=<table> [reverse] [also=<table>] into=<column>` translates a column by an object of text to text, compared without accents, case or surrounding blanks and written as the table spells it; `reverse` reads it from value to key (the first key in file order wins on a shared value), `also=` is consulted after it, and a value neither names maps to an empty cell. `path from=<column> to=<column> graph=<graph> avoid=<nodes> into=<column>` writes, as a list, the shortest walk through a graph of each node's arrows: empty when the row is already there, an empty cell when the graph does not join the two without an avoided node; a graph whose names fold to one is refused. The `where` grammar, and so `rules`, `join` and `nearest`, gains `<`, `<=`, `>` and `>=` against a number; a cell that is not a number drops the row.
- 3da246d: TYTO-418: the `editor.vim` test's example contribution maps surround's `s` in operator-pending
  mode, as the built-in does, instead of `ys` in normal mode, which the engine never reaches.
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
- Updated dependencies [719585d]
- Updated dependencies [5f98674]
- Updated dependencies [cfa70ff]
- Updated dependencies [bdab5da]
- Updated dependencies [eb0694a]
- Updated dependencies [7704e9c]
- Updated dependencies [dded20c]
- Updated dependencies [320c0c7]
- Updated dependencies [dd7563b]
- Updated dependencies [e4ce1e8]
- Updated dependencies [fdcfda9]
- Updated dependencies [4186112]
- Updated dependencies [885d0f5]
- Updated dependencies [3921252]
  - @tyto/core@0.29.0
  - @tyto/recipe@0.1.0

## 0.4.1

### Patch Changes

- Updated dependencies [b20fe47]
- Updated dependencies [7dad141]
- Updated dependencies [4532332]
  - @tyto/core@0.28.0

## 0.4.0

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
- 536046d: TYTO-48: the desktop runs installed, enabled plugins, each in a `utilityProcess` of its own, and
  activates them into every export's host, so an installed exporter's kind is offered by the export
  dialog (`export:kinds`) and exported from it (ADR 0044). `host.fetch` goes through `net.fetch`
  without following redirects; `host.credentials` reads only the keychain entry
  `plugin:<name>:<key>` through `safeStorage`, and answers `E_CREDENTIAL_MISSING` until the app
  has a screen to store one. A crashed plugin is shown as `crashed` on the plugins screen. The
  queue stays PNG-only by decision. `@tyto/plugin-api` gains `startInstalledPlugins`,
  `readInstalledPlugins`, `writeCrash` and `activateInstalled`, the loader both apps now share.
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
- b1b0745: TYTO-49: plugin panels (ADR 0045). A `panel` contribution names a page inside the plugin's
  folder (`entry`) and crosses from an isolated plugin as data. The desktop serves it as
  `tyto-plugin://<plugin>/<entry>`, confined to that folder and with no network, into an iframe
  with `sandbox="allow-scripts"` alone: it cannot read the window, the app's storage or the
  preload, and its frame stays on its own plugin's pages. It asks the host for `fetch` and
  `credentials` through a `postMessage` bridge checked against the plugin's permissions. It hears
  the open brief's text, which the plugins screen now states. It opens closed from the command bar,
  and the bottom dock lays its panels side by side. The template mode's sample brief resolves
  plugin directives.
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

- 525639b: TYTO-202: a template reports warnings beside its frame (ADR 0058). `TemplateContext` gains `report`, which takes one of a closed list of codes — the first is `W_TEMPLATE_OVERFLOW` — and `compile` writes the catalog's diagnostic with the artwork, the format and the range of the directive the artwork came from. An installed code template's reports cross back from its plugin's process beside the frame, as `ok({ frame, reports })`, checked against that list. `reportOverflow` in `@tyto/template-kit` reports content that runs past the page, and the weekly mock-exam agendas use it: a slide that runs off the grid now renders with a warning instead of being cut in silence. A context built by hand passes `reportNothing`.

### Patch Changes

- 8300c78: TYTO-214: a code template reads the files in its own folder through `context.files.image(path)`
  and `context.files.svg(path)` (ADR 0062). `TemplateContext` gains the required `files` field, and
  a context built by hand passes `noFiles`. `bundledTemplateSource` takes an optional
  `readFiles(directory)`; without it, a bundled template is handed no files, as before. An
  installed plugin's code template is handed `noFiles`.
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

## 0.3.9

### Patch Changes

- Updated dependencies [17ad960]
  - @tyto/core@0.26.0

## 0.3.8

### Patch Changes

- Updated dependencies [b587f0d]
  - @tyto/core@0.25.0

## 0.3.7

### Patch Changes

- Updated dependencies [8b24969]
  - @tyto/core@0.24.0

## 0.3.6

### Patch Changes

- Updated dependencies [80a03a8]
  - @tyto/core@0.23.0

## 0.3.5

### Patch Changes

- Updated dependencies [353c83d]
  - @tyto/core@0.22.2

## 0.3.4

### Patch Changes

- 91b6bc5: Dependency bumps in the prod group: `yaml` 2.9.0 → 2.9.1, `zod` 4.6.1 → 4.6.5, and
  `@codemirror/commands`, `@codemirror/state` and `@codemirror/view` to their latest patches.

  These are dependencies of what ships, so they get a patch and a line in the changelog rather
  than passing through unnamed. Written by hand because Dependabot cannot write a changeset — it
  has no idea this repository uses them — which is what makes every one of its PRs arrive red on
  `changeset status`. TYTO-155 is the card for fixing that properly.

- Updated dependencies [91b6bc5]
  - @tyto/core@0.22.1

## 0.3.3

### Patch Changes

- Updated dependencies [5309eb2]
  - @tyto/core@0.22.0

## 0.3.2

### Patch Changes

- Updated dependencies [ca8f122]
- Updated dependencies [2cea94a]
  - @tyto/core@0.21.1

## 0.3.1

### Patch Changes

- Updated dependencies [eb57af0]
  - @tyto/core@0.21.0

## 0.3.0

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
  - @tyto/core@0.20.0

## 0.2.7

### Patch Changes

- Updated dependencies [9b44b9d]
  - @tyto/core@0.19.0

## 0.2.6

### Patch Changes

- Updated dependencies [4519c36]
  - @tyto/core@0.18.0

## 0.2.5

### Patch Changes

- Updated dependencies [f0d3d25]
  - @tyto/core@0.17.0

## 0.2.4

### Patch Changes

- Updated dependencies [a40f4d9]
  - @tyto/core@0.16.0

## 0.2.3

### Patch Changes

- Updated dependencies [04c076c]
  - @tyto/core@0.15.0

## 0.2.2

### Patch Changes

- Updated dependencies [15dfa8b]
  - @tyto/core@0.14.1

## 0.2.1

### Patch Changes

- Updated dependencies [2f72340]
  - @tyto/core@0.14.0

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
