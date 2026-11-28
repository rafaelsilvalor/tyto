---
'@tyto/template-kit': minor
---

TYTO-913: an area draws its own box. `area({ box: { fill, stroke, shadow }, radius, … })` draws
one rect at the area's final size under its flow and floats, with a radius per corner (scaled
together as CSS does when they overrun a side), an outline and a shadow. The numbers are new
`AREA_PARAMETERS`; with no paint nothing is drawn and the draft is unchanged. `clampedRadii` is
exported.
