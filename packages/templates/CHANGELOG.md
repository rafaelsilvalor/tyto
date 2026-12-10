# @tyto/templates

## 1.3.24

### Patch Changes

- Updated dependencies [3fcc71a]
- Updated dependencies [68f5c3c]
  - @tyto/template-kit@0.31.0
  - @tyto/house-style@0.9.8

## 1.3.23

### Patch Changes

- Updated dependencies [637aaf1]
- Updated dependencies [db4460b]
- Updated dependencies [a2c0426]
- Updated dependencies [6ffb85d]
  - @tyto/template-kit@0.30.0
  - @tyto/core@0.62.0
  - @tyto/house-style@0.9.7

## 1.3.22

### Patch Changes

- Updated dependencies [d8500c5]
- Updated dependencies [a599b44]
- Updated dependencies [e4a8368]
- Updated dependencies [f2391aa]
- Updated dependencies [21cb2f9]
- Updated dependencies [59434d4]
- Updated dependencies [a43f1bc]
  - @tyto/template-kit@0.29.0
  - @tyto/house-style@0.9.6
  - @tyto/core@0.61.0

## 1.3.21

### Patch Changes

- Updated dependencies [1547808]
  - @tyto/template-kit@0.28.0
  - @tyto/house-style@0.9.5

## 1.3.20

### Patch Changes

- Updated dependencies [5021080]
  - @tyto/core@0.60.0
  - @tyto/house-style@0.9.4
  - @tyto/template-kit@0.27.1

## 1.3.19

### Patch Changes

- Updated dependencies [c9821b2]
- Updated dependencies [7c7172f]
- Updated dependencies [9eb8096]
- Updated dependencies [6a53068]
- Updated dependencies [6a53068]
- Updated dependencies [b9c843e]
- Updated dependencies [f100351]
- Updated dependencies [7d3eedd]
- Updated dependencies [f9bf98c]
- Updated dependencies [7c71fd9]
- Updated dependencies [920a37a]
- Updated dependencies [7201ccb]
- Updated dependencies [ece2dde]
- Updated dependencies [4a253f2]
  - @tyto/template-kit@0.27.0
  - @tyto/house-style@0.9.3

## 1.3.18

### Patch Changes

- Updated dependencies [962a159]
  - @tyto/template-kit@0.26.0
  - @tyto/house-style@0.9.2

## 1.3.17

### Patch Changes

- Updated dependencies [ae7f24b]
- Updated dependencies [ae7f24b]
  - @tyto/house-style@0.9.1
  - @tyto/template-kit@0.25.0

## 1.3.16

### Patch Changes

- Updated dependencies [a79a1d5]
  - @tyto/house-style@0.9.0

## 1.3.15

### Patch Changes

- Updated dependencies [43f4b29]
- Updated dependencies [337b8db]
  - @tyto/house-style@0.8.0
  - @tyto/template-kit@0.24.0

## 1.3.14

### Patch Changes

- Updated dependencies [75abad8]
  - @tyto/template-kit@0.23.1
  - @tyto/house-style@0.7.5

## 1.3.13

### Patch Changes

- Updated dependencies [fab7333]
  - @tyto/template-kit@0.23.0
  - @tyto/house-style@0.7.4

## 1.3.12

### Patch Changes

- Updated dependencies [7a62f1e]
  - @tyto/template-kit@0.22.0
  - @tyto/house-style@0.7.3

## 1.3.11

### Patch Changes

- Updated dependencies [0af3cbd]
- Updated dependencies [9276e0e]
  - @tyto/template-kit@0.21.0
  - @tyto/house-style@0.7.2

## 1.3.10

### Patch Changes

- Updated dependencies [1fad9ed]
  - @tyto/template-kit@0.20.0
  - @tyto/house-style@0.7.1

## 1.3.9

### Patch Changes

- Updated dependencies [5981718]
  - @tyto/core@0.59.0
  - @tyto/house-style@0.7.0
  - @tyto/template-kit@0.19.1

## 1.3.8

### Patch Changes

- Updated dependencies [f5a7aec]
- Updated dependencies [8264b41]
  - @tyto/template-kit@0.19.0
  - @tyto/core@0.58.0
  - @tyto/house-style@0.6.13

## 1.3.7

### Patch Changes

- Updated dependencies [4387c26]
- Updated dependencies [6df5351]
- Updated dependencies [3b06a14]
  - @tyto/core@0.57.0
  - @tyto/template-kit@0.18.0
  - @tyto/house-style@0.6.12

## 1.3.6

### Patch Changes

