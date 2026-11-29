import type {
  Artwork,
  AssetRef,
  Diagnostic,
  Effect,
  FormulaRun,
  Frame,
  GroupNode,
  ImageNode,
  LineBreak,
  Matrix,
  Paint,
  RectNode,
  RunBox,
  Scene,
  SceneFontFace,
  SceneNode,
  Size,
  Stroke,
  TextNode,
  TextSpan,
  VectorNode,
  VisitContext,
} from '@tyto/core';
import {
  GAP_ASSET_URI,
  SVG_MARKUP_WAY_OUT,
  type SceneVisitor,
  applyMatrix,
  checkSvgMarkup,
  diagnostic,
  fontFaceKey,
  identityMatrix,
  identityTransform,
  invertMatrix,
  multiplyMatrix,
  nodeMatrix,
  walkFrame,
} from '@tyto/core';

import { cssIdSelector, escapeHtml, svgDataUri } from './escape.js';
import { spreadShadowFilter } from './shadow-filter.js';
import { type ShapeContext, type ShapeRegion, shapeDocument } from './svg-shapes.js';
import {
  cssBackgroundSize,
  cssColor,
  cssGradient,
  cssLength,
  cssMatrix,
  cssNumber,
  cssObjectPosition,
  cssRadius,
  isIdentity,
} from './values.js';

/**
 * The Scene IR as one self-contained HTML document per frame (`docs/ir-schema.md`).
 *
 * Two decisions shape everything below.
 *
 * **The output nests, so every element carries only its own transform.** `VisitContext`
 * offers the accumulated matrix, and using it would mean flattening the tree — which
 * would throw away exactly the thing a group is for, since `opacity`, `mix-blend-mode`,
 * `clip` and `mask` on a group are inherited by its children through the DOM and nowhere
 * else. So each element gets `nodeMatrix(node)` and the browser composes them, which is
 * the same composition `walk()` does and is why that helper lives in `core`.
 *
 * **Per-node styling goes in the stylesheet, not in `style=""`.** A mask is a whole SVG
 * document inside a `url()`, and an attribute would have to carry it through HTML
 * escaping — a snapshot full of `&lt;svg` is a snapshot nobody reviews, and the card asks
 * for reviewable ones. Ids in the IR read as paths, so the selector is escaped rather
 * than the id rewritten: `#slide-1\.feed\.copy` still says which node it is.
 */

/**
 * One face a document needs.
 *
 * `SceneFontFace` from `core`, under the name this package has always exported. It was
 * declared here and again in `export-svg`, and the two disagreed — this one carried
 * `font: FontRef`, that one `family: string` — so the same scene produced two lists that
 * could not be compared. `core` owns the shape now, because enumerating it belongs to
 * neither exporter (TYTO-62); the alias stays so that a caller's import keeps working.
 */
export type HtmlFontFace = SceneFontFace;

/**
 * Where the bytes come from. The package is pure (ADR 0010) and reads no files, so
 * whoever loaded the scene answers these; a resolver returning `undefined` is a
 * diagnostic, never a silent gap, because the document has to load offline.
 */
export interface HtmlResources {
  readonly asset?: (ref: AssetRef) => string | undefined;
  readonly font?: (face: HtmlFontFace) => string | undefined;
}

export interface HtmlExportOptions {
  readonly resources?: HtmlResources;
  /** Two spaces of indentation and one node per line. On by default; off for bytes. */
  readonly pretty?: boolean;
}

/** Everything one frame's rendering accumulates besides the markup itself. */
interface Emit {
  readonly frame: Frame;
  readonly resources: HtmlResources;
  readonly rules: string[];
  readonly faces: Map<string, HtmlFontFace>;
  readonly problems: Diagnostic[];
  /** Every node in the scene by id, with the matrix that puts it in its frame. */
  readonly nodes: ReadonlyMap<string, { node: SceneNode; transform: Matrix }>;
  /** `<filter>` elements the stylesheet points at, for the shadows CSS cannot spread. */
  readonly filters: string[];
}

function unsupported(emit: Emit, node: string, feature: string, detail: string): void {
  emit.problems.push(
    diagnostic('E_EXPORT_UNSUPPORTED', { node, feature, detail, exporter: 'export-html' }),
  );
}

function approximated(emit: Emit, node: string, feature: string, detail: string): void {
  emit.problems.push(
    diagnostic('W_EXPORT_APPROXIMATED', { node, feature, detail, exporter: 'export-html' }),
  );
}

/**
 * The bytes for an asset, or the mark that says there were none (ADR 0035).
 *
 * Every caller of this wants a URI — an `<img src>`, a CSS `background-image`, an SVG
 * `<image href>` — so answering with `GAP_ASSET_URI` rather than with nothing puts the gap
 * in all three without a call site learning anything new. It stays an error: the export
 * fails the build, it just does not fail silently and invisibly.
 */
function assetUri(emit: Emit, node: string, ref: AssetRef): string {
  const uri = emit.resources.asset?.(ref);
  if (uri === undefined) {
    emit.problems.push(diagnostic('E_EXPORT_ASSET_UNRESOLVED', { asset: ref.id, node }));
    return GAP_ASSET_URI;
  }
  return uri;
}

