---
'@tyto/template-kit': minor
---

`capText` gains an `estimatedAdvance` parameter (TYTO-905): with nothing to measure and an
area bounded in width, it wraps each written line by whole characters at that advance, as
news-da-semana's `lineCount` did. The default, 0, keeps counting only the written lines, so
every render stays the same.
