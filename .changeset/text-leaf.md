---
'@tyto/template-kit': minor
---

`textLeaf` and `textLeafIn` lay out one text whose box is fixed or grows (TYTO-920, ADR 0234). `TEXT_LEAF_PARAMETERS` is its panel: `size` (`fixed`, `grow`), `growBy` (`height`, `lines`), `measureFrom`, the type size and the text node's numbers, `minHeight`, and the preparation steps in a fixed order (`keepTogether`, `capitals`, label/value runs, `rebreak`); `collapse` lets an area drop it when the brief left it empty. `textIn`, `grownTextIn` and `capText` are shortcuts over it, and `signatureLine` and `slideCounter` are presets of it (`TEXT_LEAF_PRESETS`), each drawing the draft it drew before.
