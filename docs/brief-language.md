# Brief language (`.brief`)

`::` directives + free text with inline Markdown, optional YAML frontmatter. Lezer grammar in `packages/brief-lang/src/brief.grammar`.

Slot names and enum values are defined by each template's manifest, so they may be in the author's language (Portuguese in the built-in templates). Keywords of the language itself (`template`, `formats`) are English. Templates share a convention on top of this, in `docs/slot-vocabulary.md`: the common slot names, and how the lines inside a block rank themselves (`|` between parts, `#` to `###` for their level, an indented `---` for the divider). Those marks are plain text to the grammar; the template reads them.

```brief
---
template: notice
formats: [grid, story]
tom: azul
imagem: ./photo.png
---
::titulo Direito **Constitucional**
::subtitulo Aulas ao vivo toda semana

::lamina
  O que cai na prova
::lamina {destaque}
  Como estudar
::lamina {destaque, tom: laranja}
  Garanta sua vaga
```

The example is written for `notice`, the user manual's example template
(`apps/docs/examples/templates/notice`), and `apps/docs/test/brief-examples.test.ts` compiles
it, with `./photo.png` read from `apps/docs/examples/briefs/`. A change to the grammar that
breaks it fails that suite. The manual's Briefs pages teach the same language to people who
write briefs; this document is the grammar for people who change it.

## Rules

