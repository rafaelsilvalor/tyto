import type { RichText } from './ast.js';
import type { ResolvedAnchor, ResolvedBrief, ResolvedSlot } from './resolve.js';
import { type FormatCatalogue, undefinedFormats } from '../config/formats.js';
import { type Diagnostic, diagnostic, hasFatal } from '../diagnostics/diagnostic.js';
import { type Diagnostics, type Result, err, withDiagnostics } from '../result/result.js';
import type { SceneNode, TextNode } from '../scene/nodes.js';
import type { FaceCache } from '../text/face.js';
import { measureText } from '../text/layout.js';
import { withBoxMetrics } from '../text/box-metrics.js';
import { originOf } from '../text/origin.js';
import type { SourceRange } from '../source/range.js';
import type { AssetRef, FontRef, Paint } from '../scene/primitives.js';
import {
  externalNodesOf,
  guideOf,
  inlineArtCanvases,
  slotNodesOf,
  withExternalArtEmptied,
  withGuideAreas,
} from './guide.js';
import { externalArtSlotOf, withExternalArtBoxes } from '../scene/external-art.js';
import { gapStampNode } from '../scene/gap.js';
import { type Artwork, type Frame, type Scene, parseScene } from '../scene/scene.js';
import { TemplateError } from '../template/errors.js';
import {
  type DeferredTemplate,
  type Template,
  type ArtworkSummary,
  type PlacedSlot,
  type TemplateContext,
  type TemplateFiles,
  type TemplateReport,
  measureNothing,
  noFiles,
} from '../template/define.js';
import { type TemplateManifest, externalArtSize } from '../template/manifest.js';
import { type SuppliedValues, resolveValues } from '../template/declared-values.js';
import type { TemplateValues } from '../template/value-readers.js';
import { type BrandKit, noBrandKit } from '../template/brand.js';

/**
 * `ResolvedBrief` × template → `Scene` (`docs/architecture.md`, compile stage).
 *
 * The last stage that knows what a brief is. It expands the repeatable slot into one
 * `Artwork` per occurrence, calls the template once per (artwork, format), collects the
 * fonts and assets the result reached for, and hands the whole thing to `parseScene` —
 * because a template is code, and code that produces IR is exactly the code whose output
 * has to be validated rather than trusted.
 *
 * Nothing a template throws escapes (ADR 0014): a `TemplateError` carries the diagnostic
 * it wanted, and anything else is a bug in third-party code and becomes
 * `E_TEMPLATE_CRASH`. A broken template produces diagnostics, never a crash.
 *
 * **And it stamps a frame the brief could not fill.** A required slot the brief left unset
 * used to stop this stage before it started, because an artwork with a hole where the
 * manifest promised content looks finished (ADR 0025). Since ADR 0035 the artwork is built
 * and marked: `gapStampNode` goes on every frame, after the template's own children, so
 * the incompleteness is in the exported bytes and not only in the problems panel. This
 * stage is where it happens because it is the last one that reads a `ResolvedBrief` and
 * the first that holds a `Frame`.
 */

/** `slide-1.feed` — unique per artwork *and* per format; either alone collides. */
function idPrefixOf(artworkId: string, format: string): string {
  return `${artworkId}.${format}`;
}

function crash(template: string, cause: unknown): Diagnostic {
  if (cause instanceof TemplateError) return cause.diagnostic;
  return diagnostic('E_TEMPLATE_CRASH', {
    template,
    problem: cause instanceof Error ? cause.message : String(cause),
  });
}

function paintAssets(paint: Paint | undefined): AssetRef[] {
  return paint?.kind === 'image' ? [paint.asset] : [];
}

/**
 * The fonts and assets a built frame reached for.
 *
 * Collected from the scene rather than from the `ResolvedBrief`, because what has to be
 * declared is what the scene references: an asset `resolve` found and the template chose
 * not to draw belongs in neither list.
 */
function collect(
  nodes: readonly SceneNode[],
  fonts: Map<string, FontRef>,
  assets: Map<string, AssetRef>,
): void {
  for (const node of nodes) {
    switch (node.kind) {
      case 'group':
        collect(node.children, fonts, assets);
        break;
      case 'text':
        for (const run of node.runs) {
          if (run.kind === 'break') continue;
          const glyphFonts = run.kind === 'formula' ? (run.layout?.glyphs ?? []) : [];
          for (const font of [run.font, ...glyphFonts.map((glyph) => glyph.font)]) {
            fonts.set(`${font.family}|${font.source}|${font.path ?? ''}`, font);
          }
          for (const asset of paintAssets(run.color)) assets.set(asset.id, asset);
        }
        break;
      case 'image':
        assets.set(node.asset.id, node.asset);
        break;
      case 'rect':
      case 'vector':
        for (const asset of [...paintAssets(node.fill), ...paintAssets(node.stroke?.paint)]) {
          assets.set(asset.id, asset);
        }
        break;
    }
  }
}

