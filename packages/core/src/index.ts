/**
 * @tyto/core — the vocabulary every other package speaks.
 *
 * Today: `Result`, `Diagnostic`, the diagnostic catalog, source ranges, the Scene IR and
 * the visitor that walks it, the `FileSystem` port, and the template manifest with the
 * registry that discovers one per folder. `resolve` and `compile` follow in E3.3 and E4.2.
 * Pure: no Node, no DOM (ADR 0010).
 */

export {
  type DiagnosticCode,
  type DiagnosticCodeDefinition,
  type DiagnosticParams,
  type DiagnosticSeverity,
  diagnosticCodeDefinition,
  diagnosticCodeList,
  diagnosticCodes,
  formatDiagnosticMessage,
  placeholderNames,
} from './diagnostics/codes.js';

export { didYouMean, editDistance } from './diagnostics/suggest.js';

export {
  type Diagnostic,
  type DiagnosticOptions,
  diagnostic,
  hasErrors,
  hasFatal,
  isError,
  isFatal,
  isWarning,
  partitionByFatality,
  sortDiagnostics,
} from './diagnostics/diagnostic.js';

export {
  type Diagnostics,
  type Err,
  type Ok,
  type Result,
  all,
  andThen,
  err,
  fromDiagnostics,
  fromPartial,
  isErr,
  isOk,
  map,
  mapError,
  match,
  ok,
  unwrapOr,
  unwrapOrElse,
  withDiagnostics,
} from './result/result.js';

export type {
  Adjustment as BriefAdjustment,
  Bold,
  Break,
  BriefAst,
  Directive,
  Formula,
  Frontmatter,
  Inline,
  Italic,
  Mark,
  RichText,
  Text,
} from './brief/ast.js';

export { type CompileOptions, compile, compileDeferred } from './brief/compile.js';

export type {
  DirectiveExpander,
  DirectiveResolver,
  ExpandedDirective,
  ExpandedInline,
  ExpansionResult,
} from './brief/directives.js';

export {
  FORMAT_KINDS,
  type FormatCatalogue,
  type FormatDefinition,
  type FormatKind,
  type Formats,
  formatCatalogue,
  formatSchema,
  formatsSchema,
  loadFormats,
  parseFormats,
  undefinedFormats,
} from './config/formats.js';

export { type PieceKind, type TemplatePiece, pieceKinds } from './template/piece-kind.js';

export {
  type DeferredTemplate,
  type Template,
  type TemplateBuild,
  type TemplateAnswer,
  type TemplateCall,
  type ArtworkSummary,
  type PlacedSlot,
  type TemplateContext,
  type TemplateFiles,
  type TemplateReport,
  FILE_PATH_LIMIT,
  MARK_WORD_LIMIT,
  ORPHAN_WORD_LIMIT,
  defineTemplate,
  isDeferredTemplate,
  measureNothing,
  noFiles,
  reportNothing,
  templateReportCodes,
} from './template/define.js';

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
} from './template/brand.js';
export {
  MARK_LAYER_LIMIT,
  MARK_PATH_LIMIT,
  SIGNATURE_LIMIT,
  brandColorsSchema,
  brandIdSchema,
  brandKitSchema,
  brandMarkSchema,
  brandPatternSchema,
  markSchema,
  tonedMarkSchema,
} from './template/brand-schema.js';

export { type RunStyle, type RunsOptions, runsOf } from './template/runs.js';

export {
  type ResolvedValues,
  type SuppliedValue,
  type SuppliedValues,
  resolveValues,
} from './template/declared-values.js';
export {
  type TemplateValue,
  type TemplateValues,
  colorValue,
  faceValue,
  imageValue,
  numberValue,
} from './template/value-readers.js';
export { contrastRatio, relativeLuminance } from './template/contrast.js';

export {
  type ResolveOptions,
  type ResolvedAdjustment,
  type ResolvedAnchor,
  type ResolvedArtwork,
  type ResolvedBrief,
  type ResolvedSlot,
  type SlideBlock,
  type SlotValue,
  listedFormats,
  resolve,
} from './brief/resolve.js';

export { externalArtVariant } from './brief/external-art-files.js';

export type { AssetLayer, AssetResolver } from './ports/asset-resolver.js';

export type { FontFace, FontSource } from './ports/font-source.js';

export type { Trust, TrustAnswer, TrustStore } from './ports/trust-store.js';

export {
  PROJECT_DIRECTORY,
  PROJECT_FILE_NAME,
  type ProjectEntry,
  type ProjectLayer,
  type ProjectAlias,
  type ProjectMember,
  type ProjectNode,
  type ProjectOrigins,
  type ProjectResolveOptions,
  type ResolvedProject,
  projectPaths,
  resolveProject,
} from './project/project.js';