- **Frontmatter**: metadata and scalar slots. A key that is no slot but a value the template declares (ADR 0153) sets that value for this brief, over a configuration's (ADR 0226, TYTO-833): `destaque: '#e30613'` — a colour in quotes, since YAML reads an unquoted `#` as a comment; an image value is not set here yet. `colors` names the brief's own colours (ADR 0233, TYTO-911), a map from a name to a hex colour: `colors: { vermelho: '#e30613' }`, after which `{cor:vermelho}…{/}` draws in that colour in any template on the kit whose colour marks do not define the name; an entry that is no name or no hex colour is `W_BRIEF_COLOR_INVALID`, and a colour mark nobody names is `W_TEMPLATE_MARK_UNKNOWN` at the mark. `template` is required (or `--template` on the CLI). `formats` defaults come from the manifest; a run's requested formats (`--formats`, the Export dialog) narrow the brief's list and never widen it (ADR 0107). A scalar on a rich-text slot is one run of plain text, and inline markup in it is `W_MARKUP_IN_FRONTMATTER`, unless the slot declares `frontmatterMarks` and the markup is the subset its template draws — see below.
- **Slot directive** `::name value` — inline value to end of line, or a block on the following lines. The name must exist in the template manifest (`E_UNKNOWN_SLOT`).
- **Indentation is visual** (ADR 0202, TYTO-708): every line under a directive that starts with neither `::` nor `//` is part of its block, indented or at column 0, and a brief compiles to the same Scene either way. `::lamina` / `Linha um` / `Linha dois` is one slide with two lines, as `::lamina` / `  Linha um` / `  Linha dois` is; a blank line between two column-0 lines is a paragraph, as between two indented ones; and `::titulo Direito` / `Constitucional` is `Direito`, a line break, `Constitucional`. Text before the first directive is still an error. A column-0 line that starts with a single `:` and a name (`:titulo X`) is most likely a directive missing a colon: it is kept as text and warned about with `W_LIKELY_DIRECTIVE`, naming the line.
- **Repeatable directive** (`::lamina`) — each occurrence becomes an `Artwork`. The manifest declares which slot is `repeat`.
- **A slide's own slot** (`::imagem` after a `::lamina`) — a slot the manifest declares `per: lamina` belongs to the occurrence written last before it, so each slide carries its own picture (ADR 0160). One per slide; before any `::lamina`, a second one for the same slide, or in the frontmatter, it is `E_BAD_SLOT_VALUE`. A `required` one is required on every slide, and `E_MISSING_REQUIRED_SLOT` points at the slide that lacks it. An image resolves like any other: same folders, same `E_ASSET_NOT_FOUND`, at that line.
- **Shared or a slide's own** (ADR 0225, TYTO-823) — what lives outside a `::lamina` is the same on every artwork; what lives inside one varies per artwork. A slot the manifest declares `per: lamina, shared: true` (only on a `per` that names the repeatable slot) written before the first `::lamina` or in the frontmatter is the brief's, placed _before_ every slide's own blocks; written after a `::lamina` it is that slide's own, the last slide included, and on that slide it adds to the shared one (ADR 0227; ADR 0225 had it replace it). **`::comum` closes the slides**: a `shared` slot written after it is the brief's, placed _after_ every slide's own blocks, and a plain `per` slot or a new `::lamina` after it is `E_BAD_SLOT_VALUE` at its line. `::comum` takes no text and no adjustments (`E_BAD_COMUM` at what it carries, and it still closes); in a template with no repeatable slot, before the first slide or a second time it is `E_BAD_COMUM` and closes nothing. `comum` is reserved: no manifest may name a slot so. A slot without `per` is shared wherever it is written, placed _before_ when written before the first slide and _after_ otherwise. A template reads the order as `context.order`: this artwork's written blocks as `{ name, place: 'before' | 'own' | 'anchored' | 'after', slot }`, shared-before, then the slide's own, then shared-after, each by position, `slot` being the value drawn there.
- **Named shared blocks** (ADR 0227, TYTO-838) — a `shared` slot declared `multiple` takes several shared blocks, each with its own adjustments, counted by `max`. `{nome: vagas}` on a shared block names it; `nome` is reserved, so no manifest declares it, and on a slot that is not shared it is `E_BAD_BLOCK_NAME`. Inside a slide, an **empty** directive of a shared slot is an anchor: `::corpo {nome: vagas}` with no text draws the shared block `vagas` there, among the slide's own blocks, and not above or below; without a name it places the next shared block of that slot the slide has not placed yet. An anchor takes no adjustment but `nome` (the weight goes on the shared block). A name no shared block carries, a name given twice, a block placed twice on a slide and an unnamed anchor with nothing left to place are `E_BAD_BLOCK_NAME` at the line. Names are matched once the brief is read, so an anchor may name a block written after `::comum`. Several adjustments share one brace, separated by commas: `{nome: salario, peso: 4}`.
- **Nesting comes from the manifest, never from the indent** (ADR 0202, ADR 0207, TYTO-709). A slot whose `per` names another `per` slot belongs to the nearest open occurrence of it above: with `bloco` per `lamina` and `paragrafo` per `bloco`, `::lamina` / `::bloco A` / `::paragrafo A1` puts the paragraph in the block and the block in the slide. Reaching a parent closes what was opened inside it since, so a slide's own slot written between a `::bloco` and a `::paragrafo` leaves no block open for the paragraph. A directive with no occurrence of its parent open is `E_BAD_SLOT_VALUE` at its line; a second one inside the same parent is "set more than once", unless the slot declares `multiple`, which makes every one inside the same parent a value of its own, in brief order, up to its `max` per parent (TYTO-746, ADR 0207 note of 2026-11-16); a `required` one missing inside a parent is `E_MISSING_REQUIRED_SLOT` at that parent. **An indented `::` line is a directive**, exactly as at column 0: `::lamina` / `  Linha um` / `  ::imagem ./a.png` is a lamina and an `::imagem`, where before this card the last line was text. The same brief with every indent removed compiles to the same Scene. Format Brief indents each directive by its depth in the manifest's tree and its body one level more.
- **Pictures among a slide's lines** — when that slot also declares `multiple: true`, each `::imagem` after the same `::lamina` adds a picture instead of being refused, and the directive's first line is the path while the indented lines under it continue the slide's body (ADR 0160, amended 2026-10-31). `::lamina` / `  Um` / `::imagem ./a.png` / `  Dois` / `::imagem ./b.png` is one slide: text, picture, text, picture. No grammar changes: the parser already reads those lines as the `::imagem`'s body, and `resolve` splits them at the first line break. Without `multiple`, the lines under an `::imagem` are part of its path, as before.
- **Adjustments** `{a, b: value}` — only those declared in `manifest.adjustments`. They apply to the slot; on a repeatable slot, to that slide.
- **Text**: inline Markdown only — `**bold**`, `*italic*`, `\` line break, `{cor:x}text{/}` mark. No headings, lists or links. Every line of an indented block already starts a new line, so a `\` ending a line with another block line after it adds nothing: it is dropped, with `W_REDUNDANT_BREAK` (ADR 0109), and `\\` there leaves one empty line. A `\` in the middle of a line, at the end of an inline body with no block under it, or on the last line of a block still breaks the line.
- **Paragraphs**: a blank line between two lines of text starts a paragraph; several in a row are one, and one at the start or the end of a block means nothing (ADR 0205). The space between two paragraphs is the template's (`paragraphSpacing`), and 0 when it declares none, so a paragraph is then drawn as any other line break.
- **Math** is plain Unicode with a space on each side of an operator: `Q = U · A · ΔT`. Glyphs the template's face lacks are drawn in the bundled symbol face (ADR 0168), and a line never starts with a standalone operator: the space before one is not a break, the space after it is (ADR 0169). To keep a whole formula on one line, write its spaces as no-break spaces (U+00A0).
- **Formula** `$F = \frac{1}{40·10^{-3}} = 25\ Hz$` — a stacked fraction (`\frac{numerator}{denominator}`), a superscript (`^{…}`) and a subscript (`_{…}`), on one line between two `$` (ADR 0206, TYTO-734). `^c` and `_c` take one character without braces, and a group may hold any of the three again. A `$` opens a formula only before a character that is not a space, and closes one only after a character that is not a space and before one that is not a digit (Pandoc's rule), so `R$ 50`, `de R$ 50 a R$ 60` and `R$50 a R$60` hold no formula; a `$` that opens or closes nothing is plain text. Two prices spaced differently on one line, `R$50 e R$ 60`, do pair up into a formula, as in Pandoc. Inside a formula `\` is the formula's: the line break `\`, `\::` and `\//` do not apply there, and its own escapes are `\ ` (a space), `\$`, `\{` and `\}`. Spaces are kept as written, and a formula is one word: it never breaks. An unknown command (`\sqrt`) is `E_FORMULA_COMMAND`, a missing, unclosed or bare `{…}` is `E_FORMULA_GROUP`, and `$$` or `{}` is `E_FORMULA_EMPTY`, each on the characters at fault; the formula is then drawn as its source text, `$` included.
- **Assets**: a path is read as written, relative to the `.brief` file; when nothing is there, the same path is read from `assets/` beside the brief (ADR 0056). If both exist, the one beside the brief wins, and a path that climbs out of the brief's folder is read from neither. `resolve` confirms existence and computes a hash of the bytes, so the hash is the same whichever folder the file was found in. The CLI, `tyto watch`, the queue, the preview and the export box all follow this rule; only `tyto render --assets <dir>` replaces it, with that one folder and no fallback. A brief in a folder named `editaveis` — a delivery's copy — also reads `../assets`, the delivery's images (ADR 0057).
- **Comments**: `//` at line start. Inside a block, a `//` line at any indent — or at column 0 between two lines of the same block — is skipped and the block goes on (ADR 0204).
- **Escape**: `\::` for text starting with `::` — at column 0 or indented, since an indented `::` is a directive (ADR 0207) —, `\//` for a body line starting with `//` (ADR 0204). Inside a formula, `\ `, `\$`, `\{` and `\}` (ADR 0206).
- **Plugin directives**: plugins register namespaced directives, `::ai/caption`. Without the plugin ⇒ `E_UNKNOWN_DIRECTIVE`. See _Plugin directives_ below.