/* -------------------------------------------------------------------------- layout -- */

/**
 * The slot a run came from, found by containment.
 *
 * `text/origin.ts` remembers the range of the inline that produced each run, and a slot's
 * own range covers the whole directive the author wrote — so the inline's range sits inside
 * exactly one of them. Containment rather than equality because a slot's value is many
 * inlines: `**Turma** nova` is three.
 */
function slotAt(
  range: SourceRange,
  slots: Readonly<Record<string, ResolvedSlot>>,
): ResolvedSlot | undefined {
  for (const slot of Object.values(slots)) {
    if (slot.range === undefined) continue;
    if (slot.range.start <= range.start && range.end <= slot.range.end) return slot;
  }
  return undefined;
}

/** The slot a text node's content came from, when a run of it came from one. */
function textSlotOf(
  node: TextNode,
  slots: Readonly<Record<string, ResolvedSlot>>,
): string | undefined {
  for (const run of node.runs) {
    const range = originOf(run);
    const slot = range === undefined ? undefined : slotAt(range, slots);
    if (slot !== undefined) return slot.name;
  }
  return undefined;
}

/** Where a text node's content came from, for the diagnostic that has to name it. */
function provenance(
  node: TextNode,
  slots: Readonly<Record<string, ResolvedSlot>>,
): { name: string; range?: SourceRange } {
  for (const run of node.runs) {
    const range = originOf(run);
    if (range === undefined) continue;
    const slot = slotAt(range, slots);
    // The slot's own range, not the run's: a warning about text that does not fit is about
    // the whole answer the author gave, and highlighting one word inside it reads as a
    // complaint about that word.
    if (slot?.range !== undefined) return { name: slot.name, range: slot.range };
  }
  // A template that invented its own text has no directive to point at, and the node id is
  // the only name it has. Said plainly rather than dressed up as a slot that exists.
  return { name: node.id };
}

/**
 * What the face checks of one compile have already said, so a face is reported once per
 * place in the brief and not once per format or per artwork that draws the same words.
 */
interface FaceReport {
  readonly template: string;
  readonly seen: Set<string>;
}

/**
 * `E_FONT_FACE_UNAVAILABLE` for every run whose face the font source cannot answer (ADR 0110).
 *
 * Read from the runs as the template built them, before layout rewrites them: the range is
 * the inline that asked for the face — `*this*`, not the whole directive — and `originOf`
 * only knows the run objects `runsOf` made. The label is the one `E_EXPORT_FONT_UNRESOLVED`
 * prints, so the two read as the same face.
 */
function reportUnavailableFaces(
  node: TextNode,
  faces: FaceCache,
  report: FaceReport,
  problems: Diagnostic[],
): void {
  for (const run of node.runs) {
    if (run.kind !== 'text') continue;
    const face = { family: run.font.family, weight: run.weight, style: run.style };
    if (faces.get(face) !== undefined) continue;

    const font = `${face.family} ${String(face.weight)} ${face.style}`;
    const range = originOf(run);
    const key = `${font}|${range === undefined ? '' : `${String(range.start)}-${String(range.end)}`}`;
    if (report.seen.has(key)) continue;
    report.seen.add(key);

    problems.push(
      diagnostic(
        'E_FONT_FACE_UNAVAILABLE',
        { font, template: report.template },
        range === undefined ? {} : { range },
      ),
    );
  }
}

/**
 * Lays out every text node of a frame and reports the ones that still do not fit.
 *
 * Two things change in the node. The runs arrive with every line break decided, which is
 * what lets `export-svg` draw the same lines `export-html` does (ADR 0019). And a node
 * whose `overflow` was `'shrink'` becomes `'clip'`, because the shrink has now *happened* —
 * leaving the intent in the IR would have the exporter warn that nobody measured it.
 */
