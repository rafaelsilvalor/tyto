---
'@tyto/template-kit': minor
---

`barePicture` takes a blend mode (TYTO-910): `BARE_PICTURE_PARAMETERS` declares `blend`, a choice among `PICTURE_BLEND_MODES` (the scene's blend modes) defaulting to `normal`, and passes it to the image node. With none given the node is the one drawn before. `framedPicture` takes no blend.
