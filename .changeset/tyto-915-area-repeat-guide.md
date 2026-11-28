---
'@tyto/template-kit': minor
---

TYTO-915: `repeat(items, (item, index) => child)` puts a child per item among an area's children,
named `<area>.<index>` in a named area, absent and collapsing like any other child.
`areaIn(room, description, { guide: true })` draws each area's outline and name last, at its final
box, at every level of nesting, without changing any measured size; `GUIDE_OUTLINE` holds its
colour, stroke rule and label size. Without the option every draft is what it was.