- Updated dependencies [88db95a]
  - @tyto/template-kit@0.17.0
  - @tyto/house-style@0.6.11

## 1.3.5

### Patch Changes

- Updated dependencies [94b7fa4]
- Updated dependencies [65053a6]
- Updated dependencies [6f162da]
- Updated dependencies [7adc40a]
  - @tyto/template-kit@0.16.0
  - @tyto/core@0.56.0
  - @tyto/house-style@0.6.10

## 1.3.4

### Patch Changes

- Updated dependencies [8fe6719]
  - @tyto/core@0.55.1
  - @tyto/house-style@0.6.9
  - @tyto/template-kit@0.15.1

## 1.3.3

### Patch Changes

- Updated dependencies [2df7157]
- Updated dependencies [2decc39]
  - @tyto/core@0.55.0
  - @tyto/template-kit@0.15.0
  - @tyto/house-style@0.6.8

## 1.3.2

### Patch Changes

- Updated dependencies [f7eda34]
  - @tyto/template-kit@0.14.0
  - @tyto/house-style@0.6.7

## 1.3.1

### Patch Changes

- Updated dependencies [033e2d2]
  - @tyto/template-kit@0.13.1
  - @tyto/house-style@0.6.6

## 1.3.0

### Minor Changes

- 6465865: An image slot may declare `external` art, painted in another program at a size per format
  (ADR 0220). Until its file exists the brief still renders: `W_EXTERNAL_ART_MISSING`, and an
  outlined box where the art goes. `full` art that does not keep a format's proportion is
  `E_EXTERNAL_ART_ASPECT`. The pack ships `arte-teste`, a test template with one of each kind.

### Patch Changes

- 833e7ec: `compile(..., { guide: true })` builds the guide for art painted outside Tyto (ADR 0220): every
  external slot left empty, an outlined area named by its slot for each node a text or picture
  slot produced, each frame's new optional `guide` cutting its top-level nodes into the `texto`,
  `areas`, `arte` and `decoracao` layers, and one empty canvas per `inline` slot. `parseScene`
  refuses a guide that does not cut its frame exactly. Without `guide` a Scene is what it was.
  `compileTemplate` takes the same `guide` option, and `arte-teste` pins its guide Scene.
- Updated dependencies [833e7ec]
- Updated dependencies [7e43e5c]
- Updated dependencies [6465865]
- Updated dependencies [cfd96ff]
- Updated dependencies [6f50dd3]
- Updated dependencies [0f19f1f]
- Updated dependencies [b3aa927]
  - @tyto/core@0.54.0
  - @tyto/template-kit@0.13.0
  - @tyto/house-style@0.6.5

## 1.2.26

### Patch Changes

- Updated dependencies [c3fc939]
- Updated dependencies [5f0d18c]
- Updated dependencies [912e97e]
  - @tyto/core@0.53.0
  - @tyto/house-style@0.6.4
  - @tyto/template-kit@0.12.9

## 1.2.25

### Patch Changes

- Updated dependencies [48cca9b]
  - @tyto/core@0.52.0
  - @tyto/house-style@0.6.3
  - @tyto/template-kit@0.12.8

## 1.2.24

### Patch Changes

- Updated dependencies [0057d72]
  - @tyto/core@0.51.2
  - @tyto/house-style@0.6.2
  - @tyto/template-kit@0.12.7

## 1.2.23

### Patch Changes

- Updated dependencies [99e90f3]
  - @tyto/core@0.51.1
  - @tyto/house-style@0.6.1
  - @tyto/template-kit@0.12.6

## 1.2.22

### Patch Changes

- Updated dependencies [a73ab4e]
- Updated dependencies [1134d6e]
  - @tyto/core@0.51.0
  - @tyto/house-style@0.6.0
  - @tyto/template-kit@0.12.5

## 1.2.21

### Patch Changes

- Updated dependencies [fb4d987]
  - @tyto/core@0.50.0
  - @tyto/house-style@0.5.16
  - @tyto/template-kit@0.12.4

## 1.2.20

### Patch Changes

- @tyto/template-kit@0.12.3
  - @tyto/house-style@0.5.15

## 1.2.19

### Patch Changes

- Updated dependencies [560d12e]
- Updated dependencies [2d49c56]
  - @tyto/core@0.49.0
  - @tyto/house-style@0.5.14
  - @tyto/template-kit@0.12.2

## 1.2.18

### Patch Changes