## Plugin directives

`::demo/shout {slot: titulo} Direito` is a directive the plugin whose `directive` contribution has
id `demo` answers (ADR 0043). The grammar gives it no node of its own. It is a `Directive` with a
`Namespace`, and the plugin is handed the parts the parser already marks:

| Part                 | From the AST            | In the example                         |
| -------------------- | ----------------------- | -------------------------------------- |
| `namespace`          | `Namespace`, no slash   | `demo`                                 |
| `name`               | `Name`                  | `shout`                                |
| `adjustments`        | `Adjustments`           | `[{ name: 'slot', value: 'titulo' }]`  |
| `body`               | `InlineBody`/`BodyLine` | `[{ kind: 'text', value: 'Direito' }]` |
| `range`, `nameRange` | the directive           | all of it, and `demo/shout`            |

Every part carries its own `range`.

- **The adjustments are the plugin's arguments.** They are not checked against the manifest's
  `adjustments`, and they do not reach what the directive expands to unless the plugin puts them
  there.
- **An argument value is an `AdjustmentValue`, `[a-zA-Z0-9_-]+`, and that is a known limit.**
  `{slot: sub.titulo}` parses as far as `sub`, then gives two `E_SYNTAX`, and the plugin still runs
  with `sub`. A grammar node for arguments is an E3 change and not built.
- **What it expands to is ordinary slot directives**, and `resolve` checks each one against the
  manifest. `::demo/shout {slot: rodape} x` on a template with no `rodape` is `E_UNKNOWN_SLOT` on
  `demo/shout`. Every range in a replacement is the plugin directive's.
- A plugin that refuses its arguments says so with `E_DIRECTIVE_ARGUMENT`. One that times out or
  crashes is `E_PLUGIN_TIMEOUT` or `E_PLUGIN_CRASHED`, on the directive. All three are non-fatal,
  so the rest of the brief resolves.

## What the grammar settles

