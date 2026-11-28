---
'@tyto/template-kit': patch
---

`fittedColumn` fits a size only when its pieces run nowhere past the room, so a `gapFloor` of 0 no longer accepts every size; at the floor it reports the room the column lacks to fit (`gapFloor × Σweights − free`, the real overrun at a `gapFloor` of 0) and any orphan the floor leaves (TYTO-916).