function layoutText(
  nodes: readonly SceneNode[],
  faces: FaceCache,
  slots: Readonly<Record<string, ResolvedSlot>>,
  format: string,
  report: FaceReport,
  problems: Diagnostic[],
): SceneNode[] {
  return nodes.map((node): SceneNode => {
    if (node.kind === 'group') {
      return {
        ...node,
        children: layoutText(node.children, faces, slots, format, report, problems),
      };
    }
    if (node.kind !== 'text') return node;

    // Before the early return below: a face nobody can answer is exactly the node that is
    // not measured, and the one whose export is going to fail.
    reportUnavailableFaces(node, faces, report, problems);

    const boxed = withBoxMetrics(node, faces);
    const measured = measureText(boxed, faces);
    // No face, no measurement: the node keeps the lines its template wrote.
    if (measured === undefined) return boxed;

    if (measured.missing !== undefined && measured.missing.length > 0) {
      const { name, range } = provenance(node, slots);
      const font = node.runs.find((run) => run.kind === 'text')?.font.family ?? '';
      problems.push(
        diagnostic(
          'W_GLYPH_MISSING',
          { slot: name, glyphs: measured.missing.join(' '), font, format },
          range === undefined ? {} : { range },
        ),
      );
    }

    if (measured.overflow > 0 && node.overflow !== 'grow') {
      const { name, range } = provenance(node, slots);
      problems.push(
        diagnostic(
          'W_TEXT_OVERFLOW',
          // Rounded to a whole pixel: the number is there to say how badly, and a
          // warning that reads "by 3.7431640625px" is a warning nobody finishes.
          { slot: name, overflow: Math.round(measured.overflow), format },
          range === undefined ? {} : { range },
        ),
      );
    }

    return {
      ...boxed,
      runs: [...measured.runs],
      ...(node.overflow === 'shrink' ? { overflow: 'clip' as const } : {}),
    };
  });
}

/**
 * `slots` as `format` draws them: each external slot's own file for `format` in place of the
 * cited one when `resolve` found it (ADR 0222), and each placeholder of missing external art
 * sized for `format` from the manifest's declaration (ADR 0220), so a template sizes it as it
 * sizes a picture (ADR 0158). Only external slots are touched.
 */
function withExternalArtSizes(
  slots: Readonly<Record<string, ResolvedSlot>>,
  manifest: TemplateManifest,
  format: string,
  copies: ResolvedBrief['externalArt'],
): Readonly<Record<string, ResolvedSlot>> {
  let drawn: Record<string, ResolvedSlot> | undefined;
  for (const [name, slot] of Object.entries(slots)) {
    if (slot.value.kind !== 'image') continue;
    const copy =
      manifest.slots[name]?.external === undefined ? undefined : copies?.[name]?.[format];
    if (copy !== undefined) {
      drawn ??= { ...slots };
      drawn[name] = { ...slot, value: { kind: 'image', asset: copy } };
      continue;
    }
    const placeholderOf = externalArtSlotOf(slot.value.asset);
    const declared = manifest.slots[placeholderOf ?? ''];
    if (placeholderOf === undefined || declared === undefined) continue;
    const size = externalArtSize(declared, format);
    if (size === undefined) continue;
    drawn ??= { ...slots };
    drawn[name] = { ...slot, value: { kind: 'image', asset: { ...slot.value.asset, size } } };
  }
  return drawn ?? slots;
}

/**
 * `E_EXTERNAL_ART_ASPECT` for every format a `full` slot's declared size does not keep the
 * proportion of (ADR 0220). Checked here because the format's size is the project's
 * `formats.yaml`, which the manifest's own parse never sees; within a pixel, for rounding.
 */
function externalArtAspectProblems(
  resolved: ResolvedBrief,
  manifest: TemplateManifest,
  catalogue: FormatCatalogue,
): Diagnostic[] {
  const problems: Diagnostic[] = [];
  for (const [slot, declared] of Object.entries(manifest.slots)) {
    if (declared.external?.kind !== 'full') continue;
    for (const format of resolved.formats) {
      const art = externalArtSize(declared, format);
      const canvas = catalogue.sizeOf(format);
      if (art === undefined || canvas === undefined) continue;
      const expected = (art.w * canvas.h) / canvas.w;
      if (Math.abs(art.h - expected) < 1) continue;
      const range = resolved.slots[slot]?.range;
      problems.push(
        diagnostic(
          'E_EXTERNAL_ART_ASPECT',
          {
            slot,
            template: manifest.name,
            width: art.w,
            height: art.h,
            format,
            formatWidth: canvas.w,
            formatHeight: canvas.h,
            expected: Math.round(expected),
          },
          range === undefined ? {} : { range },
        ),
      );
    }
  }
  return problems;
}