`packages/brief-lang/src/brief.grammar` is the definition; `pnpm --filter @tyto/brief-lang
generate:parser` builds it, and the generated parser is build output rather than something
committed. These are the questions the prose above left open, answered where the grammar
had to answer them.

- **Emphasis nests, but never inside its own kind.** Bold may hold italic and italic may
  hold bold, so `**a *b* c**` and `*a **b** c*` both parse; neither may hold itself.
  `*a*b*c*` is ambiguous in Markdown proper — is the second star closing the first or
  opening a nested one? — and Markdown resolves it with delimiter runs, which an LR parser
  cannot do (ADR 0015).
- **Two closers cannot touch.** `**bold *italic***` does not parse: longest match reads the
  trailing `***` as `**` then `*`, leaving both runs open. Write `**bold *italic* **` or
  reorder so text separates the closers. The error lands at the end of the line.
- **A lone `*` nothing on its line closes is a literal asterisk** (ADR 0214): `R$ 4.143,06*`
  and a footnote line `*Valores de referência` are text. Lone stars are paired along their line,
  so `*a* b*` is italic `a`, then ` b*`. A `\` the author typed reaches the AST as a `Break`
  with `typed: true`; a block line's end is a `Break` without it.
- **The first `{…}` after a directive name is an adjustment list.** A mark opens the same
  way, so `::titulo {cor:azul}oi{/}` reads `{cor:azul}` as an adjustment. Put text before
  the mark, or put it in an indented body, where a mark may lead the line.
- **No space before the colon**: `{cor: laranja}`, never `{cor : laranja}`. One token of
  lookahead cannot see past a space to tell `:` from `}`.
- **A blank line does not end an indented block** (ADR 0087), and **between two lines of
  text it makes a paragraph** (ADR 0205). One blank line or several in a row, empty or holding
  only spaces, between two groups of a `::lamina` is one paragraph boundary; between the
  directive and its first body line, or after the last, it is there for whoever reads the
  brief and means nothing. A block ends only at the next `::`, at column 0 or indented (ADR 0202, ADR 0207). The grammar does not tell the two apart: `parseBrief` reads the source
  between two lines of text and marks the `Break` between them `paragraph` when a whole line
  there is blank — a comment line is not, so a comment between two lines makes no paragraph
  (ADR 0204). An indented line is
  recognised by the break in front of it, and the token for that indent takes every blank
  line before it along; `bodyBreak`, the break in front of a column-0 body line, takes them
  the same way; at the top level a run of blank lines is one token of its own, so a
  line of spaces between two directives is as blank as an empty one. A directive's range
  ends at its last line with text, never on the blank lines its block absorbed.
- **A comment line inside a block is skipped and does not end it either** (ADR 0204). An
  indented `//` line is always a comment of the block it is in, even as its last line. A `//`
  at column 0 is the block's when the block goes on after it: the next line that is neither
  blank nor another column-0 comment is not a `::` directive (ADR 0204, amended 2026-11-16). Otherwise the block ends before it and it
  is a top-level comment, as before, so a note above a directive belongs to no block. Only
  the lines after it settle that, so `commentsInBlocks` in `tokens.ts` scans them by hand and
  hands out `commentBreak` — the line break, blank lines and indent in front of the `//` — and
  the grammar's own `Comment` follows. The `Comment` node covers the `//` and the rest of its
  line in both places, so highlighting needs no second rule. In the tree it is a child of the
  `Directive`, and `parseBrief` reads only `BodyLine`s, so it says nothing and no `Break` is
  emitted for it. A body line that really starts with `//` is written `\//`.
- **Spaces and tabs at the end of a line of text have no meaning** (ADR 0096). Nobody can see
  them, so `Profª. Mara Rebeiro  ` means `Profª. Mara Rebeiro`, in an inline body and on every
  line of a block. Only the text a line ends with is trimmed: spaces before a trailing `\`,
  between words, or inside bold or a mark stay where they are — unless that `\` is dropped as
  redundant (ADR 0109), which leaves the spaces at the end of the line, and they go.
- **Whether and how far a body line is indented has no meaning either** (ADR 0087, ADR
  0202): none, two spaces, six or a tab all make a body line. A column-0 one cannot be told
  from a directive or a comment by a regular token, so `bodyBreaks` in `tokens.ts` looks at
  the start of the next line and hands out `bodyBreak` only when it is neither `::` nor `//`;
  `BodyLine` is `blockIndent BlockText?` or `bodyBreak BlockText`. **Format Brief** (`formatBrief` in `brief-lang`, Alt+Shift+F in the
  window) rewrites exactly what the language ignores — the indent of each body line to
  `tabSize` spaces, a column-0 one included, the spaces at the end of a line, a run of blank lines to one, a blank line
  between a head with no text of its own and its first body line, a final line ending — and nothing inside a line, so
  the brief compiles to the same Scene. A comment line inside a block is indented like the
  body lines (ADR 0204); a top-level one stays at column 0. It refuses a brief with a syntax
  error.
