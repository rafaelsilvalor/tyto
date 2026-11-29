---
'@tyto/core': minor
'@tyto/export-html': minor
'@tyto/raster': patch
---

A face's ascent and descent are now the ones Chromium builds an inline box from: OS/2 typo where
the face sets USE_TYPO_METRICS, hhea otherwise (TYTO-907, ADR 0235). A boxed run on such a face
stands `over` above its capitals and `under` below its baseline instead of 12 px low, and a box's
metrics carry the run's ink, so the band grows to an accent or a cedilla its padding leaves no
room for. The raster suite measures both on a new open-licensed fixture face.
