/**
 * `@tyto/template-kit` — what a template written in TypeScript composes with.
 *
 * ADR 0005 gave a template two routes, and this one is code: `defineTemplate` pairs a
 * manifest with a function, and `compile` calls that function once per (artwork, format).
 * `@tyto/core/template` supplies the six node builders; this package supplies the layer
 * above them, which the SDK deliberately does not — arrangement.
 *
 * ## The four layers, and where each one lives
 *
 * `docs/template-conventions.md` is the long form, ADR 0047 the decision. In short:
 *
 * 1. **Configurable components and arrangement — here.** {@link stack}, {@link row},
 *    {@link inset}, {@link at}; {@link table}, {@link slotTable}; {@link mark}, {@link textBlock}; the
 *    brief-row readers. Everything here is the same whatever brand draws it: a component
 *    takes every colour, face and size as configuration.
 * 2. **Brand tokens** — colours, type scale, spacing, flat geometry. **Not here**, because
 *    they belong to a brand rather than to a mechanism, and a kit that shipped one would be
 *    deciding somebody else's brand. They live in `packages/templates/templates/_<brand>/`.
 * 3. **Brand presets and parts** — a component's configuration in one brand's look (the
 *    azul session table), and pieces only that brand draws (its owl header). Beside the
 *    tokens, shared between that brand's templates by import.
 * 4. **The template** — composition only: which presets, in what order, where.
 *
 * ## Why this is a package and not a folder in the template pack
 *
 * `@tyto/templates` states its own job narrowly: it is a pack, and what it owns is "the
 * one string that is nobody else's business" — the name of the folder its templates sit
 * in. Arrangement is a library that any template imports, including templates that will
 * never be in that pack, so it gets its own boundary rather than a second reason for that
 * package to change.
 *
 * Pure, like everything a template can reach: no Node, no DOM (ADR 0010).
 */

export {
  type Align,
  type Anchor,
  type Block,
  INSET_PARAMETERS,
  type InsetOptions,
  type InsetParameters,
  type Padding,
  ROW_PARAMETERS,
  type RowOptions,
  type RowParameters,
  STACK_PARAMETERS,
  type StackItem,
  type StackOptions,
  type StackParameters,
  anchorOf,
  firstBaselineOf,
  at,
  block,
  inset,
  insetIn,
  row,
  rowIn,
  sized,
  stack,
  stackIn,
} from './blocks.js';

export {
  AREA_PARAMETERS,
  type AreaBox,
  type AreaChild,
  type AreaDescription,
  type AreaItem,
  type AreaLayoutOptions,
  type AreaOptions,
  type AreaParameters,
  type AreaRepeat,
  type AreaSlot,
  type Float,
  type FloatAnchor,
  type AreaSize,
  type Leaf,
  type Radius,
  area,
  areaIn,
  GUIDE_OUTLINE,
  type RepeatedChild,
  repeat,
  clampedRadii,
} from './area.js';

export {
  CAP_TEXT_PARAMETERS,
  type CapTextOptions,
  type CapTextParameters,
  type CapTextStyle,
  DEFAULT_METRICS,
  type FontMetrics,
  capOffset,
  capText,
  plainRuns,
} from './cap-text.js';

export { richTextOf, slideRichLines, slotRichLines, slotText, trimmed } from './slots.js';

export {
  ARROW_SHAPE_PARAMETERS,
  type ArrowShapeParameters,
  CAPSULE_PATH_PARAMETERS,
  CORNER_BRACKET_PARAMETERS,
  type CapsulePathParameters,
  type CornerBracketParameters,
  type Outline,
  PLUS_PARAMETERS,
  type PlusParameters,
  RULE_PARAMETERS,
  type RuleParameters,
  SHAPE_PARAMETERS,
  type ShapeParameters,
  type Size,
  arrowPath,
  arrowShape,
  capsulePath,
  circlePath,
  cornerBracket,
  cornerBracketPath,
  plus,
  roundedRectPath,
  rule,
  shape,
} from './shapes.js';

export {
  KEEP_TOGETHER_RULES,
  type KeepTogetherRule,
  NO_BREAK_SPACE,
  keepTogether,
  keepTogetherText,
} from './keep-together.js';