- **Frontmatter is taken whole and its YAML is left alone.** The grammar marks the block
  from `---` to `---`; a real YAML parser reads it in `parseBrief`. A grammar that tried
  would be a second, worse YAML. Without a closing fence there is no frontmatter, and every
  line of the block is reported.
- **`{` in prose has to be part of a mark.** A literal brace in body text is an error.
  `\::` and `\//` (ADR 0204) are the only escapes the language has; a general one is a
  change to the spec, not to the grammar alone.
- **A formula is one token, and `tokens.ts` finds it.** Whether a `$` opens a formula
  depends on the characters up to the `$` that closes it, and a Lezer token has no
  lookahead, so the `formulas` external tokenizer scans the line by hand (ADR 0206). Being
  one token is what keeps `\frac` from being a line break and `{1}` from being a mark. For
  it to be asked at all, a `Text` token may start with a `$` but never continue past one, so
  every `$` is where a token starts; `parseBrief` merges the pieces of text back, so the AST
  is what it was. What is inside is read by `parseFormula` (`formula.ts`), not the grammar:
  a nested grammar would hand the editor a tree for formulas, and nothing reads one yet.
- **A file whose last line has no break still parses.** The tokenizer supplies a zero-length
  one at end of input rather than leaving an error node on a perfectly good brief.
- **A line ends on `\n`, on `\r\n` or on a lone `\r`.** A brief is a file a person edits, and
  the three endings are all a real editor writes; a Windows file used to fail at the
  frontmatter fence and then report every directive after it as incomplete.
  `.gitattributes` does not solve that, because the parser is handed text by a CLI reading
  a disk and by an editor holding a buffer, and neither goes through Git.
- **The endings are read by the grammar, not normalised away first.** Normalising would move
  every offset by one unit per line, and a `range` indexes the text the caller handed in —
  an editor highlighting a range computed against a shorter string would underline the
  wrong characters. So the three endings are line endings in the tokens themselves, offsets
  stay the caller's, and `createLineIndex` in `core` already counts all three as one line
  end. The one exception is inside the frontmatter, where `yaml` does not recognise a lone
  `\r`: those are rewritten before it parses, which swaps one code unit for one and
  therefore moves nothing.
- **Two places spell the rule, and a check keeps them spelling it the same.** The grammar's
  `lineBreak` token is one; `isLineEnd` and `afterLineEnd` in `tokens.ts` are the other,
  because an external tokenizer scans for the `---` fences by hand and cannot reach a rule
  the grammar compiles away. `tools/repo-checks/src/grammar-line-break.test.ts` translates
  the token and compares, so a fence recognised on one side and not the other fails
  `pnpm check` instead of becoming a brief that half-parses. Same argument, same shape as
  the `identifier` check beside it.
- **`Namespace` includes its slash** (`ai/`), and the space between a directive name and
  its inline body sits inside `InlineBody`. Both are shapes the tokenizer forced, and
  `parseBrief` trims them; the ranges stay exact either way.
- **Recovery keeps going.** A broken directive leaves an error node where the missing token
  belonged and the directives after it still parse, so the editor keeps highlighting a
  half-typed brief.

## Highlighting

`briefHighlighting` in `packages/brief-lang/src/highlight.ts` maps node names to
`@lezer/highlight` tags, and `@tyto/editor` turns tags into colours. It lives with the
grammar so that adding a node to the language and forgetting to colour it is one file's
problem rather than two packages'; the package stays pure, because a tag renders nothing.

Two of Lezer's rules decide how every line of that table is spelled, and **both are silent
when broken** — which is why `highlight.test.ts` reads the spans a renderer would receive
instead of asserting the table back at itself.

- **Only a capitalised rule produces a node.** `directiveMark`, `braceOpen`, `valueSep` and
  the rest are lowercase tokens: real characters in the document with no name in the tree,
  so a rule spelled after one matches nothing and colours nothing. The punctuation of a
  construct is styled through the construct instead — a tag on `Adjustments` paints exactly
  what no child node covers, which is the braces and the commas, and `AdjustmentName` takes
  its own span back.