export { ALIAS_BODY_MAX, ALIAS_NAME, ALIASES_KEY, aliasBodyProblem } from './project/aliases.js';
export { fileSafeName } from './project/file-safe-name.js';

export { isAbsolutePath, isInsidePath, resolvePath } from './project/paths.js';

export { DEFAULT_PRESET_TYPES, EXPORT_PRESETS_KEY, type ExportPreset } from './project/presets.js';

export {
  BUILT_IN_DELIVERY,
  type BriefDelivery,
  DELIVERY_BRIEF_EXTENSION,
  DELIVERY_KEY,
  type DeliveryPlan,
  MAXIMUM_DELIVERY_NAME_LENGTH,
  type ResolvedDelivery,
  builtInDelivery,
  deliveryNameOf,
  deliveryOfBrief,
  deliverySizeOf,
  planDelivery,
} from './project/delivery.js';

export {
  ASPECT_RATIOS,
  ASPECT_TOLERANCE,
  DELIVERY_CHECK_STATES,
  type DeliveryCheck,
  type DeliveryCheckInput,
  type DeliveryCheckState,
  type DeliveryExportName,
  type DeliveryExportNamesInput,
  type DeliveryImage,
  aspectOf,
  aspectsText,
  catalogueSizes,
  checkDelivery,
  deliveryExportNames,
} from './project/delivery-check.js';

export {
  DELIVERY_CHECK_COLUMNS,
  DELIVERY_RECORD_FIELDS,
  DELIVERY_RECORD_FILE,
  DELIVERY_RECORD_FOLDER,
  DELIVERY_RECORD_VERSION,
  DELIVERY_ROW_COLUMNS,
  DELIVERY_COPY_FILE,
  DELIVERY_WRITABLE_FIELDS,
  type DeliveryConflict,
  type DeliveryFieldName,
  type DeliveryFieldValue,
  type DeliveryFormatCount,
  type DeliveryRecord,
  type DeliveryRecordField,
  type DeliveryInboundWinner,
  type DeliveryInboundWinners,
  type DeliveryRecordMerge,
  type DeliveryWritableField,
  type IncomingDeliveryFields,
  deliveryCopyText,
  deliveryFileBase,
  deliveryFormatsText,
  deliveryRecordSchema,
  declaredFieldProblem,
  isDeclaredFieldMap,
  isDeliveryDue,
  mergeDeliveryRecord,
  nearFixedField,
  parseDeliveryFormats,
  readDeliveryRecord,
  withDeliveryFileBase,
  writeDeliveryRecord,
} from './project/delivery-record.js';

export {
  PROFILES_DIRECTORY,
  PROFILE_FILE_NAME,
  type ProfileReference,
  type ProfileReferenceRead,
  isPathShaped,
  problemWithFolderName,
  problemWithName,
  profileReferenceOf,
} from './project/profile.js';

export { type Face, type FaceCache, createFaceCache, describeFace } from './text/face.js';

export {
  MINIMUM_SHRINK,
  type LayoutOptions,
  type MeasurableText,
  type TextMeasurement,
  measureText,
  referenceRun,
} from './text/layout.js';

export { isStandaloneOperator } from './text/operators.js';
export { layoutFormula, linearReading } from './text/formula.js';

export type { DirectoryEntry, FileSystem } from './ports/file-system.js';

export {
  type Adjustment,
  type AdjustmentType,
  type DeclaredValue,
  type DeclaredValueType,
  type ExternalArt,
  type ExternalArtSize,
  type ManifestFace,
  type Slot,
  type SlotType,
  type TemplateManifest,
  CLOSES_SLIDES,
  adjustmentSchema,
  adjustmentTypeSchema,
  declaredValueSchema,
  declaredValueTypeSchema,
  externalArtSchema,
  externalArtSize,
  externalArtSizeSchema,
  listsOccurrences,
  manifestFaceSchema,
  parseManifest,
  slotDepth,
  slotSchema,
  slotTypeSchema,
  templateManifestSchema,
} from './template/manifest.js';

export { checkSlotVocabulary } from './template/slot-vocabulary.js';

export {
  type ConfiguredSkeleton,
  type SkeletonManifest,
  briefSkeleton,
  inSkeleton,
  skeletonText,
} from './template/skeleton.js';

export {
  type TemplateFailure,
  type TemplateRegistry,
  type TemplateRoot,
  type UnofferedTemplate,
  loadTemplateRegistry,
} from './template/registry.js';