- Updated dependencies [7ddffdd]
- Updated dependencies [5bb9f91]
- Updated dependencies [4c9efc2]
- Updated dependencies [5def566]
  - @tyto/core@0.48.0
  - @tyto/template-kit@0.12.1
  - @tyto/house-style@0.5.13

## 1.2.17

### Patch Changes

- Updated dependencies [d52b7b7]
- Updated dependencies [052247d]
  - @tyto/core@0.47.0
  - @tyto/template-kit@0.12.0
  - @tyto/house-style@0.5.12

## 1.2.16

### Patch Changes

- Updated dependencies [a232861]
- Updated dependencies [54bbebf]
- Updated dependencies [85f200f]
- Updated dependencies [917636f]
  - @tyto/core@0.46.0
  - @tyto/house-style@0.5.11
  - @tyto/template-kit@0.11.9

## 1.2.15

### Patch Changes

- Updated dependencies [46a013d]
- Updated dependencies [d700cf3]
- Updated dependencies [ef76145]
- Updated dependencies [1fae4a5]
- Updated dependencies [30bb335]
- Updated dependencies [399281d]
- Updated dependencies [ca2bc10]
  - @tyto/core@0.45.0
  - @tyto/house-style@0.5.10
  - @tyto/template-kit@0.11.8

## 1.2.14

### Patch Changes

- Updated dependencies [9aa8b41]
- Updated dependencies [68a241a]
- Updated dependencies [fe22e84]
- Updated dependencies [0ed9eba]
  - @tyto/core@0.44.0
  - @tyto/house-style@0.5.9
  - @tyto/template-kit@0.11.7

## 1.2.13

### Patch Changes

- Updated dependencies [4cae56d]
- Updated dependencies [94c593c]
  - @tyto/core@0.43.1
  - @tyto/house-style@0.5.8
  - @tyto/template-kit@0.11.6

## 1.2.12

### Patch Changes

- @tyto/template-kit@0.11.5
  - @tyto/house-style@0.5.7

## 1.2.11

### Patch Changes

- Updated dependencies [7345ac7]
  - @tyto/core@0.43.0
  - @tyto/house-style@0.5.6
  - @tyto/template-kit@0.11.4

## 1.2.10

### Patch Changes

- Updated dependencies [cd096ab]
- Updated dependencies [ed7a364]
- Updated dependencies [4a91cef]
- Updated dependencies [4db076c]
- Updated dependencies [c0875cc]
- Updated dependencies [64a7b70]
  - @tyto/core@0.42.0
  - @tyto/house-style@0.5.5
  - @tyto/template-kit@0.11.3

## 1.2.9

### Patch Changes

- Updated dependencies [6b193ff]
- Updated dependencies [fb529a1]
  - @tyto/core@0.41.0
  - @tyto/house-style@0.5.4
  - @tyto/template-kit@0.11.2

## 1.2.8

### Patch Changes

- Updated dependencies [6f4c86e]
- Updated dependencies [f658466]
- Updated dependencies [4a7c29d]
- Updated dependencies [8d081ec]
  - @tyto/core@0.40.0
  - @tyto/house-style@0.5.3
  - @tyto/template-kit@0.11.1

## 1.2.7

### Patch Changes

- Updated dependencies [d2ca2f1]
  - @tyto/core@0.39.0
  - @tyto/template-kit@0.11.0
  - @tyto/house-style@0.5.2

## 1.2.6

### Patch Changes

- Updated dependencies [b5d2c00]
- Updated dependencies [2bc82e0]
  - @tyto/core@0.38.0
  - @tyto/template-kit@0.10.1
  - @tyto/house-style@0.5.1

## 1.2.5

### Patch Changes

- Updated dependencies [6d363a3]
- Updated dependencies [7c650a4]
- Updated dependencies [d1cd8ba]
  - @tyto/core@0.37.0
  - @tyto/house-style@0.5.0
  - @tyto/template-kit@0.10.0

## 1.2.4

### Patch Changes

- Updated dependencies [28dc351]
- Updated dependencies [cd5d279]
  - @tyto/template-kit@0.9.0
  - @tyto/house-style@0.4.5

## 1.2.3

### Patch Changes

- Updated dependencies [577052d]
  - @tyto/template-kit@0.8.0
  - @tyto/house-style@0.4.4

## 1.2.2

### Patch Changes

- Updated dependencies [e94aa55]
  - @tyto/core@0.36.1
  - @tyto/template-kit@0.7.1
  - @tyto/house-style@0.4.3

## 1.2.1

### Patch Changes