- **A tag stops at the first child unless it is written `Node/...`.** `Bold: tags.strong`
  bolds the two `**` and leaves the `Text` between them at normal weight. An inherited tag
  also _adds_ to the child's own rather than replacing it, which is what makes `*b*` inside
  `**a *b* c**` both `strong` and `emphasis` — and the reason the adjustment list uses two
  plain rules rather than one `/...`: a name tagged `punctuation attributeName` would leave
  the colour to stylesheet order.

Both mistakes were in the first table, written before an editor existed to render it; TYTO-36
is where they showed.

## Diagnostics

`E_SYNTAX`, `W_REDUNDANT_BREAK`, `E_FORMULA_COMMAND`, `E_FORMULA_GROUP`, `E_FORMULA_EMPTY` (from parse); `E_NO_TEMPLATE`, `E_UNKNOWN_TEMPLATE`, `E_UNKNOWN_FORMAT`, `E_FORMAT_NOT_IN_BRIEF`, `E_UNKNOWN_SLOT`, `E_UNKNOWN_DIRECTIVE`, `E_MISSING_REQUIRED_SLOT`, `E_BAD_SLOT_VALUE`, `E_BAD_ADJUSTMENT`, `E_ASSET_NOT_FOUND`, `W_UNUSED_SLOT` (from resolve); `W_TEXT_OVERFLOW` (from compile). All carry a `range` for the editor. Messages are English; the editor may localize them later via the code.

### What the editor shows, and what it cannot

`@tyto/editor` runs `parse` + `resolve` on a debounce and turns every `Diagnostic` into a
CodeMirror lint marker — same code, same message, same span, because a `SourceRange` is
already the pair of UTF-16 offsets CodeMirror consumes and nothing is converted on the way
in. Two of the codes above never reach the gutter, and both absences are deliberate.

- **`W_TEXT_OVERFLOW` does not, because the editor does not `compile`.** Compiling executes
  a template, which is a third party's code, and it happens when somebody asks for output —
  not on every keystroke over a brief that is halfway written.
- **`E_ASSET_NOT_FOUND` does not, unless the host can see a disk.** The renderer cannot
  (ADR 0010), so the default `BriefAnalyzer` accepts every path. Underlining every image in
  a brief that renders perfectly well from the CLI would teach an author to ignore the
  gutter; a host that has a bridge to a filesystem passes an `AssetResolver` and gets the
  diagnostic back.

**A quick fix is offered where the diagnostic's range holds a name, and replaces only the
name.** The ranges differ by code and by shape — `E_UNKNOWN_SLOT` lands on a directive's
`nameRange`, `E_BAD_ADJUSTMENT` on the adjustment's own range (a bare name for a flag,
`name: value` for an enum), `E_BAD_SLOT_VALUE` on the whole directive including its body.
The editor cuts at the first colon, which is exact rather than approximate because the
grammar forbids a space in front of one: `{tomm: claro}` is fixed to `{tom: claro}` and the
value the author chose stays where it is. A range that is not a name at all — a whole
directive, body and all — is left alone, because replacing it with a slot name would delete
what the author wrote. The suggestion itself is `didYouMean` from `core`, the same function
and the same budget that produced the diagnostic's `hint`, so the button and the message can
never name different slots.

Completion is driven by the same pass: the manifest the frontmatter named feeds slot names
after `::`, adjustment names inside `{}` filtered by their `applies`, enum values after
`:`, and format ids in the frontmatter list. Changing `template:` swaps every one of those
lists, because none of them is hard-coded — they are the template author's vocabulary, and
the manifest is the only place it is written down.

**Where the cursor is comes from the syntax tree, not from the text before it.** The source
resolves `syntaxTree(state).resolveInner(pos, -1)` and answers by node: a `Name` under a
`Directive` is a directive name, an `AdjustmentValue` is a value, and everything the grammar
calls something else gets no list. It used to match the line before the cursor with regular
expressions, which was a second reader of a syntax this repo already ships a parser for, and
the two cases that reader had to be taught by hand now cost nothing: `::` on an indented body
line is `Text` under a `BodyLine`, and a `{` in prose is inside a `Mark`. Neither is a node
completion has a case for.

**The frontmatter is the one place the line is still read, and the grammar is why.** The
block is taken whole and its YAML left alone, so there is no tree inside it — matching the
line there is not a second reader of anything. What the tree does answer, and what a
hand-rolled fence scanner used to answer wrongly, is where the block ends: no closing fence
means no `Frontmatter` node, so a brief being typed from scratch gets body completion until
the fence is closed.

## AST