export {
  LABEL_EXCEPTIONS,
  LONGEST_LABEL,
  type LabelException,
  type LabelOptions,
  type Labelled,
  labelOf,
  labelOfText,
} from './label.js';

export {
  HIGHLIGHT_WEIGHT,
  type HighlightSpec,
  type HighlightStyle,
  type Highlights,
  type MarkFamily,
  highlights,
  highlightsFromValues,
  richTextOfPlain,
} from './highlight.js';

export { MARK_PARAMETERS, type Mark, type MarkParameters, mark, markIn } from './mark.js';

export {
  BODY_PARAMETERS,
  type BodyOptions,
  type BodyParameters,
  type MarkedSizes,
  bodyBlock,
  bodySize,
} from './body.js';

export {
  type Adjusted,
  BLOCK_COLUMN_PARAMETERS,
  type BlockColumnOptions,
  type BlockColumnParameters,
  type BlockOfKind,
  type BlockScales,
  type Column,
  type ColumnEntry,
  DISTANCE,
  DISTANCES,
  type OrderedBlock,
  type PlacedBlock,
  SIZE,
  SIZES,
  SPACING,
  SPACINGS,
  WEIGHT,
  WEIGHTS,
  blockColumn,
  columnOrder,
  distanceOf,
  entriesInOrder,
  scalesOf,
  sizeOf,
  spacingOf,
  weightOf,
} from './column.js';

export {
  MAIN_LINE_FIT_PARAMETERS,
  type MainLineFitOptions,
  type MainLineFitParameters,
  mainLineScale,
} from './fit.js';

export {
  type Area,
  type ChoiceParameter,
  type LengthParameter,
  type Parameter,
  type ParameterSchema,
  type RatioParameter,
  type ValueOf,
  type ValuesOf,
  parameterValues,
} from './parameters.js';

export { imageHeight } from './image.js';
export {
  type BalanceRequest,
  type Balanced,
  ENUMERATION_CAP,
  type SizeRange,
  balance,
  breakPieces,
  endsOnFunctionWord,
} from './balance.js';
export {
  CHARACTER_WRAP_ENUMERATION_CAP,
  type CharacterWrap,
  type GlueVocabulary,
  glueWords,
  wordsAtBreakableSpaces,
  wrapByCharacters,
} from './character-wrap.js';
export {
  FILL_SIZE_PARAMETERS,
  type FillSizeParameters,
  type FillTry,
  filledSize,
  unfilledShare,
} from './fill-size.js';
export {
  FIT_TEXT_PARAMETERS,
  type Fit,
  type FitPolicy,
  type FitTextParameters,
  fitSizes,
  fitText,
} from './fit-text.js';
export {
  type ColumnExtra,
  type ColumnPiece,
  type ColumnStack,
  type ColumnTuning,
  FITTED_COLUMN_PARAMETERS,
  type FittedColumnParameters,
  fittedColumn,
} from './fitted-column.js';
export {
  type AdjustedContext,
  type RoleSpec,
  type SlideRole,
  flag,
  oneOf,
  roleOf,
} from './slide-role.js';
export {
  HUGGED_TEXT_PARAMETERS,
  type HuggedTextParameters,
  PADDED_CARD_PARAMETERS,
  type PaddedCardPaints,
  type PaddedCardParameters,
  huggedText,
  paddedCard,
} from './hug-card.js';
export {
  LABEL_VALUE_PARAMETERS,
  type LabelValueParameters,
  type LabelValueStyles,
  labelValueRuns,
} from './label-value.js';
export {
  BARE_PICTURE_PARAMETERS,
  type BarePictureParameters,
  FRAMED_PICTURE_PARAMETERS,
  type FramedPictureNames,
  type FramedPictureParameters,
  type FramedPicturePaints,
  PICTURE_BLEND_MODES,
  barePicture,
  frameOutlinePath,
  framedPicture,
} from './picture.js';
export {
  CAROUSEL_FOOTER_PARAMETERS,
  type CarouselFooterParameters,
  type CarouselFooterPieces,
  SIGNATURE_LINE_PARAMETERS,
  type SignatureLineParameters,
  type SignatureStyle,
  carouselFooter,
  signatureLine,
} from './signature.js';

