/**
 * `@tyto/core/template` — the SDK a `template.ts` imports (`docs/template-authoring.md`).
 *
 * A separate entry point from `@tyto/core` on purpose: a template author wants the six
 * node builders and the values that feed them, not the pipeline's `Result`, the
 * diagnostic catalog or the visitor. Pure: no Node, no DOM (ADR 0010).
 *
 * `defineTemplate` pairs a manifest with the function `compile` calls once per (artwork,
 * format), and `runsOf` turns the rich text of a brief into runs. The manifest type itself
 * ships from `@tyto/core`: a registry reads one without wanting the node builders.
 */

export {
  type Template,
  type TemplateBuild,
  type ArtworkSummary,
  type TemplateContext,
  type TemplateFiles,
  type TemplateReport,
  FILE_PATH_LIMIT,
  MARK_WORD_LIMIT,
  ORPHAN_WORD_LIMIT,
  defineTemplate,
  measureNothing,
  noFiles,
  reportNothing,
} from './define.js';

export {
  type BrandColors,
  type BrandKit,
  type BrandMark,
  type BrandPattern,
  type MarkLayer,
  type MarkShape,
  type MarkTone,
  type PatternLayer,
  type TonedMarkShape,
  isTonedMark,
  noBrandKit,
} from './brand.js';

export { type RunStyle, type RunsOptions, runsOf } from './runs.js';

// So the kit keeps layout's rule when it writes a break of its own (ADR 0169).
export { isStandaloneOperator } from '../text/operators.js';

// So a template's faces test lists the faces its glyphs fall back to by the rule layout
// uses, not a copy of it that a change to the chain would leave behind (ADR 0168, TYTO-619).
export { fallbackChain } from '../text/fallback.js';

export { contrastRatio, relativeLuminance } from './contrast.js';

export {
  type TemplateValue,
  type TemplateValues,
  colorValue,
  faceValue,
  imageValue,
  numberValue,
} from './value-readers.js';

export {
  type FrameOptions,
  type GroupDraft,
  type GroupOptions,
  type ImageDraft,
  type ImageOptions,
  type NodeDraft,
  type NodeOptions,
  type RectDraft,
  type RectOptions,
  type TextDraft,
  type TextOptions,
  type VectorDraft,
  type VectorOptions,
  frame,
  group,
  image,
  rect,
  text,
  vector,
} from './nodes.js';

export {
  type AtLeastTwo,
  type ColorChannels,
  type NonEmpty,
  type RunBoxOptions,
  type RunOptions,
  color,
  font,
  imagePaint,
  linearGradient,
  radialGradient,
  lineBreak,
  run,
  solid,
  stop,
  systemFont,
} from './values.js';

export { TemplateError } from './errors.js';