```ts
BriefAst   { frontmatter: Record<string, unknown>; directives: Directive[]; range }
Directive  { name; namespace?; adjustments: Adjustment[]; body: RichText; range; nameRange }
Adjustment { name; value?; range }
RichText   = Inline[]; Inline = Text{value} | Bold{children} | Italic{children} | Break{paragraph?} | Mark{key, value, children} | Formula{source, math, children}
```

`parseBrief` in `packages/brief-lang/src/parse-brief.ts` builds it, returning
`Result<BriefAst, Diagnostic[]>`: a brief that does not parse comes back as `Err`, never
as a half-built AST.

**The types live in `@tyto/core`** (`packages/core/src/brief/ast.ts`), for the same reason
`Scene` does — the package that produces a vocabulary type is not the package that owns it.
`resolve` consumes a `BriefAst` and `docs/architecture.md` puts `resolve` in `core`, which
with `brief-lang` depending on `core` leaves nowhere else for them to be. `brief-lang`
re-exports them, so a caller that only talks to the parser has one import.

`frontmatter` is a `Frontmatter`, not a bare record: `data` is what the YAML said, `ranges`
is the span of each top-level key, and `range` is the whole block. The ranges are what let
`resolve` underline the key that named an unknown slot instead of the block around it.

## What the AST settles

The tree is a syntax tree and the AST is a meaning tree, so the conversion is not a
rename. These are the choices that gap forced, and where each one shows.

- **The shapes the tokenizer needed are gone.** `Namespace` loses its slash, the space
  between a directive name and its inline body is dropped, and the `Space` nodes that
  exist only because a `Text` token may not begin with one are merged back into the text
  around them. Ranges stay exact through all three.
- **A `Text` node carries what the source meant, not what it says.** `\::` arrives as
  `::` and `\//` as `//`, so its `value` is two characters where its `range` covers three.
  Those are the only places the two lengths differ, and it is what an escape is for.
- **A `Formula` carries its structure and a reading of it** (ADR 0206 decision 15). `math` is
  the `MathItem` list core lays out, `source` the formula as written with both `$`, and
  `children` one `Text` holding its linear reading, `F = 1/(40·10^(-3)) = 25 Hz`, so a
  traversal that reads rich text through `children` (`plainText` in `resolve`, a slot's
  `max`, templates in their own repositories) keeps working and reads something sensible.
  A formula with an error never becomes one: it is the `Text` it was written as, and only
  its first error is reported, since what a reader says after one is a guess.