/** The SVG renderer's channel back to this one, so both report through the same catalog. */
function shapeContext(emit: Emit): ShapeContext {
  return {
    asset: (ref) => emit.resources.asset?.(ref),
    report: (problem) => {
      if (problem.kind === 'asset') {
        emit.problems.push(
          diagnostic('E_EXPORT_ASSET_UNRESOLVED', { asset: problem.asset, node: problem.node }),
        );
        return;
      }
      unsupported(emit, problem.node, problem.feature, problem.detail);
    },
  };
}

/* -------------------------------------------------------------------------- paints -- */

/**
 * A paint as `background` declarations.
 *
 * A gradient is `background-image` rather than `background`, so a caller can set a colour
 * underneath it; an image paint carries its own `background-size`, which is the same
 * three-way choice `object-fit` makes for an `<image>` node.
 */
function backgroundDeclarations(paint: Paint, emit: Emit, node: string): readonly string[] {
  if (paint.kind === 'solid') return [`background-color: ${cssColor(paint.color)}`];

  if (paint.kind !== 'image') {
    // `cssGradient` answers for exactly the two gradient kinds, and the discriminant
    // above is what tells the compiler so; the fallback is unreachable.
    return [`background-image: ${cssGradient(paint) ?? 'none'}`];
  }

  const uri = assetUri(emit, node, paint.asset);
  return [
    `background-image: url("${uri}")`,
    `background-size: ${cssBackgroundSize(paint.fit)}`,
    'background-position: center',
    'background-repeat: no-repeat',
  ];
}

/* ------------------------------------------------------------------------- effects -- */

function effectDeclarations(
  effects: readonly Effect[],
  context: VisitContext,
  emit: Emit,
): readonly string[] {
  const filters: string[] = [];
  const backdrops: string[] = [];

  for (const effect of effects) {
    if (effect.kind === 'blur') {
      filters.push(`blur(${cssLength(effect.radius)})`);
      continue;
    }
    if (effect.kind === 'background-blur') {
      backdrops.push(`blur(${cssLength(effect.radius)})`);
      continue;
    }
    const inverse = effect.spread === 0 ? undefined : invertMatrix(context.transform);
    if (inverse !== undefined) {
      // Padded by everything that moves the shadow, so a node just outside the frame still
      // casts into it — the region bounds what the filter reads as well as what it writes.
      // A Gaussian is spent three standard deviations out, and the blur is one.
      const reach =
        Math.abs(effect.x) + Math.abs(effect.y) + Math.abs(effect.spread) + effect.blur * 3;
      const id = `tyto-spread-${String(emit.filters.length)}`;
      emit.filters.push(
        spreadShadowFilter(effect, id, padRegion(frameRegion(inverse, emit.frame.size), reach)),
      );
      filters.push(`url(#${id})`);
      continue;
    }
    // No spread, which `drop-shadow()` draws exactly — or a node scaled to nothing, which
    // draws nothing, shadow included, and has no space to invert the frame into.
    filters.push(
      `drop-shadow(${cssLength(effect.x)} ${cssLength(effect.y)} ${cssLength(effect.blur)} ${cssColor(effect.color)})`,
    );
  }

  return [
    ...(filters.length === 0 ? [] : [`filter: ${filters.join(' ')}`]),
    ...(backdrops.length === 0 ? [] : [`backdrop-filter: ${backdrops.join(' ')}`]),
  ];
}

/* ---------------------------------------------------------------------------- mask -- */

/**
 * The box the mask document covers, in the masked node's own coordinates.
 *
 * A node that declares a box is masked over that box and nothing else, because it paints
 * nowhere else. A group declares none and a text may leave a dimension to its content, so
 * the region falls back to the whole frame mapped back into local coordinates — larger
 * than needed and never smaller, which is the only safe direction to be wrong in.
 */
function maskRegion(node: SceneNode, inverse: Matrix, frame: Size): ShapeRegion {
  const box =
    node.kind === 'group'
      ? undefined
      : node.kind === 'text'
        ? node.box.w !== undefined && node.box.h !== undefined
          ? { w: node.box.w, h: node.box.h }
          : undefined
        : node.size;

  if (box !== undefined) return { x: 0, y: 0, w: box.w, h: box.h };
  return frameRegion(inverse, frame);
}

/** The frame mapped back into a node's own coordinates: everything of it that can show. */
function frameRegion(inverse: Matrix, frame: Size): ShapeRegion {
  const corners = [
    { x: 0, y: 0 },
    { x: frame.w, y: 0 },
    { x: frame.w, y: frame.h },
    { x: 0, y: frame.h },
  ].map((corner) => applyMatrix(inverse, corner));

  const xs = corners.map((corner) => corner.x);
  const ys = corners.map((corner) => corner.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);

  return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
}

function padRegion(region: ShapeRegion, margin: number): ShapeRegion {
  return {
    x: region.x - margin,
    y: region.y - margin,
    w: region.w + margin * 2,
    h: region.h + margin * 2,
  };
}

