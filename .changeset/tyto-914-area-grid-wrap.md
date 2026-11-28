---
'@tyto/template-kit': minor
---

TYTO-914: an area lays children in a grid or wraps them. `flow: 'grid'` with `columns` or
`columnMin` and a slot's `span`; `wrap: true` on a row; `crossGap` between lines and grid rows;
`align: 'baseline'` puts a row's, a line's or a grid row's first baselines on one line. Text
anchors gain an optional `firstBaseline`, and `firstBaselineOf` is exported. An area that uses
none of these lays out as before.