/** The adjustments of one slot, flattened the way a template wants to read them. */
function flatten(slot: ResolvedSlot | undefined): Readonly<Record<string, string | true>> {
  const flat: Record<string, string | true> = {};
  for (const adjustment of slot?.adjustments ?? []) {
    flat[adjustment.name] = adjustment.value ?? true;
  }
  return flat;
}

interface Plan {
  readonly id: string;
  readonly index: number;
  /** Where the brief wrote this artwork's occurrence — what a template's report points at. */
  readonly range?: SourceRange;
  readonly slots: Readonly<Record<string, ResolvedSlot>>;
  readonly adjustments: Readonly<Record<string, string | true>>;
  /** Whether a required slot is unset for this artwork, so its frames carry the stamp. */
  readonly gap: boolean;
  /** This artwork's blocks in drawing order (ADR 0225), for `context.order`. */
  readonly order: readonly PlacedSlot[];
}

/** Written slots by where the brief wrote them; a slot with no range was never written. */
function byPosition(slots: Iterable<ResolvedSlot>): ResolvedSlot[] {
  return [...slots]
    .filter((slot) => slot.range !== undefined)
    .sort((left, right) => (left.range?.start ?? 0) - (right.range?.start ?? 0));
}

/** A slot and, for a `multiple` one, every value beside it (ADR 0207, ADR 0227). */
const eachOccurrence = (slot: ResolvedSlot): readonly ResolvedSlot[] => slot.occurrences ?? [slot];

/**
 * An artwork's blocks in drawing order (ADR 0225, ADR 0227): the shared slots written before the
 * first slide, then the slide's own with the shared blocks it placed by an empty directive among
 * them, by position, then the shared slots written after a slide — `resolve` keeps a `shared`
 * slot written after a slide as that slide's own unless `::comum` closed the slides, so what is
 * shared and after one is either after `::comum` or a slot without `per`. A slide's own block
 * adds to a shared one of its name; a shared block the slide placed is drawn there only.
 */
function orderOf(
  shared: Readonly<Record<string, ResolvedSlot>>,
  own: Readonly<Record<string, ResolvedSlot>>,
  firstSlide: SourceRange | undefined,
  anchors: readonly ResolvedAnchor[] = [],
): readonly PlacedSlot[] {
  const placed = (slot: ResolvedSlot, place: PlacedSlot['place']): PlacedSlot => ({
    name: slot.name,
    place,
    slot,
  });
  const anchored = new Set(anchors.map((anchor) => anchor.slot.range?.start));
  const before: PlacedSlot[] = [];
  const after: PlacedSlot[] = [];
  for (const slot of byPosition(Object.values(shared).flatMap(eachOccurrence))) {
    if (anchored.has(slot.range?.start)) continue;
    const isBefore = firstSlide === undefined || (slot.range?.start ?? 0) < firstSlide.start;
    (isBefore ? before : after).push(placed(slot, isBefore ? 'before' : 'after'));
  }
  const middle = [
    ...byPosition(Object.values(own).flatMap(eachOccurrence)).map((slot) => ({
      at: slot.range?.start ?? 0,
      entry: placed(slot, 'own'),
    })),
    ...anchors.map((anchor) => ({
      at: anchor.range.start,
      entry: placed(anchor.slot, 'anchored'),
    })),
  ].sort((left, right) => left.at - right.at);
  return [...before, ...middle.map((item) => item.entry), ...after];
}

/**
 * One plan per artwork.
 *
 * A manifest with a repeatable slot gives one artwork per occurrence, each seeing that
 * occurrence under the slot's own name — a template reads `slots.slide` and gets this
 * slide. A manifest without one gives a single artwork, because a brief still produces
 * an artwork even when nothing repeats.
 */
function planArtworks(
  resolved: ResolvedBrief,
  manifest: TemplateManifest,
  guide = false,
): readonly Plan[] {
  const plans = plannedArtworks(resolved, manifest);
  // In a guide the art is what the designer is about to paint, so even a file the brief
  // names is left out and its place is the box (ADR 0220).
  if (!guide) return plans;
  return plans.map((plan) => ({ ...plan, slots: withExternalArtEmptied(plan.slots, manifest) }));
}