function maskDeclarations(node: SceneNode, context: VisitContext, emit: Emit): readonly string[] {
  const reference = node.mask;
  if (reference === undefined) return [];

  const target = emit.nodes.get(reference.nodeId);
  if (target === undefined) {
    unsupported(emit, node.id, 'a mask', `no node in the scene has the id '${reference.nodeId}'`);
    return [];
  }

  const inverse = invertMatrix(context.transform);
  if (inverse === undefined) {
    approximated(
      emit,
      node.id,
      'a mask on a node scaled to nothing',
      'the node has no invertible transform, so the mask is left off',
    );
    return [];
  }

  const region = maskRegion(node, inverse, emit.frame.size);
  const markup = shapeDocument(
    target.node,
    multiplyMatrix(inverse, target.transform),
    region,
    shapeContext(emit),
  );

  if (markup === '') return [];

  return [
    `mask-image: url("${svgDataUri(markup)}")`,
    `mask-size: ${cssLength(region.w)} ${cssLength(region.h)}`,
    `mask-position: ${cssLength(region.x)} ${cssLength(region.y)}`,
    'mask-repeat: no-repeat',
    `mask-mode: ${reference.mode}`,
  ];
}

/* --------------------------------------------------------------------------- nodes -- */

/**
 * `clip`, which only means something on a node that has a box.
 *
 * A group has no size in the IR, so its element is a 0×0 box its children overflow —
 * `overflow: hidden` on that would hide the entire group rather than clip it. There is
 * nothing to clip to and nothing to clip: a child is inside its own box by construction,
 * so the honest answer is to leave the flag off and say so once.
 */
function clipDeclarations(node: SceneNode, emit: Emit): readonly string[] {
  if (!node.clip) return [];
  if (node.kind !== 'group') return ['overflow: hidden'];

  approximated(
    emit,
    node.id,
    'clip on a group',
    'a group has no box in the IR, so there is nothing to clip to; put the flag on the rect or image that defines the box',
  );
  return [];
}

/** What every node carries, whatever it draws. */
function baseDeclarations(node: SceneNode, context: VisitContext, emit: Emit): string[] {
  const matrix = nodeMatrix(node);

  return [
    ...(isIdentity(matrix) ? [] : [`transform: ${cssMatrix(matrix)}`]),
    ...(node.opacity === 1 ? [] : [`opacity: ${cssNumber(node.opacity)}`]),
    ...(node.blend === 'normal' ? [] : [`mix-blend-mode: ${node.blend}`]),
    ...(node.visible ? [] : ['display: none']),
    ...clipDeclarations(node, emit),
    ...effectDeclarations(node.effects, context, emit),
    ...maskDeclarations(node, context, emit),
  ];
}

function sizeDeclarations(size: Size): readonly string[] {
  return [`width: ${cssLength(size.w)}`, `height: ${cssLength(size.h)}`];
}

/**
 * A solid stroke as an `outline`, offset by where the IR says it sits.
 *
 * `outline` is the only CSS ring that follows `border-radius` without eating into the
 * box the way `border` does, and a negative `outline-offset` is what moves it inwards. A
 * stroke painted with anything but a colour has no CSS ring at all, and the rect is drawn
 * as SVG instead — see `rectHtml`.
 */
function outlineDeclarations(stroke: Stroke): readonly string[] {
  if (stroke.paint.kind !== 'solid') return [];
  const offset =
    stroke.align === 'outside' ? 0 : stroke.align === 'inside' ? -stroke.width : -stroke.width / 2;
  return [
    `outline: ${cssLength(stroke.width)} solid ${cssColor(stroke.paint.color)}`,
    `outline-offset: ${cssLength(offset)}`,
  ];
}

/* ------------------------------------------------------------------------ the sheet -- */

function addRule(emit: Emit, id: string, declarations: readonly string[]): void {
  if (declarations.length === 0) return;
  emit.rules.push(`${cssIdSelector(id)} { ${declarations.join('; ')}; }`);
}

/* ---------------------------------------------------------------------------- text -- */

/** `core`'s key, so a document's faces deduplicate exactly as `sceneResources` counts them. */
const fontKey = fontFaceKey;

function runDeclarations(run: TextSpan, nodeId: string, emit: Emit): string[] {
  emit.faces.set(fontKey({ font: run.font, weight: run.weight, style: run.style }), {
    font: run.font,
    weight: run.weight,
    style: run.style,
  });

  const paint =
    run.color.kind === 'solid'
      ? [`color: ${cssColor(run.color.color)}`]
      : // A gradient has to be painted behind the glyphs and clipped to them; there is no
        // other way to put one inside a letter, and it is what `background-clip` is for.
        [
          ...backgroundDeclarations(run.color, emit, nodeId),
          'background-clip: text',
          'color: transparent',
        ];

  return [
    `font-family: "${run.font.family}"`,
    `font-size: ${cssLength(run.size)}`,
    `font-weight: ${cssNumber(run.weight)}`,
    ...(run.style === 'normal' ? [] : [`font-style: ${run.style}`]),
    ...paint,
    ...(run.decoration === undefined ? [] : [`text-decoration-line: ${run.decoration}`]),
  ];
}