export { type BandedPageOptions, type Seal, bandedPage, reportOverflow, sealed } from './page.js';

export {
  ORPHAN_LIMITS,
  type OrphanLimits,
  type Setting,
  type SettleRequest,
  type Settled,
  type Spaced,
  type WeightedSpacing,
  type WeightsMismatch,
  orphanOf,
  rebreak,
  reportOrphan,
  settle,
  spaceByWeight,
  weightedSpacing,
} from './rhythm.js';

export {
  CARD_PARAMETERS,
  CARD_ROW_PARAMETERS,
  type Card,
  type CardParameters,
  type CardRole,
  type CardRowParameters,
  type CardRowItem,
  type CardSegment,
  type CardSegmentKind,
  type CardStyle,
  type PlacedSegment,
  bandBottom,
  card,
  cardIn,
  cardRow,
  cardRowIn,
  cardSegments,
  naturalCardHeight,
} from './card.js';
export {
  DEEPEST_LEVEL,
  DIVIDER,
  type Level,
  type LevelGap,
  type LevelItem,
  type LevelLook,
  type LevelPart,
  type LevelPosition,
  LEVEL_STACK_PARAMETERS,
  type LevelStackParameters,
  type LevelStackStyle,
  levelStack,
  levelStackIn,
  levelsOf,
} from './levels.js';
export {
  TITLE_BLOCK_PARAMETERS,
  type TitleBlockContent,
  type TitleBlockParameters,
  type TitleBlockStyle,
  type TitleImagePart,
  type TitlePart,
  type TitleRulePart,
  type TitleTextPart,
  titleBlock,
  titleBlockIn,
} from './title-block.js';

export {
  GROWN_TEXT_PARAMETERS,
  type GrownTextParameters,
  type Measure,
  TEXT_PARAMETERS,
  type TextBlockOptions,
  type TextNodeOptions,
  type TextParameters,
  type TextStyle,
  atLeastOne,
  capitals,
  grownTextBlock,
  grownTextIn,
  naturalWidth,
  textBlock,
  textIn,
} from './text.js';

export {
  TEXT_LEAF_PARAMETERS,
  TEXT_LEAF_PRESETS,
  type TextLeafBlock,
  type TextLeafOptions,
  type TextLeafParameters,
  textLeaf,
  textLeafIn,
} from './text-leaf.js';

export { FIELD_SEPARATOR, type RowGroup, fields, lines, plain, rowGroups } from './rows.js';

export {
  type CaptionStyle,
  type CellShape,
  type LabelColumn,
  type LinesColumn,
  type Rewrite,
  type SlotTableColumn,
  type SlotTableContent,
  SLOT_TABLE_PARAMETERS,
  type SlotTableParameters,
  type SlotTableStyle,
  slotTable,
  slotTableIn,
  slotTableStyleWith,
} from './slot-table.js';

export {
  BUTTON_ROW_PARAMETERS,
  type Button,
  type ButtonRowOptions,
  type ButtonRowParameters,
  type ButtonStyle,
  buttonRow,
  buttonRowIn,
  buttonWidth,
} from './button-row.js';

export {
  ARROW_ICON,
  BALLOON_ICON,
  BOOKMARK_ICON,
  HEART_ICON,
  ICON_IN_DISC_PARAMETERS,
  ICON_PARAMETERS,
  type Icon,
  type IconInDiscParameters,
  type IconParameters,
  PAPER_PLANE_ICON,
  icon,
  iconIn,
  iconInDisc,
} from './icons.js';
export {
  SLIDE_COUNTER_PARAMETERS,
  type SlideCounterParameters,
  type SlideCounterStyle,
  slideCounter,
} from './slide-counter.js';

export {
  type Corners,
  type CellPadding,
  type TableCell,
  type TableColumn,
  type TableRow,
  type TableRowKind,
  TABLE_PARAMETERS,
  type TableParameters,
  type TableStyle,
  table,
  tableIn,
  tableStyleWith,
} from './table.js';