function plannedArtworks(resolved: ResolvedBrief, manifest: TemplateManifest): readonly Plan[] {
  const repeatable = Object.entries(manifest.slots).find(([, slot]) => slot.repeat)?.[0];

  if (repeatable === undefined || resolved.artworks.length === 0) {
    return [
      {
        id: 'artwork-1',
        index: 0,
        slots: resolved.slots,
        adjustments: {},
        gap: resolved.missingRequiredSlots.length > 0,
        order: orderOf(resolved.slots, {}, undefined),
      },
    ];
  }

  const firstSlide = resolved.artworks[0]?.slot.range;

  return resolved.artworks.map((artwork) => ({
    id: `${repeatable}-${artwork.index + 1}`,
    index: artwork.index,
    ...(artwork.slot.range === undefined ? {} : { range: artwork.slot.range }),
    // A slide's own slots (ADR 0160) read under their names like any other, so a template
    // reads `slots.imagem` and gets this slide's picture.
    slots: { ...resolved.slots, ...artwork.slots, [repeatable]: artwork.slot },
    adjustments: flatten(artwork.slot),
    gap: resolved.missingRequiredSlots.length > 0 || artwork.missingRequiredSlots.length > 0,
    order: orderOf(resolved.slots, artwork.slots, firstSlide, artwork.anchors),
  }));
}

export interface CompileOptions {
  /**
   * The project's `formats.yaml`. Required, because a `Frame` has a size and this is where
   * that number lives — a template states its layout, not its canvas.
   */
  readonly formats: FormatCatalogue;
  /**
   * The faces the scene's text can be measured against, so it is laid out here (ADR 0019).
   *
   * A cache rather than the `FontSource` port itself, because what `compile` needs is the
   * *capability* — "how wide is this string in this face" — and not the bytes behind it.
   * `createFaceCache(source)` is the bridge, and it is the adapter's job to call it; that
   * keeps one parse per scene instead of one per artwork, and it lets a pure test inject
   * arithmetic instead of a font.
   *
   * Optional, and its absence is not an error: without it every `TextNode` keeps exactly
   * the lines its template produced, which is what happened before anything measured. With
   * it, wrapping and `overflow: 'shrink'` are decided in the IR and both exporters draw the
   * same lines instead of each guessing.
   *
   * With it, a face the cache answers `undefined` for is also `E_FONT_FACE_UNAVAILABLE` on
   * the text that asks for it (ADR 0110): that is the face the exporters will have no bytes
   * for, and saying so here puts it in the Problems panel instead of at the end of an export.
   * Without it nothing was asked, so nothing is reported.
   */
  readonly faces?: FaceCache;
  /**
   * Every brand kit the composition root collected, by brand id (ADR 0063).
   *
   * The whole map rather than one kit, because which brand a template draws is its
   * manifest's to say; `compile` hands the template the kit under its own `brand` and no
   * other. Absent, or without that brand, the template is handed {@link noBrandKit}.
   */
  readonly brandKits?: ReadonlyMap<string, BrandKit>;
  /**
   * Values for what the template's manifest declares configurable, by name (ADR 0153), each
   * with the range it was written at. What is not supplied draws with its default; what the
   * template did not declare, or what its limits refuse, is a warning there and the default
   * stands. A plugin file's configuration arrives on the resolved brief instead (TYTO-439),
   * and what is supplied here is laid over it.
   */
  readonly values?: SuppliedValues;
  /**
   * Compile the guide for art painted outside Tyto (ADR 0220): every external slot left
   * empty, an outlined area per node a slot produced, each frame's `guide` saying how it cuts
   * into layers, and one canvas per `inline` slot. The same layout path as any render; absent
   * or false, the Scene is byte for byte what it was.
   */
  readonly guide?: boolean;
}

export function compile(
  resolved: ResolvedBrief,
  template: Template,
  options: CompileOptions,
): Result<Scene, Diagnostics> {
  return compileWith(resolved, template.manifest, options, template.files ?? noFiles, (context) => {
    try {
      return { frame: template.build(context), problems: [] };
    } catch (cause) {
      return { problems: [crash(template.manifest.name, cause)] };
    }
  });
}

/**
 * `compile`, for a template whose frames are answered later (ADR 0048).
 *
 * Every frame is asked for first, one call at a time and in `compile`'s own order, and the
 * answers are then handed to the same loop `compile` runs — so layout, the gap stamp and
 * `parseScene` are one code for both, and a built-in template, which never comes here, is
 * compiled exactly as it was. A frame the template could not answer is its diagnostics and
 * no frame: whether that stops the scene is the diagnostics' fatality, not this function's.
 */