/**
 * The run whose face the node's line boxes are built from: the largest, ties to the first.
 *
 * A block's line box is at least as tall as its **strut** — an invisible zero-width box
 * carrying the block's own font and `line-height` — and a `<div>` that declares neither
 * gets the document's defaults, which is Times New Roman at 16px. That is how a node
 * asking for `lineHeight: 1.45` over a single 15px run laid out at 23.75px per line
 * instead of 21.75: a strut nobody wrote, made of a font nobody bundled.
 *
 * The largest run rather than the first, because the strut has to be the tallest thing in
 * the line or it decides nothing: CSS gives a line box the height of its tallest inline
 * box, so a strut under the biggest run would leave the leading to that run and a node
 * with two sizes would space its lines by whichever one happened to be there. Sized to the
 * largest, every line of the node advances by `lineHeight × that size` — one leading per
 * node, which is the one the IR declares (`docs/ir-schema.md`).
 */
function referenceRun(node: TextNode): TextSpan | FormulaRun | undefined {
  let largest: TextSpan | FormulaRun | undefined;
  for (const run of node.runs) {
    if (run.kind === 'break') continue;
    if (largest === undefined || run.size > largest.size) largest = run;
  }
  return largest;
}

/**
 * `font-family`, `font-size` and `font-weight` for the node itself, so the strut is a face
 * the document actually embeds rather than the browser's default.
 *
 * Every span writes all three of its own, so putting them here changes no run — it only
 * gives the block the metrics its line boxes are measured against.
 */
function strutDeclarations(node: TextNode): string[] {
  const run = referenceRun(node);
  // A node whose runs are all breaks draws nothing, and there is no face to name.
  if (run === undefined) return [];

  return [
    `font-family: "${run.font.family}"`,
    `font-size: ${cssLength(run.size)}`,
    `font-weight: ${cssNumber(run.weight)}`,
  ];
}

const VERTICAL_ALIGN: Readonly<Record<TextNode['valign'], string>> = {
  top: 'flex-start',
  middle: 'center',
  bottom: 'flex-end',
};

function textDeclarations(node: TextNode, emit: Emit, context: VisitContext): string[] {
  if (node.overflow === 'shrink') {
    approximated(
      emit,
      node.id,
      "overflow: 'shrink'",
      'the scene reached this exporter without being measured, so it is clipped like overflow: clip; compile resolves a shrink into the runs when it is given faces (CompileOptions.faces)',
    );
  }

  return [
    ...baseDeclarations(node, context, emit),
    // An absent dimension means "as large as the content needs", which is what
    // `max-content` says; a declared one is a box the text wraps inside.
    `width: ${node.box.w === undefined ? 'max-content' : cssLength(node.box.w)}`,
    ...(node.box.h === undefined ? [] : [`height: ${cssLength(node.box.h)}`]),
    // Only when shown: a later `display` wins, and this one used to undo the `display: none`
    // a hidden node gets above, so a hidden text was drawn (found by TYTO-740's guide layers).
    ...(node.visible ? ['display: flex'] : []),
    'flex-direction: column',
    `justify-content: ${VERTICAL_ALIGN[node.valign]}`,
    `text-align: ${node.align}`,
    // Before `line-height`, because the number below is a multiple of the size above and a
    // reader should meet them in that order.
    ...strutDeclarations(node),
    `line-height: ${cssNumber(node.lineHeight)}`,
    ...(node.letterSpacing === 0 ? [] : [`letter-spacing: ${cssLength(node.letterSpacing)}`]),
    // Runs carry their own spaces and the IR says where the lines end, so neither
    // collapsing whitespace nor breaking on it is this exporter's decision to make.
    'white-space: pre-wrap',
    ...(node.overflow === 'grow' || node.clip ? [] : ['overflow: hidden']),
  ];
}

/**
 * The line block's own style: room for the spacing a browser adds after a line's last glyph.
 *
 * CSS letter-spacing follows every glyph, the last one too, so a centred tracked line is
 * centred with `letterSpacing` of empty space at its end and its ink sits half of that to
 * the left; a right-aligned one stops that much short of the edge (TYTO-491, measured at
 * 2.5 px for 4.9). A negative right margin on the block, which the column flex stretches
 * across the box, widens every line — the ones the browser wraps too — by exactly that
 * space, so the ink is what gets aligned. Left alignment starts where the ink starts and
 * needs nothing, and a wider block would change where it wraps.
 */
function lineBlockStyle(node: TextNode): string {
  if (node.letterSpacing === 0 || (node.align !== 'center' && node.align !== 'right')) return '';
  return ` style="margin-right: ${cssLength(-node.letterSpacing)}"`;
}

/**
 * A line break, and a paragraph's space after it (ADR 0205).
 *
 * The space is an empty block as tall as the space: a block inside the line block ends the
 * line before it and starts the next one after it, so the text grows by exactly that height
 * and nothing else moves. The `<br>` stays in front of it, so an empty line before a
 * paragraph is still drawn — a `<br>` that ends a line box adds none of its own (measured in
 * Chromium: `A<br><block 24px>B` is 84 px at a 30 px line, `A<br><br><block 24px>B` 114).
 */
function breakHtml(run: LineBreak): string {
  return run.space === undefined
    ? '<br>'
    : `<br><span style="display: block; height: ${cssLength(run.space)}"></span>`;
}