- Updated dependencies [9021b50]
- Updated dependencies [93fb9c9]
- Updated dependencies [147eafa]
- Updated dependencies [05c9f83]
  - @tyto/core@0.36.0
  - @tyto/template-kit@0.7.0
  - @tyto/house-style@0.4.2

## 1.2.0

### Minor Changes

- fc3bee5: `banner-roxo` leaves the built-in pack (TYTO-436): the house's product banner lives in its own repository, `tyto-template-banner`, and reaches a machine through a plugin file (ADR 0151). In its place the pack ships `banner-teste`, a test code template drawn by the same `productBanner` from `@tyto/house-style` over invented flat backgrounds, so the tests of a template that is code, reads its own folder and measures its text keep a target. `BUILT_IN_TEMPLATE_NAMES` and `BUILT_IN_TEMPLATE_BUILDS` list `banner-teste`, `carrossel-lista` and `promo-curso`.

### Patch Changes

- Updated dependencies [fc3bee5]
- Updated dependencies [04233fc]
- Updated dependencies [6881557]
- Updated dependencies [4168183]
  - @tyto/core@0.35.0
  - @tyto/house-style@0.4.1
  - @tyto/template-kit@0.6.0

## 1.1.0

### Minor Changes

- d7c61ea: The production templates leave the built-in pack (TYTO-436): `agenda-semana`, `aprovados`, `simulados-semana-roxo`, `simulados-semana-ocre`, `simulados-semana-vinho` and `tabela-roxo` are gone, with the `_azul` brand module only the first two drew. Each lives in its own repository and reaches a machine through a plugin file (ADR 0151), and with the built-ins out of the way the plugin file's aliases `tabela-roxo` and `simulados-semana-roxo`, `-ocre` and `-vinho` load, and `agenda-semana` and `aprovados` are no longer shadowed. `BUILT_IN_TEMPLATE_NAMES` and `BUILT_IN_TEMPLATE_BUILDS` list what stays: `banner-roxo`, `carrossel-lista` and `promo-curso`.

### Patch Changes

- Updated dependencies [a14d306]
- Updated dependencies [503f924]
- Updated dependencies [6d431f6]
- Updated dependencies [eca9871]
- Updated dependencies [b7c5136]
- Updated dependencies [b40dea8]
- Updated dependencies [0164874]
- Updated dependencies [cd14464]
  - @tyto/house-style@0.4.0
  - @tyto/core@0.34.0
  - @tyto/template-kit@0.5.0

## 1.0.7

### Patch Changes

- Updated dependencies [f612e26]
- Updated dependencies [096f80e]
  - @tyto/core@0.33.0
  - @tyto/house-style@0.3.1
  - @tyto/template-kit@0.4.3

## 1.0.6

### Patch Changes