export async function compileDeferred(
  resolved: ResolvedBrief,
  template: DeferredTemplate,
  options: CompileOptions,
): Promise<Result<Scene, Diagnostics>> {
  const { manifest } = template;
  // Before the first call, for `compile`'s reason, and because a call here costs a message.
  const missing = [
    ...undefinedFormats(options.formats, resolved.formats, manifest.name),
    ...externalArtAspectProblems(resolved, manifest, options.formats),
  ];
  if (missing.length > 0) return err(missing);

  const plans = planArtworks(resolved, manifest, options.guide);
  const measure = measureOf(options.faces);
  const brand = brandKitOf(resolved, manifest, options);
  // What the host read from the template's folder in the installed plugin (TYTO-478), so a
  // declared image's default resolves as a built-in template's does.
  const files = template.files ?? noFiles;
  const { values } = resolveValues(manifest, suppliedOf(resolved, options), files);
  const answers = new Map<string, Result<Frame, Diagnostics>>();
  const reported = new Map<string, Diagnostic[]>();
  for (const plan of plans) {
    for (const format of resolved.formats) {
      const reports: Diagnostic[] = [];
      // `files` is functions and does not cross; `buildLater` sends what it answers as data.
      const context = contextOf(
        plan,
        format,
        manifest,
        summariesOf(plans),
        options,
        measure,
        files,
        brand,
        // Data, so they cross with the call (TYTO-439). What they refuse is reported once,
        // by compileWith below, which resolves the same values again.
        values,
        reports,
        options.guide === true ? undefined : resolved.externalArt,
        resolved.colors,
      );
      answers.set(context.idPrefix, await template.buildLater(context));
      reported.set(context.idPrefix, reports);
    }
  }

  return compileWith(resolved, manifest, options, files, (context) => {
    const answer = answers.get(context.idPrefix);
    // Unreachable: both loops walk the same plans and formats.
    if (answer === undefined) {
      return { problems: [crash(manifest.name, new Error(`no answer for ${context.idPrefix}`))] };
    }
    const reports = reported.get(context.idPrefix) ?? [];
    return answer.ok
      ? { frame: answer.value, problems: [...reports, ...answer.diagnostics] }
      : { problems: [...reports, ...answer.error] };
  });
}

/** The brief's configuration first and the caller's over it, value by value (ADR 0151). */
function suppliedOf(resolved: ResolvedBrief, options: CompileOptions): SuppliedValues | undefined {
  if (resolved.values === undefined) return options.values;
  return { ...resolved.values, ...options.values };
}

/** What one call of a template came to: its frame, or why there is none. */
interface Built {
  readonly frame?: Frame;
  readonly problems: readonly Diagnostic[];
}

/** One function for the whole compile (ADR 0038): the same `measureText` `layoutText` runs. */
function measureOf(faces: FaceCache | undefined): TemplateContext['measure'] {
  return faces === undefined ? measureNothing : (node) => measureText(node, faces);
}

/**
 * The kit under the brand chosen for this render: the configuration's when the brief reached
 * one that names a brand, the manifest's otherwise (ADR 0063, ADR 0155). A template is never
 * handed a brand nobody chose for it, and one whose brand nobody supplied gets the empty kit.
 */
function brandKitOf(
  resolved: ResolvedBrief,
  manifest: TemplateManifest,
  options: CompileOptions,
): BrandKit {
  const brand = resolved.brand ?? manifest.brand;
  if (brand === undefined) return noBrandKit;
  return options.brandKits?.get(brand) ?? noBrandKit;
}

/**
 * What every call sees of the whole brief (ADR 0203): each artwork's adjustments, in order,
 * so `artworks[index]` is the artwork at that index. Adjustments only, never slots.
 */
function summariesOf(plans: readonly Plan[]): readonly ArtworkSummary[] {
  return plans.map((plan) => ({ adjustments: plan.adjustments }));
}

function contextOf(
  plan: Plan,
  format: string,
  manifest: TemplateManifest,
  artworks: readonly ArtworkSummary[],
  options: CompileOptions,
  measure: TemplateContext['measure'],
  files: TemplateFiles,
  brand: BrandKit,
  values: TemplateValues | undefined,
  reports: Diagnostic[],
  copies: ResolvedBrief['externalArt'],
  colors: ResolvedBrief['colors'],
): TemplateContext {
  return {
    format,
    // Defined: `undefinedFormats` refused every format the catalogue lacks.
    size: options.formats.sizeOf(format) ?? { w: 0, h: 0 },
    idPrefix: idPrefixOf(plan.id, format),
    artwork: { id: plan.id, index: plan.index, count: artworks.length },
    slots: withExternalArtSizes(plan.slots, manifest, format, copies),
    adjustments: plan.adjustments,
    artworks,
    order: plan.order,
    measure,
    files,
    brand,
    ...(values === undefined ? {} : { values }),
    ...(colors === undefined ? {} : { colors }),
    report: (report) => {
      reports.push(reportDiagnostic(report, plan, format, manifest.name));
    },
  };
}