export {
  type ConfigurationDiagnostic,
  type ConfigurationEntry,
  type ConfigurationFormats,
  type ConfigurationImage,
  type ConfigurationImageResolver,
  type ConfigurationScope,
  type ConfiguredTemplate,
  NO_TEMPLATE_CONFIGURATIONS,
  type ResolveConfigurationsInput,
  type ResolvedConfigurations,
  type TemplateAlias,
  type TemplateConfigurations,
  type TemplateSelection,
  configurationAlias,
  resolveTemplateConfigurations,
} from './template/configurations.js';

export {
  type BriefDefaults,
  type BriefLimit,
  type ConfigurationBrief,
  type ConfigurationEditorRule,
  NO_BRIEF_DEFAULTS,
} from './template/configured-brief.js';

export {
  type LineColumn,
  type LineColumnRange,
  type LineIndex,
  type SourceRange,
  compareRanges,
  createLineIndex,
  emptyRangeAt,
  isEmptyRange,
  lineColumnAt,
  lineColumnAtIndex,
  lineColumnRange,
  lineColumnRangeAtIndex,
  rangeContains,
  rangeContainsRange,
  rangeLength,
  rangesIntersect,
  sliceRange,
  sourceRange,
  unionRanges,
} from './source/range.js';

export {
  type GroupNode,
  type ImageNode,
  type RectNode,
  type SceneNode,
  type TextAlign,
  type TextNode,
  type TextOverflow,
  type FormulaGlyph,
  type FormulaLayout,
  type FormulaRule,
  type FormulaRun,
  type LineBreak,
  type MathItem,
  type RunBox,
  type TextRun,
  type TextSpan,
  type TextVerticalAlign,
  type VectorGeometry,
  type VectorNode,
  groupNodeSchema,
  imageNodeSchema,
  rectNodeSchema,
  sceneNodeSchema,
  textAlignSchema,
  textNodeSchema,
  textOverflowSchema,
  formulaRunSchema,
  lineBreakSchema,
  mathItemSchema,
  runBoxSchema,
  textRunSchema,
  textSpanSchema,
  textVerticalAlignSchema,
  vectorGeometrySchema,
  vectorNodeSchema,
} from './scene/nodes.js';

export {
  type AssetRef,
  type BlendMode,
  type Color,
  type Effect,
  type Fit,
  type FontRef,
  type GradientStop,
  type MaskRef,
  type Paint,
  type Size,
  type Stroke,
  type Transform,
  type UnitPoint,
  assetRefSchema,
  blendModeSchema,
  blendModes,
  colorSchema,
  effectSchema,
  fitSchema,
  fontRefSchema,
  gradientStopSchema,
  identityTransform,
  maskRefSchema,
  paintSchema,
  sizeSchema,
  strokeSchema,
  transformSchema,
  unitPointSchema,
} from './scene/primitives.js';

export {
  type Artwork,
  type Frame,
  type Scene,
  artworkSchema,
  frameSchema,
  isScene,
  parseScene,
  sceneSchema,
} from './scene/scene.js';

export {
  type FrameGuide,
  type GuideArt,
  type GuideBox,
  type GuideLayer,
  type GuideLayerName,
  GUIDE_LAYER_NAMES,
  frameGuideSchema,
  guideArtSchema,
  guideBoxSchema,
  guideLayerSchema,
} from './scene/guide.js';

export { sceneInvariants } from './scene/invariants.js';

export { SVG_MARKUP_WAY_OUT, checkSvgMarkup } from './scene/svg-markup.js';

export {
  type Matrix,
  type Point,
  applyMatrix,
  identityMatrix,
  invertMatrix,
  multiplyMatrix,
  transformMatrix,
} from './scene/matrix.js';

export {
  type FrameVisit,
  type SceneVisitor,
  type VisitContext,
  anchorBox,
  nodeMatrix,
  walk,
  walkFrame,
} from './scene/visitor.js';

export {
  type Bounds,
  type FrameBounds,
  boundsVisitor,
  frameBounds,
  sceneBounds,
  unionBounds,
} from './scene/bounds.js';

export {
  type SceneFontFace,
  type SceneResources,
  fontFaceKey,
  sceneResources,
} from './scene/resources.js';

export {
  GAP_ASSET_URI,
  GAP_COLOR,
  GAP_COLOR_CSS,
  GAP_MARK_SVG,
  gapStampNode,
  gapStampWidth,
} from './scene/gap.js';

export {
  externalArtPlaceholder,
  externalArtSlotOf,
  isExternalArtPlaceholder,
  withExternalArtBoxes,
} from './scene/external-art.js';