function spanHtml(run: TextSpan, nodeId: string, emit: Emit): string {
  const span = `<span style="${escapeHtml(runDeclarations(run, nodeId, emit).join('; '))}">${escapeHtml(run.text)}</span>`;
  return run.box === undefined ? span : boxedHtml(run, run.box, span, nodeId, emit);
}

/**
 * A run's box (ADR 0231) as a span of its own around the run's span.
 *
 * Its own span because a gradient run already spends `background` on its glyphs
 * (`background-clip: text`). The box is not the span's background box: an inline box is as
 * tall as its face's ascent plus descent, and the box ADR 0231 draws reaches `over` above
 * the capitals and `under` below the baseline. So the box is a band painted inside the span
 * — sized and placed from the face's metrics the Scene carries, and padded out where the
 * band reaches past the glyph box — and `box-decoration-break: clone` gives every line the
 * run breaks across a band, padding and radius of its own. The band is an SVG rect so that
 * `radius` rounds the band and not the span's taller box.
 *
 * No metrics, no capitals to measure from: the band is the span's whole padded box, which is
 * what a background on an inline element covers, and the export says so.
 */
function boxedHtml(run: TextSpan, box: RunBox, inner: string, nodeId: string, emit: Emit): string {
  const band = bandOf(run.size, box);
  if (box.metrics === undefined) {
    approximated(
      emit,
      nodeId,
      'a box behind a run',
      "its face's metrics are not in the Scene, so the box covers the run's glyph box rather than reaching from its capitals",
    );
  }
  const radius = box.radius === undefined ? '' : ` rx='${cssNumber(box.radius)}'`;
  const rect = `<svg xmlns='http://www.w3.org/2000/svg'><rect width='100%' height='100%'${radius} fill='${cssColor(box.paint.color)}'/></svg>`;
  const declarations = [
    `font-family: "${run.font.family}"`,
    `font-size: ${cssLength(run.size)}`,
    `font-weight: ${cssNumber(run.weight)}`,
    ...(run.style === 'normal' ? [] : [`font-style: ${run.style}`]),
    `padding: ${cssLength(band.paddingTop)} ${cssLength(box.padding.x)} ${cssLength(band.paddingBottom)}`,
    `background-image: url("data:image/svg+xml,${encodeURIComponent(rect)}")`,
    `background-size: 100% ${band.height === undefined ? '100%' : cssLength(band.height)}`,
    `background-position: 0 ${cssLength(band.top)}`,
    'background-repeat: no-repeat',
    'box-decoration-break: clone',
  ];
  return `<span style="${escapeHtml(declarations.join('; '))}">${inner}</span>`;
}

/**
 * Where a run's box band sits in its span, px. The span's glyph box runs from `ascent` above
 * the baseline to `descent` below it; the band from `capHeight + over` above to `under`
 * below, or to the run's ink where a mark reaches further. Padding grows the span only where the band reaches past the glyph box, because
 * padding cannot be negative; where it does not, the band starts inside the span.
 */
function bandOf(
  size: number,
  box: RunBox,
): { paddingTop: number; paddingBottom: number; top: number; height: number | undefined } {
  const { over, under } = box.padding;
  if (box.metrics === undefined) {
    return { paddingTop: over, paddingBottom: under, top: 0, height: undefined };
  }
  const { ascent, descent, capHeight, ink } = box.metrics;
  // The band reaches `over` above the capitals and `under` below the baseline, unless the run's
  // own marks reach further: then it grows on that side to their ink, so a circumflex or a
  // cedilla is drawn whole on the band and not white on the page (ADR 0235). Out to the next
  // whole pixel past the ink: the row a mark's outline ends in is partly inked, and a band
  // that stopped at the outline left it white on the page (measured: 8 px of a cedilla).
  const above = Math.max(capHeight * size + over, Math.ceil((ink?.ascent ?? 0) * size));
  const below = Math.max(under, Math.ceil((ink?.descent ?? 0) * size));
  // Chromium rounds a face's ascent and descent to whole pixels before it builds a glyph box
  // (measured: 60 and 20 px for Source Sans 3 at 60 px, whose descent is 19.56), so the band
  // is placed from the rounded edges it actually draws from.
  const fromTop = Math.round(ascent * size) - above;
  const fromBottom = Math.round(descent * size) - below;
  return {
    paddingTop: Math.max(0, -fromTop),
    paddingBottom: Math.max(0, -fromBottom),
    top: Math.max(0, fromTop),
    height: above + below,
  };
}

/** A formula's colour as an SVG fill. A gradient or an image is drawn in a solid colour. */
function formulaFill(paint: Paint, nodeId: string, emit: Emit): string {
  if (paint.kind === 'solid') return cssColor(paint.color);
  approximated(
    emit,
    nodeId,
    `a formula painted with ${paint.kind}`,
    'a formula is drawn in one solid colour: the first stop of a gradient, black for an image',
  );
  const first = paint.kind === 'image' ? undefined : paint.stops[0];
  return first === undefined ? '#000000' : cssColor(first.color);
}