/**
 * A template's report as the catalog's diagnostic (ADR 0058): the template said what and
 * how much, and this says where — the artwork, the format and the directive it came from.
 */
function reportDiagnostic(
  report: TemplateReport,
  plan: Plan,
  format: string,
  template: string,
): Diagnostic {
  const where = plan.range === undefined ? {} : { range: plan.range };
  if (report.code === 'W_TEMPLATE_ORPHAN') {
    return diagnostic(report.code, { artwork: plan.id, format, word: report.word }, where);
  }
  if (report.code === 'W_TEMPLATE_LOW_CONTRAST') {
    return diagnostic(
      report.code,
      {
        artwork: plan.id,
        format,
        foreground: report.foreground,
        background: report.background,
        ratio: report.ratio.toFixed(1),
        template,
      },
      where,
    );
  }
  if (report.code === 'W_TEMPLATE_FILE_MISSING') {
    return diagnostic(
      report.code,
      { artwork: plan.id, format, path: report.path, template },
      where,
    );
  }
  if (report.code === 'W_TEMPLATE_MARK_UNKNOWN') {
    // The template names the mark; where it is written is the host's to find (ADR 0233), so
    // a plugin still cannot put a range of its choosing into the author's run (ADR 0058).
    const range = markRange(plan.slots, report.family, report.name) ?? plan.range;
    return diagnostic(
      report.code,
      { artwork: plan.id, format, family: report.family, name: report.name, template },
      range === undefined ? {} : { range },
    );
  }
  return diagnostic(
    report.code,
    { artwork: plan.id, format, overflow: Math.round(report.overflow) },
    where,
  );
}

/**
 * Where an artwork's text writes `{family:name}`, in brief order: the first mark's own range,
 * written in a directive. A mark that reached the template as plain text — a frontmatter
 * scalar the template reads marks in — has no offsets in the brief, so with no mark anywhere
 * the range is that slot's key. `undefined` when no slot writes it.
 */
