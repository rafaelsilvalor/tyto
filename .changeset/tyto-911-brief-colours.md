---
'@tyto/core': minor
'@tyto/plugin-api': minor
'@tyto/template-kit': minor
---

A brief may name its own colours (ADR 0233, TYTO-911). `colors: { vermelho: '#e30613' }` in the
frontmatter is a reserved key: each entry is checked as a mark name and a hex colour
(`W_BRIEF_COLOR_INVALID` otherwise) and reaches the template as `context.colors`.
`highlightsFromValues` resolves a colour mark the template does not define against those colours,
after the template's own names, and reports `W_TEMPLATE_MARK_UNKNOWN` for a name nobody defines;
the host writes it at the mark's range. The plugin protocol is 33: the call carries `colors` and
the report schema has the new code. A brief without `colors` compiles byte for byte as before.