/**
 * A formula, drawn where core placed it (ADR 0206).
 *
 * An inline-block exactly the formula's box, so the browser's line box grows by what layout
 * added to the line, holding an `<svg>` whose user space has its origin on the baseline: every
 * piece and rule goes at the coordinates the IR gives, as `export-svg` draws them. The block
 * holds no line of its own, so its baseline is its bottom edge, and `vertical-align` lowers it
 * by the descent. A formula nobody laid out is drawn as its linear reading.
 */
function formulaHtml(run: FormulaRun, nodeId: string, emit: Emit): string {
  const layout = run.layout;
  if (layout === undefined) {
    return spanHtml({ ...run, kind: 'text' }, nodeId, emit);
  }
  const height = layout.ascent + layout.descent;
  const glyphs = layout.glyphs.map((glyph) => {
    emit.faces.set(fontKey(glyph), { font: glyph.font, weight: glyph.weight, style: glyph.style });
    const style = glyph.style === 'normal' ? '' : ` font-style="${glyph.style}"`;
    return `<text x="${cssNumber(glyph.x)}" y="${cssNumber(glyph.y)}" font-family="${escapeHtml(`"${glyph.font.family}"`)}" font-size="${cssNumber(glyph.size)}" font-weight="${cssNumber(glyph.weight)}"${style}>${escapeHtml(glyph.text)}</text>`;
  });
  const rules = layout.rules.map(
    (rule) =>
      `<rect x="${cssNumber(rule.x)}" y="${cssNumber(rule.y)}" width="${cssNumber(rule.width)}" height="${cssNumber(rule.thickness)}"/>`,
  );
  const box = `display: inline-block; width: ${cssLength(layout.width)}; height: ${cssLength(height)}; vertical-align: ${cssLength(-layout.descent)}`;
  const svg = `<svg width="${cssNumber(layout.width)}" height="${cssNumber(height)}" viewBox="0 ${cssNumber(-layout.ascent)} ${cssNumber(layout.width)} ${cssNumber(height)}" fill="${formulaFill(run.color, nodeId, emit)}" style="display: block; overflow: visible; white-space: pre">${[...glyphs, ...rules].join('')}</svg>`;
  return `<span class="tyto-formula" style="${box}">${svg}</span>`;
}

function textHtml(node: TextNode, emit: Emit): string {
  const spans = node.runs
    .map((run) => {
      switch (run.kind) {
        case 'break':
          return breakHtml(run);
        case 'formula':
          return formulaHtml(run, node.id, emit);
        case 'text':
          return spanHtml(run, node.id, emit);
      }
    })
    .join('');
  return `<div${lineBlockStyle(node)}>${spans}</div>`;
}

/* ------------------------------------------------------------------- the node kinds -- */

function attributesFor(node: SceneNode): string {
  const name = node.name === undefined ? '' : ` data-name="${escapeHtml(node.name)}"`;
  return ` id="${escapeHtml(node.id)}" class="tyto-node"${name}`;
}

function radiusDeclaration(radius: RectNode['radius']): readonly string[] {
  const value = cssRadius(radius);
  return value === undefined ? [] : [`border-radius: ${value}`];
}

function rectHtml(node: RectNode, context: VisitContext, emit: Emit): string {
  // A stroke painted with a gradient or an image has no CSS ring, so the whole rect drops
  // to the SVG renderer the masks already use rather than losing the paint.
  if (node.stroke !== undefined && node.stroke.paint.kind !== 'solid') {
    if (node.stroke.align !== 'center') {
      approximated(
        emit,
        node.id,
        `a ${node.stroke.align} stroke that is not a colour`,
        'the rect is drawn as SVG to keep the paint, and an SVG stroke straddles the outline; it is drawn centred',
      );
    }
    return svgRectHtml(node, context, emit);
  }

  addRule(emit, node.id, [
    ...baseDeclarations(node, context, emit),
    ...sizeDeclarations(node.size),
    ...(node.fill === undefined ? [] : backgroundDeclarations(node.fill, emit, node.id)),
    ...radiusDeclaration(node.radius),
    ...(node.stroke === undefined ? [] : outlineDeclarations(node.stroke)),
  ]);

  return `<div${attributesFor(node)}></div>`;
}

function svgRectHtml(node: RectNode, context: VisitContext, emit: Emit): string {
  addRule(emit, node.id, [
    ...baseDeclarations(node, context, emit),
    ...sizeDeclarations(node.size),
  ]);

  // The wrapper div already carries the transform, the opacity and the mask, so the SVG
  // draws the shape alone, at the origin, at the node's own size.
  const bare = { ...node, transform: identityTransform, opacity: 1, effects: [] };
  const markup = shapeDocument(
    bare,
    identityMatrix,
    { x: 0, y: 0, w: node.size.w, h: node.size.h },
    shapeContext(emit),
  );

  return `<div${attributesFor(node)}>${markup}</div>`;
}

function imageHtml(node: ImageNode, context: VisitContext, emit: Emit): string {
  const uri = assetUri(emit, node.id, node.asset);

  addRule(emit, node.id, [
    ...baseDeclarations(node, context, emit),
    ...sizeDeclarations(node.size),
    `object-fit: ${node.fit === 'fill' ? 'fill' : node.fit}`,
    `object-position: ${cssObjectPosition(node.position)}`,
  ]);

  return `<img${attributesFor(node)} src="${escapeHtml(uri)}" alt="">`;
}