function markRange(
  slots: Readonly<Record<string, ResolvedSlot>>,
  family: string,
  name: string,
): SourceRange | undefined {
  const literal = `{${family}:${name}}`;
  let plain: SourceRange | undefined;
  const inText = (text: RichText, holder: ResolvedSlot): SourceRange | undefined => {
    for (const inline of text) {
      if (inline.kind === 'mark' && inline.key === family && inline.value === name) {
        return inline.range;
      }
      if (inline.kind === 'text' && inline.value.includes(literal)) plain ??= holder.range;
      if ('children' in inline) {
        const found = inText(inline.children, holder);
        if (found !== undefined) return found;
      }
    }
    return undefined;
  };
  const inSlot = (slot: ResolvedSlot): SourceRange | undefined => {
    const texts = [
      ...(slot.value.kind === 'rich-text' ? [slot.value.text] : []),
      ...(slot.blocks ?? []).flatMap((block) => (block.kind === 'text' ? [block.text] : [])),
    ];
    for (const text of texts) {
      const found = inText(text, slot);
      if (found !== undefined) return found;
    }
    const inner = [
      ...(slot.blocks ?? []).flatMap((block) => (block.kind === 'slot' ? [block.slot] : [])),
      ...Object.values(slot.slots ?? {}),
      ...(slot.occurrences ?? []).slice(1),
    ];
    for (const child of inner) {
      const found = inSlot(child);
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const written = Object.values(slots).sort(
    (left, right) =>
      (left.range?.start ?? Number.MAX_SAFE_INTEGER) -
      (right.range?.start ?? Number.MAX_SAFE_INTEGER),
  );
  for (const slot of written) {
    const found = inSlot(slot);
    if (found !== undefined) return found;
  }
  return plain;
}

function compileWith(
  resolved: ResolvedBrief,
  manifest: TemplateManifest,
  options: CompileOptions,
  files: TemplateFiles,
  build: (context: TemplateContext) => Built,
): Result<Scene, Diagnostics> {
  // Before anything is built: a format with no size cannot produce a frame, and finding
  // that out per artwork would report the same thing once per slide.
  const missing = [
    ...undefinedFormats(options.formats, resolved.formats, manifest.name),
    ...externalArtAspectProblems(resolved, manifest, options.formats),
  ];
  if (missing.length > 0) return err(missing);

  const faces = options.faces;
  // What a template is told a node will measure is what it then measures (ADR 0038).
  const measure = measureOf(faces);
  const brand = brandKitOf(resolved, manifest, options);
  const values = resolveValues(manifest, suppliedOf(resolved, options), files);

  const guide = options.guide === true;
  const plans = planArtworks(resolved, manifest, guide);
  const problems: Diagnostic[] = [...values.diagnostics];
  const artworks: Artwork[] = [];
  const fonts = new Map<string, FontRef>();
  const assets = new Map<string, AssetRef>();
  const faceReport: FaceReport = { template: manifest.name, seen: new Set() };

  for (const plan of plans) {
    const frames: Frame[] = [];

    for (const format of resolved.formats) {
      const reports: Diagnostic[] = [];
      const context = contextOf(
        plan,
        format,
        manifest,
        summariesOf(plans),
        options,
        measure,
        files,
        brand,
        values.values,
        reports,
        // In a guide the art is empty, its own copies too (ADR 0220).
        guide ? undefined : resolved.externalArt,
        resolved.colors,
      );

      const built = build(context);
      problems.push(...reports, ...built.problems);
      if (built.frame === undefined) continue;
      // `guide` is compile's to set: one a template sent is not carried into the Scene.
      const { guide: _sent, ...own } = built.frame;
      let frame: Frame = own;

      // A template that returns the wrong frame has mixed up its own branches, and the
      // scene would render the story layout under the feed's name.
      if (frame.format !== format) {
        problems.push(
          diagnostic('E_TEMPLATE_CRASH', {
            template: manifest.name,
            problem: `asked for format '${format}' and returned '${frame.format}'`,
          }),
        );
        continue;
      }

      // Before layout, which replaces the runs that remember which slot they came from.
      const slotNodes = guide
        ? slotNodesOf(frame.children, plan.slots, (node) => textSlotOf(node, plan.slots))
        : undefined;

      if (faces !== undefined) {
        frame = {
          ...frame,
          children: layoutText(frame.children, faces, plan.slots, format, faceReport, problems),
        };
      }

      // Before `collect`, so a placeholder never reaches `Scene.assets` as bytes to load.
      const external = guide ? externalNodesOf(frame, context.idPrefix) : undefined;
      frame = withExternalArtBoxes(frame, context.idPrefix);
      let areas: readonly string[] = [];
      if (slotNodes !== undefined) {
        ({ frame, areas } = withGuideAreas(frame, slotNodes, faces));
      }

      // The stamp goes on last, so it sits over everything the template drew (ADR 0035).
      // `collect` runs before it because the stamp references neither a font nor an asset
      // and has nothing to contribute to either list.
      collect(frame.children, fonts, assets);
      for (const asset of paintAssets(frame.background)) assets.set(asset.id, asset);
      if (plan.gap) {
        frame = {
          ...frame,
          children: [...frame.children, gapStampNode(`${context.idPrefix}.gap`, frame.size)],
        };
      }
      // Last, so every node the frame paints, the stamp included, is in a layer.
      if (external !== undefined) {
        frame = { ...frame, guide: guideOf(frame, external, areas, manifest, faces) };
      }
      frames.push(frame);
    }

    artworks.push({ id: plan.id, frames });
  }
  if (guide) artworks.push(...inlineArtCanvases(manifest, resolved.formats));

  // Fatal diagnostics replace the scene; everything else rides along with it (ADR 0025,
  // extending ADR 0013). Until text was measured here nothing in this function produced a
  // warning, so `problems.length > 0` was the same test — `W_TEXT_OVERFLOW` is the first
  // diagnostic a compile can emit and still have something to hand back.
  //
  // A template that throws or returns the wrong frame has broken every artwork, not one
  // slot, and that is fatal. An installed code template's failure is not (ADR 0048): it
  // arrives as `E_PLUGIN_TEMPLATE`, costs its frame, and the scene keeps the others.
  if (hasFatal(problems)) return err(problems);

  // Straight to `parseScene`: a template is code, and code that produces IR is exactly the
  // code whose output is validated rather than trusted (E2.1).
  return withDiagnostics(
    parseScene({
      version: 1,
      artworks,
      fonts: [...fonts.values()],
      assets: [...assets.values()],
    }),
    problems,
  );
}