- **The line between two block lines is a `Break`** — the same node a trailing `\`
  produces. The author wrote three lines and means three lines, the language has no other
  way to say so, and concatenating them would glue two words together. No break is emitted
  before the first line of a block, where the boundary separates the body from the
  directive name rather than one line of text from the next. One `Break` serves both,
  rather than a soft and a hard kind, because nothing downstream would tell them apart:
  the overflow strategies are `clip`, `shrink` and `grow`, all of which change size, and
  none of which reflows by collapsing a break. A blank line in front of the second line
  marks its `Break` `paragraph: true` (ADR 0205) — still one break, which `runsOf` gives the
  template's `paragraphSpacing` and otherwise writes as the plain `LineBreak` it always
  was. A `Break` lands in the IR as its own `TextRun` (ADR 0016); `compile` writes that
  mapping. A `\` that ends a line with another
  block line after it would stack a second `Break` on that one, so `parseBrief` drops it and
  reports `W_REDUNDANT_BREAK` on its range (ADR 0109); it tells the `\` from the boundary's
  own `Break` by the character its range covers.
- **A directive's range stops before the line break that ends it.** The break is
  punctuation; an editor squiggle that ran onto the next line would be pointing at it.
- **A directive is ranged twice: the whole of it, and its name.** `range` covers `::` to
  the end of the body, which is the span a problem with the _value_ belongs to. A problem
  with the _name_ — an unknown slot, a directive no plugin claims — belongs to `nameRange`,
  five characters rather than five lines. It takes in the namespace and its slash, so
  `::ai/caption` underlines `ai/caption`, and leaves out the `::`: that is the only way to
  write a directive, so it is never the part that is wrong.
- **One diagnostic per position.** Two touching closers leave four error nodes at the same
  offset, one per open run recovery had to close — one mistake, so the first at each
  position wins and the other three are dropped.
- **An empty error node is read from the construct around it.** Lezer recovers by
  inserting the missing token, which records where but not what; the enclosing node is the
  what, so an empty error inside `Bold` reports a missing closing `**`.
- **Comments and blank lines are dropped.** They are how a brief is written, not what it
  says, and nothing downstream renders them — except that a blank line between two lines of
  text survives as the `paragraph` flag on the `Break` between them (ADR 0205).
- **The frontmatter is parsed but not judged.** `parseBrief` reports YAML that does not
  parse and a block that is not a mapping; a missing `template` or a `formats` of the
  wrong type is `resolve`'s diagnostic to raise, because this stage knows the language and
  not the templates.

## What resolve settles

`resolve(ast, { registry, assets, template?, renderedSlots? })` in
`packages/core/src/brief/resolve.ts` is where a brief meets the template it was written
for. It answers what neither neighbour can: the parser knows the language and nothing about
templates, the compiler knows a template and nothing about the brief that fed it.

- **Two questions stop everything else.** A brief that names no template, or one the
  registry does not have, comes back with that diagnostic alone: without a manifest there
  is nothing to check a slot against. Every other problem is reported in one pass.
- **The frontmatter and a `::directive` are the same thing by the time the manifest is
  asked.** They differ in where the value came from and in nothing else, so a scalar in the
  frontmatter reaches a rich-text slot as one run of text spanning its key. The repeatable
  slot is the exception: it is written with a directive, because each occurrence is an
  artwork and a mapping key appears once.
- **`W_UNUSED_SLOT` needs the template body, so it is opt-in.** A manifest says which slots
  _may_ be set; only the template says which are _drawn_, and reading a template is
  `compile`'s job. A caller that has already parsed one passes `renderedSlots` and gets the
  warning; a caller that has not gets silence rather than a guess.
- **Too few occurrences is blamed on the frontmatter.** Falling short of a repeatable
  slot's `min` usually means writing none of it, and nothing in the file marks the slide
  that was never written — so it borrows the span `E_MISSING_REQUIRED_SLOT` falls back to.
  Too _many_ is different: the first occurrence over the limit is right there, and carries
  the diagnostic.
- **A defaulted slot has no range**, because the brief never wrote it. Every other resolved
  slot carries the span of the directive or the frontmatter key that set it.
- **A name diagnostic lands on the name.** `E_UNKNOWN_SLOT` and `E_UNKNOWN_DIRECTIVE` are
  reported against the directive's `nameRange`, and `E_BAD_ADJUSTMENT` against the
  adjustment's own `range` — which is the bare name for a flag (`{destaque}`) and
  `name: value` for an enum, because that is the whole of what the author wrote. Every
  remaining diagnostic keeps the span of the whole directive, because every remaining one is
  about the value. A frontmatter key is its own name, so that half was already right.
- **A frontmatter scalar on a rich-text slot stays plain text, and says so.** A `titulo`
  set in the frontmatter to `Direito **Constitucional**` renders the asterisks; the same
  words after `::titulo` come out bold. The scalar is accepted — a one-line title in the frontmatter is why the
  frontmatter carries scalar slots at all — but inline markup inside one is
  `W_MARKUP_IN_FRONTMATTER`, naming the markup and the directive to write instead. It is a
  warning and not an error because the brief still means something, and it is not parsed
  because `core` may not import `brief-lang`; parsing it would mean moving the inline layer,
  which is a bigger decision than this one (TYTO-59).
- **A template that draws marks in the frontmatter opts in, per slot.** A rich-text slot the
  manifest declares `frontmatterMarks: true` is one whose template reads `**…**` and
  `{key:value}…{/}` in a frontmatter value itself, through template-kit's `richTextOfPlain`
  (TYTO-554), and draws them. On such a slot that subset is not `W_MARKUP_IN_FRONTMATTER`;
  everything else still is, judged on the text with the subset's marks taken out: an italic,
  a trailing `\`, a mark inside a mark. The host cannot tell from outside whether a template
  draws marks, so the template says it; every slot that does not say it warns as before
  (TYTO-622). Such a slot's `min` and `max` count the same text, the marks' syntax taken
  out, as they count a directive's parsed text: counted as written, two marks in a title
  overran a `max` the same words met as a directive, and the template drew its default in
  their place (TYTO-634). `frontmatterMarks` on a slot that is not rich text is a manifest
  error.
- **The markup detector is deliberately crude, and errs quiet.** It is a second reader of
  the inline syntax rather than the parser itself, so it asks for two asterisks before it
  calls something italic, for a `{/}` before it calls something a mark, and for the
  backslash to be last. `Promo 2 * 3 vagas` is not a warning. A detector that cried wolf
  would teach an author to ignore the warning, which costs more than the case it missed.
- **`E_UNKNOWN_SLOT` suggests.** A declared name within an edit distance of a third of the
  written word is a typo and becomes a hint; anything further is a different slot, and
  suggesting it would be worse than suggesting nothing.