function vectorHtml(node: VectorNode, context: VisitContext, emit: Emit): string {
  // `parseScene` already refused this, so a scene that reaches here with it was built some
  // other way; the node keeps its box and draws nothing, because drawing the markup is the
  // harm (ADR 0068). `export-svg` runs the same function and answers the same way.
  const refused = node.geometry.kind === 'svg' ? checkSvgMarkup(node.geometry.markup) : undefined;
  if (refused !== undefined) {
    unsupported(
      emit,
      node.id,
      'SVG markup outside the subset ADR 0068 admits',
      `it carries ${refused}; ${SVG_MARKUP_WAY_OUT}`,
    );
  }
  const paint =
    node.geometry.kind === 'svg' && refused === undefined ? svgGeometryPaint(node, emit) : [];

  addRule(emit, node.id, [
    ...baseDeclarations(node, context, emit),
    ...sizeDeclarations(node.size),
    ...paint,
  ]);

  if (node.geometry.kind === 'svg') {
    // The file is inlined as it stands — `checkSvgMarkup` has accepted it as flat geometry
    // that names nothing and can be named by nothing — and the stylesheet stretches it to
    // the node's box, which is the one thing the file cannot know.
    return `<div${attributesFor(node)}>${refused === undefined ? node.geometry.markup : ''}</div>`;
  }

  const fill = node.fill === undefined ? '' : svgPaintAttribute('fill', node.fill, node, emit);
  const stroke =
    node.stroke === undefined
      ? ''
      : `${svgPaintAttribute('stroke', node.stroke.paint, node, emit)} stroke-width="${cssNumber(node.stroke.width)}"`;
  const rule = node.geometry.fillRule === 'nonzero' ? '' : ` fill-rule="${node.geometry.fillRule}"`;

  return `<svg${attributesFor(node)} viewBox="0 0 ${cssNumber(node.size.w)} ${cssNumber(node.size.h)}"><path d="${escapeHtml(node.geometry.d)}"${rule}${fill}${stroke}/></svg>`;
}

/**
 * A vector's own `fill`/`stroke` over inline SVG markup, which the markup may override.
 *
 * CSS `fill` and `stroke` inherit into an inline SVG, so a solid paint reaches every
 * shape that did not set its own. A gradient does not inherit that way — it would need a
 * `<defs>` inside markup this package may not rewrite — so it is reported rather than
 * silently dropped.
 */
function svgGeometryPaint(node: VectorNode, emit: Emit): readonly string[] {
  const declarations: string[] = [];

  for (const [property, paint] of [
    ['fill', node.fill],
    ['stroke', node.stroke?.paint],
  ] as const) {
    if (paint === undefined) continue;
    if (paint.kind === 'solid') {
      declarations.push(`${property}: ${cssColor(paint.color)}`);
      continue;
    }
    approximated(
      emit,
      node.id,
      `a ${property} that is not a colour over inline SVG markup`,
      'the markup carries its own paint and this package does not rewrite it, so the IR paint is left off',
    );
  }

  if (node.stroke !== undefined) declarations.push(`stroke-width: ${cssNumber(node.stroke.width)}`);
  return declarations;
}

function svgPaintAttribute(
  attribute: 'fill' | 'stroke',
  paint: Paint,
  node: VectorNode,
  emit: Emit,
): string {
  if (paint.kind === 'solid') {
    const alpha = paint.color.a === 1 ? '' : ` ${attribute}-opacity="${cssNumber(paint.color.a)}"`;
    return ` ${attribute}="${cssColor({ ...paint.color, a: 1 })}"${alpha}`;
  }
  approximated(
    emit,
    node.id,
    `a ${attribute} that is not a colour on a path`,
    'gradients on a path arrive with export-svg (E5.2); the paint is left off here',
  );
  return ` ${attribute}="none"`;
}

function groupHtml(
  node: GroupNode,
  context: VisitContext,
  emit: Emit,
  children: readonly string[],
): string {
  addRule(emit, node.id, baseDeclarations(node, context, emit));
  // A group has no box in the IR, so it gets none here either: `overflow: visible` on a
  // zero-sized box is what lets children sit wherever their own transforms put them.
  return `<div${attributesFor(node)}>${children.join('')}</div>`;
}

/* --------------------------------------------------------------------- the document -- */

function frameDeclarations(frame: Frame, emit: Emit): readonly string[] {
  return [
    `width: ${cssLength(frame.size.w)}`,
    `height: ${cssLength(frame.size.h)}`,
    ...(frame.background === undefined
      ? []
      : backgroundDeclarations(frame.background, emit, `${emit.frame.format} frame`)),
  ];
}

function fontFaceRules(emit: Emit): readonly string[] {
  return [...emit.faces.values()]
    .sort((left, right) => fontKey(left).localeCompare(fontKey(right)))
    .flatMap((face) => {
      const uri = emit.resources.font?.(face);
      if (uri === undefined) {
        emit.problems.push(
          diagnostic('E_EXPORT_FONT_UNRESOLVED', {
            font: `${face.font.family} ${String(face.weight)} ${face.style}`,
          }),
        );
        return [];
      }
      return [
        `@font-face { font-family: "${face.font.family}"; font-weight: ${cssNumber(face.weight)}; font-style: ${face.style}; src: url("${uri}"); }`,
      ];
    });
}

