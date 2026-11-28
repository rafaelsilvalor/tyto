# 0233 — A brief may name its own colours

Status: accepted · 2026-11-28 · TYTO-911 · amends ADR 0153 and ADR 0226; raises the plugin
protocol to 33

## Context

A colour mark, `{cor:azul}…{/}`, names a colour in the template's own vocabulary (ADR 0016,
TYTO-554). Read in the code at `origin/main` d8500c57, the set of names is fixed by the template:
`highlightsFromValues` in `@tyto/template-kit` resolves only the names a template lists in its
`defaults.marks`, each overridable by a declared `mark-<family>-<name>` value (ADR 0153). The
templates recomposed on the kit ship `destaque`, `destaque-2` and `destaque-3`.

The maintainer asked on 2026-11-28 for highlight colours that work "almost like a variable": the
brief's author names a colour and its hex at the top of the brief and then writes `{cor:name}`.
Neither path could carry that. ADR 0226 lets a frontmatter key set a value the template declares,
and a key that is neither a slot nor a declared value is `E_UNKNOWN_SLOT`, an error. A manifest
cannot declare a value for every colour an author may want.

And a mark nothing maps passes its text through in silence, by design (`runsOf`), so a typo in a
colour name drew the word in the surrounding colour and said nothing.

Three shapes were put to the maintainer: a bare key (`vermelho: '#e30613'`), a map under a reserved
key, and a reserved prefix (`cor-vermelho:`). A bare key would turn a misspelt slot holding a hex
into a colour, and a slot added later would change what a brief means; a prefix would bake the
template vocabulary's family name, `cor`, into core, which knows no family names. He chose the
map, under `colors` (2026-11-28).

## Decision

1. **`colors` is a reserved frontmatter key**, like `template` and `formats`: a map from a colour
   name to a hex colour.

   ```yaml
   colors:
     vermelho: '#e30613'
     azul: '#0055ff'
   ```

   A name is what a mark's value may be in the brief grammar (letters, digits, `-` and `_`); a
   colour is checked as a declared `color` value is (ADR 0153), quotes included (ADR 0226). An
   entry that fails is `W_BRIEF_COLOR_INVALID` at the `colors` key and costs that entry alone; a
   `colors` that is no map is one warning. No manifest declares anything: every template sees it.

2. **The colours reach the template as `context.colors`**, name to hex, beside `values`. Absent
   when the brief names none, so a call for a brief without colours is the object it was and its
   scene is byte for byte the same.

3. **The kit resolves them after the template's own names.** In every mark family whose names set
   a colour, a name the template does not define is looked up in `context.colors` and draws in
   that colour with the family's `like`, so `{cor:vermelho}` takes the highlight's weight as
   `{cor:destaque}` does. The template's names win: `colors: { destaque: … }` does not repaint the
   template's `destaque`, which keeps its own declared value. Every template on the kit gains this
   by a kit bump and no template code.

4. **A colour mark nobody names is reported, at the mark.** When a family that names colours meets
   a name neither the template nor the brief defines, the text is drawn in the style around it,
   as before, and the kit reports `W_TEMPLATE_MARK_UNKNOWN` with the family and the name, once per
   call. The template does not choose the range (ADR 0058): the host finds the first mark with
   that family and name in the artwork's slots and writes the diagnostic at its range. A mark
   that reached the template as plain text — a frontmatter scalar the template reads marks in —
   has no brief offsets, so the range is that slot's key; with neither, the artwork's directive.
   A family whose names set no colour, and a family the template does not know, stay silent.

5. **The protocol is 33.** `templateCallSchema` is strict and gains `colors`; the report schema is
   strict and gains the code. A guest on 32 would refuse the call and a host on 32 the answer, so
   `RPC_PROTOCOL_VERSION` is 33. The number is the host's and its own guest bootstrap's, so an
   installed template built before 33 loads on 33 unchanged.

## Consequences

- A brief can write `colors: { vermelho: '#e30613' }` and `{cor:vermelho}texto{/}` in any template
  rebuilt on this kit. The templates in their own repositories gain it when they bump the kit and
  rebuild; a template that relies on it raises its plugin's `engine` to a Tyto on protocol 33.
- Until a template is rebuilt, a brief with `colors` no longer fails on it, but its colours are
  not drawn and no unknown-mark warning appears: the old kit inside the plugin reads neither.
- `colors` is no longer a possible slot or value name. No template in this repository used it.
- The editor does not yet complete `colors:` (ADR 0226 decision 5 covers declared values only),
  and the modelador-de-brief skill learns the shape when the maintainer updates it.
- `@tyto/core` exports `MARK_WORD_LIMIT`, the bound on a report's family and name, and
  `TemplateContext.colors`. Below 1.0 that is a minor bump (ADR 0040), as is the protocol number
  for `@tyto/plugin-api`.