- 4388575: TYTO-455 (ADR 0155): a plugin file's configuration picks its brand, and the brand kit carries the brand's accent. A configuration may write `brand:`; the template is then handed that brand's kit in `context.brand` instead of its manifest's — the configuration's own brand, else its entry `default`'s, else the manifest's. A brief cannot name a brand. `@tyto/core`'s `BrandKit` gains `colors?: { accent? }` (`BrandColors`, `brandColorsSchema`; closed and strict, a hex accent only), `TemplateSelection` and `ResolvedBrief` gain `brand`, `resolveTemplateConfigurations` takes optional `kitBrands`, and two warnings join: `W_CONFIGURATION_BRAND_INVALID` for a brand spelled against the manifest's rule, and `W_BRAND_KIT_MISSING` at the plugin file's line for a brand no installed kit offers (a manifest's brand with no kit stays silent). `@tyto/plugin-api`'s `parsePluginFile` keeps `brand` with its range. **The isolation protocol is 11**, because a kit with colours crosses in the strict template-call and `brand-kit` schemas: a plugin process on 10 is refused at `hello`, and this release is the breaking minor ADR 0149 point 4 requires. After it is published, the contract-update workflow (ADR 0154) opens the pull request that moves `tyto-template-tabela`, `tyto-template-concursos-abertos` and the plugin repositories onto it. `@tyto/house-style` adds `accentOf(kit, fallback)`, and the house's compositions (`simuladosDaSemana`, `oneImageTable`, `productBanner`) draw the kit's accent over their own; the built-in templates, azul's `agenda-semana` and `aprovados` included, do the same, with today's colour as the fallback, so every render without a kit is byte-identical. `tyto render` passes the installed kits' brands, so the CLI reports `W_BRAND_KIT_MISSING`; the desktop already draws a configuration's kit, and reports the warning in a later change. The manual's Plugins page describes it in both editions.
- Updated dependencies [c590e01]
- Updated dependencies [e7588e9]
- Updated dependencies [4388575]
- Updated dependencies [e2b72a7]
  - @tyto/core@0.32.0
  - @tyto/house-style@0.3.0
  - @tyto/template-kit@0.4.2

## 1.0.5

### Patch Changes

- Updated dependencies [a5912e7]
  - @tyto/core@0.31.0
  - @tyto/house-style@0.2.1
  - @tyto/template-kit@0.4.1

## 1.0.4

### Patch Changes

- 46a0b89: TYTO-438: a template's manifest may declare what a configuration can change in it, under `values` — each a `color`, `length`, `number`, `face` or `image`, with its default and, for a length or a number, its limits (ADR 0153). `compile` hands the template the resolved values as `context.values`, the defaults overlaid by `CompileOptions.values`, and a supplied value the template did not declare, of the wrong kind or outside its limits is a warning at its range (`W_TEMPLATE_VALUE_UNKNOWN`, `W_TEMPLATE_VALUE_INVALID`) while the default stands. A template reads them with `numberValue`, `colorValue`, `faceValue` and `imageValue` from `@tyto/core/template`. `compileTemplate` in `@tyto/template-kit/testing` takes `values`. The house's one-image table reads its title gap, title and body size limits, optical drop and colours this way (`TABLE_VALUE_DEFAULTS`), and the built-in `tabela-roxo` declares them, drawing the same bytes when nothing is configured. Nothing reads a plugin file's configuration yet (TYTO-439), and values do not cross to a template in a plugin's process yet.
- Updated dependencies [7115286]
- Updated dependencies [46a0b89]
  - @tyto/core@0.30.0
  - @tyto/template-kit@0.4.0
  - @tyto/house-style@0.2.0

## 1.0.3

### Patch Changes

- 8ece763: TYTO-431: the house's tokens, presets and shared parts — the table, the agenda composition, the seal, the brands, the line breaks — leave the `_casa` folder of `@tyto/templates` for a pure package of their own, `@tyto/house-style` (ADR 0151). It is published with the plugin contract as `@rafaelsilvalor/tyto-house-style`, after `@tyto/template-kit`, so a template in its own repository can depend on it by version. The table's tokens are the subpath `@tyto/house-style/table-tokens`. The built-in templates import it by name and render the same bytes.
- Updated dependencies [dfbadc7]
- Updated dependencies [8ece763]
  - @tyto/template-kit@0.3.0
  - @tyto/house-style@0.1.0

## 1.0.2

### Patch Changes

- 0f5ad72: TYTO-427: in `tabela-roxo` the table stands a fixed 20 px under the title, whatever its size; the room a short table leaves now goes to the foot instead of half of it opening between the title and the table. Every cell's words are centred by eye, lowered by 0.15 em, so the header's capitals and the body's numbers no longer sit 5 px above the middle of their cells.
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
  - @tyto/template-kit@0.2.2

## 1.0.1

### Patch Changes

- Updated dependencies [b20fe47]
- Updated dependencies [7dad141]
- Updated dependencies [4532332]
  - @tyto/core@0.28.0
  - @tyto/template-kit@0.2.1

## 1.0.0

### Major Changes

- bacf1c5: TYTO-190: `aprovados` 3.0.0 runs across several slides. Each `::lamina` is one slide and holds its specialties and `rank | name` rows; the title block (imagem, chamada, subtitulo, titulo) is drawn on the first slide only, and the arrow on every slide but the last. **Briefs must be edited**: `::lista` becomes `::lamina`, and an old `::lista` is reported as `E_UNKNOWN_SLOT`. One `::lamina` with the old list renders the same pixels as 2.0.0.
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

### Minor Changes

- 35c8732: TYTO-210: a new template, `banner-roxo`, and three new formats in the built-in pack: `banner` (1200 × 628), `banner-1x1` (600 × 600) and `banner-345x146` (345 × 146), all of kind `banner`. The template draws roxo's product banner: write only `::titulo`, for example `Prefeitura Municipal de São Bento do Vale Alto **(VA)**`, and each format draws its own fixed background from the template's folder with the text centred where the reference draws it. The template chooses the line breaks: the largest size that fits, balanced lines, a group in parentheses never split or alone on a line, and no line ending on `de`, `do` or `e` when a better break exists. A text too long for the smallest size is drawn at that size and reported as `W_TEMPLATE_OVERFLOW`. `tabela-roxo` now also keeps a multi-word qualifier in parentheses whole after a number.
- 37fd201: TYTO-230: a brand kit's logo may be toned layers — `{ box, layers: [{ tone, d, fillRule }] }`, with `tone` `primary` or `secondary` and still no colour — as well as one `MarkShape`, which keeps working as all `primary`; and a kit may carry a `wordmark` under the same rules (ADR 0066). A mark's paths together are bounded by `MARK_PATH_LIMIT`, and a toned mark has at most `MARK_LAYER_LIMIT` (16) layers. The isolation protocol is now version 4. The built-in templates map each tone to a colour of their own, and `banner-roxo` draws the kit's wordmark in its square format; without a kit their output is unchanged.
- 3574889: TYTO-225: the built-in templates no longer carry a brand's logo or signature. Each draws its brand kit's (ADR 0063) and, where no kit supplies one, a placeholder in the same box and style: an invented rounded mark for the logo and `@assinatura` for the signature (ADR 0065). The three `banner-roxo` backgrounds lose the logo painted into them, and the banner draws the kit's logo, or the placeholder, where it stood. The drawn nodes are named `logo` and `signature`.
- bf7c79a: TYTO-224: the built-in brands and templates are renamed by colour. The brand ids are `azul`, `roxo`, `ocre` and `vinho`; the templates are `simulados-semana-roxo`, `simulados-semana-ocre`, `simulados-semana-vinho`, `tabela-roxo` and `banner-roxo`, and `agenda-semana` and `aprovados` keep their names. A brief naming a template by its previous name must use the new one. Every template draws the same bytes as before for the same brief; the examples of `aprovados`, `banner-roxo`, `simulados-semana-vinho` and `tabela-roxo` now carry invented copy of the same shape. `@tyto/core`'s message for a malformed `brand` gives `azul` as its example.
- eaf6ece: TYTO-195: a template's manifest can name its brand (`brand: azul`), lower case letters, digits and single hyphens (ADR 0052). It is optional, so existing manifests still load. The built-in templates name theirs: `agenda-semana` and `aprovados` are `azul`, `carrossel-lista` and `promo-curso` are `tyto-demo`. No brief changes and no render changes.
- 3fab91f: TYTO-185: add the configurable components `pillTable` (a table read out of one slot) and `titleBlock` (a centred column of optional picture, words and rule), the `bandedPage` arrangement, and `mark`, `textBlock`, `grownTextBlock` and the brief-row readers (`lines`, `fields`, `rowGroups`). Add the `aprovados` template, the azul approved list, built only from those and the brand module. `agenda-semana` now composes the azul brand module (`templates/_azul/`) and renders the same pixels, except that the footer arrow is no longer drawn on the last slide: it announces a next slide, and the last one has none.
- e35546e: TYTO-201: an optional `selo` slot on `agenda-semana` (4.2.0), `aprovados` (4.2.0), `simulados-semana-ocre` and `simulados-semana-vinho` (1.1.0) — an art 1080 × 140 glued to the foot of the last grid slide, never on a story. With it the page above shrinks by 140: the middle centres above the seal and the footer stands on it. Write `selo: ./selo.png` in the frontmatter. The kit gains `sealed`, and `selo` joins the standard slot vocabulary as a reserved `image` name.
- b02313b: TYTO-200: three new templates, `simulados-semana-roxo`, `simulados-semana-ocre` and `simulados-semana-vinho` — the weekly mock-exam agenda of roxo (stories only), ocre and vinho, one composition in three accents. Each `::lamina` is one slide: `Domingo 26/10 | Aplicação às 08h30 & correção às 14h` starts a day and every line with no `|` under it is one of its exams. The title is on every slide; the call to comment is on the last grid only, in the brief's optional `::chamada` or in the house's line. Rows are 700 px wide, or as wide as the slide's longest exam up to 856; the owl and the sign-off stand on a 112 px gutter. `pillTable` gains a group `caption`, the band under a heading drawn from the heading line's second field.
- 441b545: TYTO-157: the built-in templates use the standard slot vocabulary (`docs/slot-vocabulary.md`). **Briefs written against the previous versions must be edited**: `promo-curso` 2.0.0 renames `cor` to `tom`; `carrossel-lista` 2.0.0 renames `item` to `lamina`; `agenda-semana` 3.0.0 renames `ilustracao` to `imagem` and `slide` to `lamina`; `aprovados` 2.0.0 renames `emblema` to `imagem`. An old name is reported as `E_UNKNOWN_SLOT` on its line. The pixels are unchanged; exported files and SVG element ids of the two carousel templates are now named `lamina-N` instead of `item-N` and `slide-N`.
- 98d432e: TYTO-218: a new template, `tabela-roxo`. It draws roxo's title over a whole table in one 1080 × 1350 image. Write `::titulo`, then `::tabela`: the first line is the header (`Concurso | Banca | Vagas | Salário`) and fixes the column count, each later `a | b | c` line is a row, and a line with no `|` is a band across the table. The template measures to decide column widths, line breaks, the body size and the title size. It never splits a value such as `R$ 33.820,39`, breaks a range `R$ X a R$ Y` between its two values, and reports `W_TEMPLATE_OVERFLOW` when the table does not fit even at its 16 px floor. The accent is roxo's registered `#5900a6`, the agenda's.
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
- 8ff5137: TYTO-237: the `agenda-semana` and `simulados-semana-ocre` examples carry invented copy of the same shape in their last lines that still quoted real names. Every template draws the same bytes as before for the same brief; only those two examples' renders change.
- 861bf8b: `simulados-semana-roxo` 1.0.1, `-ocre` and `-vinho` 1.1.1: the owl and the sign-off now start on the middle's left edge, with the title, the days, the band and the call to comment, instead of on the 112 px gutter. No brief changes.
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
- Updated dependencies [3fab91f]
- Updated dependencies [cd25d2d]
- Updated dependencies [5c0611f]
- Updated dependencies [82927c8]
- Updated dependencies [a69f493]
- Updated dependencies [64c75bb]
- Updated dependencies [091e2a2]
- Updated dependencies [e35546e]
- Updated dependencies [b02313b]
- Updated dependencies [7659e7e]
- Updated dependencies [525639b]
  - @tyto/core@0.27.0
  - @tyto/template-kit@0.2.0

## 0.6.0

### Minor Changes

- b749c43: TYTO-184: in `agenda-semana`, a session title or professor too long for one line wraps onto the next
  and the pill grows to hold it, as the published artwork does, instead of shrinking. The date pill
  grows with it, and the sessions below move down. A title that fits keeps the published 86 px pill.
  Where nothing can measure the text, the pill keeps its single-line height and a long line shrinks,
  as before.

### Patch Changes

- 17ad960: TYTO-162: a template can ask how big a text node will be before it places it (ADR 0038).

  `TemplateContext.measure(node)` returns the `TextMeasurement` — lines, width, height — that
  `compile` will lay the node out at, from the same `measureText` over the same faces, or
  `undefined` when nothing can measure. `measureNothing` is the answer for a context with no faces.
  `measureText` accepts a node without an id (`MeasurableText`), so a template measures the draft it
  is about to place.

  **Breaking for anyone who builds a `TemplateContext` by hand**: `measure` is now required.

- Updated dependencies [17ad960]
  - @tyto/core@0.26.0
  - @tyto/template-kit@0.1.4

## 0.5.0

### Minor Changes

- 8092940: TYTO-173: `agenda-semana` puts several disciplines on one slide, as the published carousel does.

  **Breaking for a brief written against 1.0.0 of the template.** The repeatable slot is now `slide`,
  not `disciplina`: one occurrence is one slide, and inside it a line with no `|` starts a discipline
  and every `date | title | professor` line under it is one of its sessions. The template renders in
  a new `retrato` format (1080×1350, Instagram's 4:5 post), added to the pack's `formats.yaml`; it
  no longer declares `feed` or `story`.

  The slide is three bands: the owl pinned to the top, the handle and arrow to the bottom, the cover
  under the owl on the first slide only, and the disciplines centred in what is left. The date pill
  sits on the left end of the grey pill instead of beside it, sessions are 4 px apart, and a title
  too long for its pill is drawn smaller (`overflow: 'shrink'`) instead of reported. The owl and the
  arrow are the brand files' geometry, with the colour still the template's.

  **`tyto render` now measures text.** The CLI hands `compile` the bundled faces, as the desktop
  preview already did. Before this, a `shrink` reached `export-html` as `W_EXPORT_APPROXIMATED`
  and was clipped, line breaks were left to the exporter, and `W_TEXT_OVERFLOW` was never raised.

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

### Patch Changes

- Updated dependencies [b587f0d]
  - @tyto/core@0.25.0
  - @tyto/template-kit@0.1.3

## 0.4.1

### Patch Changes

- Updated dependencies [8b24969]
  - @tyto/core@0.24.0
  - @tyto/template-kit@0.1.2

## 0.4.0

### Minor Changes

- d3587dd: TYTO-167 — the first production template written in TypeScript, and the first entry in
  `BUILT_IN_TEMPLATE_BUILDS`, which TYTO-166 shipped empty. `agenda-semana` draws the azul
  week's agenda as a carousel: a cover on the first slide, one discipline per slide, and as many
  session rows as the brief wrote.

  **It was picked as a hard case.** 27 drawable nodes in a slide against an 8-tag high-water mark
  in the markup pack, and 20 of the 27 are four copies of one five-node row. Three open cards are
  routed around rather than closed: stacking is `stack()` and not TYTO-161, repetition is `.map()`
  and not TYTO-163, and "first slide only" is `context.artwork.index === 0` and not TYTO-164. All
  three stay real for the markup route.

  **The three layers held, and a `Block` bought more than stacking.** `template.ts` is composition
  and nothing else; the numbers are in `tokens.ts` and the shapes in `parts.ts`. The unplanned win
  is that a block carrying its own height lets the template _place itself_: the body is centred in
  the room between the owl and the handle, computed from the stack's measured height, so a slide
  with one session and a slide with four are both balanced. A markup group has no size to read
  back, so that layout is not available on the other route at all.

  **Both numbers come from the brief, and one of them costs a convention.** A manifest may declare
  one repeatable slot and its occurrences become artworks, so the repeat is spent on "a slide per
  discipline" and the rows inside a slide have nothing left to repeat with. The sessions are read
  out of the occurrence's own lines instead — first line the discipline, each line after it
  `date | title | professor`. It works today and it asks a brief's author to learn a separator the
  language does not enforce; the split refuses to cut inside `**bold**` or a mark, where a bar is
  somebody meaning something else.

  **The wall is made to announce itself.** The grey pill's height is fixed, because a template
  cannot measure text: `build` decides every coordinate before `layoutText` runs. The choice this
  template makes is to state the text box's `h` as well as its `w`, so a title too long for the
  pill is a `W_TEXT_OVERFLOW` naming the `disciplina` directive — instead of an absent `h`, which
  means "as large as the content needs" and wraps the title silently out of the shape around it.
  TYTO-162 removes the wall; until then the only fix is a shorter title, and the author is told.

  And there is no second guard: `max` counts **occurrences** on a repeatable slot, not characters,
  so the manifest can cap how many slides a week has and cannot cap one line inside a slide.

  **A wrong render that no test caught, found by looking at one.** A path vector's `size` is its
  viewport — `export-html` writes it as the `viewBox` — so it has to be the box the `d` was drawn
  in, with the appearing size coming from `transform: { scaleX, scaleY }`. Passing the drawn size
  clips the geometry to a fraction of itself in both exporters with no diagnostic anywhere. It is
  now a paragraph in `docs/template-conventions.md` and two assertions.

  **Measured.** 20 tests in `@tyto/templates` and 37 in `@tyto/contract-test`, the latter with the
  bundled faces so the overflow claims are about text that was actually measured. Three
  perturbations, to prove the suites hold the three promises: dropping the stated box height
  reddened **1 of 37** and nothing in the unit suite, drawing the cover on every slide reddened
  **2 of 20**, and sizing a mark at its drawn size reddened **2 of 20**. `pnpm check`: 70 of 70
  tasks, 0 cached.

  **Two things the assets are not.** The owl and the arrow are geometry written for this card, not
  lifted from the brand files, which are not in this repository — swapping them in is changing `d`
  and `box` on two constants, and no call site names a coordinate. The calendar illustration is an
  optional `image` slot the example brief does not fill, so the cover ships with its words and no
  picture.

  `tyto template check` still reads `manifest.yaml` and `template.html`, so it reports a read
  failure for this folder and the pack's acceptance test routes around it. TYTO-170.

### Patch Changes

- Updated dependencies [80a03a8]
  - @tyto/core@0.23.0
  - @tyto/template-kit@0.1.1

## 0.3.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [353c83d]
  - @tyto/core@0.22.2

## 0.2.0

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

## 0.1.0

### Minor Changes

- c131134: The first two built-in templates: `promo-curso` and `carrossel-lista`.

  Manifest-plus-markup folders under `templates/`, the same shape a designer writes by hand
  and the same one `tyto template check` validates. Both render in feed and story, draw the
  repository's bundled Source Sans 3 rather than carrying their own copy, and come with an
  example brief that is checked on every run.

  The folders are in the package's `files` now, so they publish with it. **Registering them
  as a `template-pack` is still open**: locating a published package's directory at runtime
  and merging a built-in pack with `--templates <dir>` is a decision across three packages
  and wants an ADR. Until then they are used as a folder, which is what they are.