/**
 * The rules every document starts with.
 *
 * `position: absolute` on every node and `transform-origin: 0 0` under it are what make
 * the matrix mean what the IR means: the element's own coordinates start at its parent's
 * origin, and the matrix moves them from there.
 */
const RESET = [
  '* { margin: 0; padding: 0; border: 0; box-sizing: border-box; }',
  'html, body { background: transparent; }',
  '.tyto-frame { position: relative; overflow: hidden; }',
  '.tyto-node { position: absolute; left: 0; top: 0; transform-origin: 0 0; }',
  '.tyto-node > svg { display: block; width: 100%; height: 100%; }',
];

const FILTERS_RULE = '.tyto-filters { position: absolute; }';

const INDENT = '      ';

function document(title: string, styles: readonly string[], body: string, pretty: boolean): string {
  const sheet = pretty ? styles.map((rule) => `${INDENT}${rule}`).join('\n') : styles.join('');
  const head = pretty
    ? `  <head>\n    <meta charset="utf-8">\n    <title>${escapeHtml(title)}</title>\n    <style>\n${sheet}\n    </style>\n  </head>`
    : `<head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${sheet}</style></head>`;
  const bodyMarkup = pretty ? `  <body>\n    ${body}\n  </body>` : `<body>${body}</body>`;

  return pretty
    ? `<!doctype html>\n<html>\n${head}\n${bodyMarkup}\n</html>\n`
    : `<!doctype html><html>${head}${bodyMarkup}</html>`;
}

/** Every node in the scene by id, with the matrix that puts it in its own frame. */
function indexNodes(scene: Scene): Map<string, { node: SceneNode; transform: Matrix }> {
  const index = new Map<string, { node: SceneNode; transform: Matrix }>();

  const collector: SceneVisitor<undefined> = {
    group: (node, context) => {
      index.set(node.id, { node, transform: context.transform });
      return undefined;
    },
    rect: (node, context) => {
      index.set(node.id, { node, transform: context.transform });
      return undefined;
    },
    text: (node, context) => {
      index.set(node.id, { node, transform: context.transform });
      return undefined;
    },
    image: (node, context) => {
      index.set(node.id, { node, transform: context.transform });
      return undefined;
    },
    vector: (node, context) => {
      index.set(node.id, { node, transform: context.transform });
      return undefined;
    },
  };

  for (const artwork of scene.artworks) {
    for (const frame of artwork.frames) walkFrame(scene, artwork, frame, collector);
  }

  return index;
}

export interface HtmlFrame {
  readonly artwork: Artwork;
  readonly frame: Frame;
  readonly html: string;
}

/**
 * One frame as a document, plus everything the exporter had to say about it.
 *
 * The problems come back beside the string rather than replacing it: a warning is a
 * document that still renders (ADR 0013), and even an error leaves markup a human can
 * open to see what went missing.
 */
export function renderFrame(
  scene: Scene,
  artwork: Artwork,
  frame: Frame,
  options: HtmlExportOptions,
  nodes: ReadonlyMap<string, { node: SceneNode; transform: Matrix }>,
): { html: string; problems: readonly Diagnostic[] } {
  const emit: Emit = {
    frame,
    resources: options.resources ?? {},
    rules: [],
    faces: new Map(),
    problems: [],
    nodes,
    filters: [],
  };

  const visitor: SceneVisitor<string> = {
    group: (node, context, children) => groupHtml(node, context, emit, children),
    rect: (node, context) => rectHtml(node, context, emit),
    image: (node, context) => imageHtml(node, context, emit),
    vector: (node, context) => vectorHtml(node, context, emit),
    text: (node, context) => {
      addRule(emit, node.id, textDeclarations(node, emit, context));
      return `<div${attributesFor(node)}>${textHtml(node, emit)}</div>`;
    },
  };

  const children = walkFrame(scene, artwork, frame, visitor).join('');
  const frameId = `${artwork.id}:${frame.format}`;

  // The faces are only known once every run has been visited, so the `@font-face` rules
  // are built last and put first — which is also the order a browser wants them in.
  const styles = [
    ...RESET,
    ...fontFaceRules(emit),
    `.tyto-frame { ${frameDeclarations(frame, emit).join('; ')}; }`,
    ...(emit.filters.length === 0 ? [] : [FILTERS_RULE]),
    ...emit.rules,
  ];

  // Before the frame and out of its flow, so it moves nothing. `display: none` would be
  // simpler, and Firefox stops resolving `url(#…)` into an SVG that is not rendered.
  const filters =
    emit.filters.length === 0
      ? ''
      : `<svg class="tyto-filters" width="0" height="0" aria-hidden="true"><defs>${emit.filters.join('')}</defs></svg>`;
  const body = `${filters}<div class="tyto-frame">${children}</div>`;

  return {
    html: document(frameId, styles, body, options.pretty ?? true),
    problems: emit.problems,
  };
}

export { indexNodes };
