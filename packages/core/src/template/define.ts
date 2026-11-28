import type { TemplateManifest } from './manifest.js';
import type { ResolvedSlot } from '../brief/resolve.js';
import type { Size } from '../scene/primitives.js';
import type { Diagnostics, Result } from '../result/result.js';
import type { Frame } from '../scene/scene.js';
import type { MeasurableText, TextMeasurement } from '../text/layout.js';
import type { AssetRef } from '../scene/primitives.js';
import type { BrandKit } from './brand.js';
import type { TemplateValues } from './value-readers.js';

/**
 * `defineTemplate` — what a `template.ts` exports (`docs/template-authoring.md`).
 *
 * A template is a manifest and a function. The manifest is read without running anything,
 * which is what lets a picker list templates and a brief be validated long before output
 * is asked for; the function runs once per (artwork, format) and returns that frame.
 *
 * It does nothing but pair the two. There is no registration, no lifecycle and no state:
 * `compile` calls the function, and a template that needs to know where it is in a scene
 * reads its context rather than remembering.
 */

export interface TemplateContext {
  /** The format this call is for — one of the manifest's. */
  readonly format: string;

  /**
   * What that format measures, from the project's `formats.yaml`.
   *
   * A template states its layout, not its canvas: two templates that each wrote their own
   * 1080×1920 would eventually disagree about what `story` is, and `%` and `vw/vh` are
   * relative to this number. Pass it to `frame({ size })`.
   */
  readonly size: Size;

  /**
   * Unique per (artwork, format). **Pass it to `frame({ idPrefix })`.**
   *
   * Node ids are derived from position, so two artworks with a `feed` frame each would
   * both generate `feed.0` and the scene would fail `E_SCENE_DUPLICATE_ID`. So would the
   * two formats of one artwork, which is why this carries both and not just the artwork.
   */
  readonly idPrefix: string;

  readonly artwork: {
    readonly id: string;
    /** Zero-based, in the order the brief wrote the repeat slot. */
    readonly index: number;
    /** How many artworks the brief produced, for a template that numbers its slides. */
    readonly count: number;
  };

  /**
   * Every slot the brief gave a value, by name, with the repeatable one already resolved
   * to this artwork's occurrence — a template reads `slots.slide` and gets this slide.
   */
  readonly slots: Readonly<Record<string, ResolvedSlot>>;

  /**
   * The adjustments written on this artwork's repeatable slot, flattened: `true` for a
   * flag, the value for an enum. `{destaque}` is `adjustments.destaque === true`.
   * Adjustments on any other slot are on that slot, in `slots`.
   */
  readonly adjustments: Readonly<Record<string, string | true>>;

  /**
   * Every artwork of the brief, in the order it wrote them, carrying only its adjustments
   * (ADR 0203). `artworks[artwork.index]` is this one.
   *
   * This is how a slide reads where it stands: a bare `{continua}` after an answer is still
   * the answer, which the slide cannot tell from its own flags. Every artwork and not just
   * the one before, because a chain of continuations has to walk back past each of them.
   * Adjustments only — never another slide's slots: a frame draws its own content.
   *
   * Optional, because a context built by hand has none. `compile` always sets it, with one
   * entry when nothing repeats, and it crosses to a template running in its plugin's process
   * with the call.
   */
  readonly artworks?: readonly ArtworkSummary[];

  /**
   * This artwork's blocks in drawing order, as the brief wrote them top to bottom (ADR 0225,
   * ADR 0227): the shared slots written before the first slide, then this slide's own (its `per`
   * slots directly under the slide, not the repeatable slot itself nor anything nested deeper)
   * with the shared blocks it placed by an empty directive among them, then the shared slots
   * written after a slide or after `::comum`, each group by position. A slide's own block adds
   * to a shared one of the same name, and each occurrence of a `multiple` slot is its own entry.
   * A slot nobody wrote — a manifest default — is not listed.
   *
   * Optional, because a context built by hand has none. `compile` always sets it, and it
   * crosses to a template running in its plugin's process with the call.
   */
  readonly order?: readonly PlacedSlot[];

  /**
   * How big `node` will come out once it is laid out — asked before it is placed (ADR 0038).
   *
   * The same `measureText` that `compile` runs on the frame afterwards, against the same
   * faces, so a box sized from this answer holds exactly the lines that are then drawn in
   * it. Measure the node as it will be placed: its `box.w` decides where the lines break,
   * its `overflow` whether it shrinks.
   *
   * **`undefined` means unmeasurable, never zero** — no font cache was wired into this
   * compile, or a run's face is not one anybody supplied. A measurement of an empty node is
   * a real answer with `height: 0`. A template that falls back to a guess on `undefined`
   * does so knowingly, and should expect the exporter's own layout to differ from it.
   */
  readonly measure: (node: MeasurableText) => TextMeasurement | undefined;

  /**
   * Tells the author something about this frame without failing it (ADR 0058).
   *
   * A template returns a frame and nothing else, so before this there was no way for one
   * to say "the slide you wrote does not fit the grid" — it drew what fitted and the rest
   * was cut in silence. A report is a warning from the diagnostic catalog: the template
   * names the code and its own numbers, and `compile` supplies the artwork, the format and
   * the source range of the directive the artwork came from. Severity and wording stay in
   * the catalog, where every other diagnostic keeps them.
   */
  readonly report: (report: TemplateReport) => void;

  /**
   * The files in the template's own folder: a fixed background, a logo, a badge (ADR 0062).
   *
   * Paths are relative to the folder, as a markup template's `src=` is: `assets/bg.png`.
   * An image comes back as an `AssetRef` whose bytes whoever loaded the template already
   * read, so the exporters can embed it; a template cannot mint one itself, because it has
   * no bytes to hash. **`undefined` means the folder has no such file**, and a template with
   * no folder is handed {@link noFiles}. One running in a plugin's process is handed what
   * the host read from its folder inside the installed plugin (TYTO-478).
   *
   * One path per format is how a template gives each format its own background:
   * `context.files.image('assets/bg-' + context.format + '.png')`.
   */
  readonly files: TemplateFiles;

  /**
   * The kit of the template's own brand — the manifest's `brand` (ADR 0052) — as a plugin
   * contributed it (ADR 0063): a logo, a wordmark (each one shape or toned layers, ADR 0066)
   * and a signature.
   *
   * Always an object. **A field that is `undefined` means nobody supplied it**, for this
   * brand or because the manifest names none, and the template decides what stands in its
   * place. A template never sees another brand's kit. Unlike `files`, the kit is data, so it
   * crosses to a template running in its plugin's process with the call.
   */
  readonly brand: BrandKit;

  /**
   * The values the manifest declares configurable, resolved: each default, overlaid by what a
   * configuration supplied (ADR 0153). Read them through `numberValue`, `colorValue`,
   * `faceValue` and `imageValue`, which take the template's own constant as the fallback.
   *
   * Optional, because a context built by hand has none. `compile` always sets it, and it
   * crosses to a template running in its plugin's process with the call (TYTO-439).
   */
  readonly values?: TemplateValues;

  /**
   * The colours the brief names for itself under `colors:` (ADR 0233), name to hex:
   * `{ vermelho: '#e30613' }`. A colour mark whose name the template does not define reads
   * them, so `{cor:vermelho}` draws in red with no template code (`highlightsFromValues` in
   * the kit). Absent when the brief names none, so such a call is the object it was.
   */
  readonly colors?: Readonly<Record<string, string>>;
}

/**
 * One block of an artwork in drawing order (ADR 0225, ADR 0227): the slot's name; whether it is
 * a shared value placed before the slides, this slide's own, a shared value this slide placed
 * among its own with an empty directive (`anchored`), or a shared value placed after; and the
 * value drawn there, so two blocks of one name are read apart.
 */
export interface PlacedSlot {
  readonly name: string;
  readonly place: 'before' | 'own' | 'anchored' | 'after';
  /**
   * The value drawn at this place, with its adjustments (its `peso`). Optional, because a
   * context built by hand may list names only; `compile` always sets it.
   */
  readonly slot?: ResolvedSlot;
}

/**
 * What a template sees of an artwork that is not necessarily its own (ADR 0203): its
 * adjustments, flattened the way `context.adjustments` is. An object, so a later need adds a
 * field here rather than changing what `artworks` holds.
 */
export interface ArtworkSummary {
  readonly adjustments: Readonly<Record<string, string | true>>;
}

/**
 * What a template can read from its own folder, synchronously, because `build` cannot await.
 *
 * The same two questions a markup template's `<vector src>` and `<image src>` ask, and the
 * same shape: `template-lang`'s `TemplateAssets` is this type with both answers optional.
 * Nothing here reads a disk. The folder is read up front by whoever composes the source,
 * through the injected reader (`fileTemplateAssets` in `@tyto/io`).
 */
export interface TemplateFiles {
  /** The SVG markup at a folder-relative path. */
  readonly svg: (path: string) => string | undefined;
  /** The image at a folder-relative path, as a ref whose bytes were already read. */
  readonly image: (path: string) => AssetRef | undefined;
}

/**
 * What a template may report, as a closed list (ADR 0058).
 *
 * Closed on purpose: an installed template runs in its plugin's process and its reports
 * cross back as data, and a list the host checks is what keeps a plugin from writing an
 * arbitrary diagnostic — an error, say, or somebody else's code — into the author's run.
 */
export type TemplateReport =
  | {
      /** The content runs past the room the template has for it; `overflow` is in px. */
      readonly code: 'W_TEMPLATE_OVERFLOW';
      readonly overflow: number;
    }
  | {
      /** A paragraph still ends on a line of one word, `word`, after every allowed adjustment (ADR 0167). */
      readonly code: 'W_TEMPLATE_ORPHAN';
      readonly word: string;
      /**
       * Never set. Declared so code written when `overflow` was the only field — a test's
       * `reports[0]?.overflow` here and in templates' own repositories — still compiles.
       */
      readonly overflow?: undefined;
    }
  | {
      /**
       * A file the template draws with is not in its folder: `path`, relative to the folder, as
       * `context.files` was asked for it (TYTO-502). The template draws without it.
       */
      readonly code: 'W_TEMPLATE_FILE_MISSING';
      readonly path: string;
      /** Never set, for the reason the orphan report gives. */
      readonly overflow?: undefined;
    }
  | {
      /**
       * Two colours the template draws text in measure less contrast than it reads well at
       * (TYTO-837): `foreground` on `background`, both hex, and the WCAG 2 `ratio` between them
       * (`contrastRatio`). The template keeps the colours; the threshold is its own.
       */
      readonly code: 'W_TEMPLATE_LOW_CONTRAST';
      readonly foreground: string;
      readonly background: string;
      readonly ratio: number;
      /** Never set, for the reason the orphan report gives. */
      readonly overflow?: undefined;
    }
  | {
      /**
       * A colour mark, `{family:name}`, names a colour neither the template nor the brief's
       * `colors` defines (ADR 0233). The host finds the mark in the artwork's text and puts
       * the diagnostic at its range; the text is drawn in the style around it, as before.
       */
      readonly code: 'W_TEMPLATE_MARK_UNKNOWN';
      readonly family: string;
      readonly name: string;
      /** Never set, for the reason the orphan report gives. */
      readonly overflow?: undefined;
    };

/** Every code a template may report, for the checks that cannot read a type. */
export const templateReportCodes = [
  'W_TEMPLATE_OVERFLOW',
  'W_TEMPLATE_ORPHAN',
  'W_TEMPLATE_FILE_MISSING',
  'W_TEMPLATE_LOW_CONTRAST',
  'W_TEMPLATE_MARK_UNKNOWN',
] as const;

/**
 * The longest `family` or `name` an unknown-mark report carries: a plugin's report is
 * untrusted (ADR 0058), and a mark's key or value is one word of the brief.
 */
export const MARK_WORD_LIMIT = 80;

/**
 * The longest `word` an orphan report carries. A plugin's report is untrusted (ADR 0058), and
 * a word longer than this is a paragraph that never wrapped, not a word.
 */
export const ORPHAN_WORD_LIMIT = 80;

/**
 * The longest `path` a missing-file report carries: a plugin's report is untrusted (ADR 0058),
 * and Windows' own path limit is a generous bound for a file in a template's folder.
 */
export const FILE_PATH_LIMIT = 260;

/**
 * The `measure` of a context that has no faces to measure against.
 *
 * For a compile with no font cache and for a context built by hand in a test: it answers
 * `undefined` for every node, which is the honest answer rather than a guessed height.
 */
export const measureNothing: TemplateContext['measure'] = () => undefined;

/** The `report` of a context built by hand, in a test or a preview: it keeps nothing. */
export const reportNothing: TemplateContext['report'] = () => undefined;

/** The `files` of a template with no folder to read: every path answers `undefined`. */
export const noFiles: TemplateFiles = { svg: () => undefined, image: () => undefined };

export type TemplateBuild = (context: TemplateContext) => Frame;

export interface Template {
  readonly manifest: TemplateManifest;
  readonly build: TemplateBuild;
  /** Its folder's files, when whoever loaded it read them; `compile` hands them on. */
  readonly files?: TemplateFiles;
}

export function defineTemplate(
  manifest: TemplateManifest,
  build: TemplateBuild,
  files?: TemplateFiles,
): Template {
  return files === undefined ? { manifest, build } : { manifest, build, files };
}

/**
 * What crosses to a template that runs in another process: its context without `measure`,
 * `report` and `files`, which are functions and cannot be cloned (ADR 0048). The other end
 * rebuilds `measure` over the faces that crossed with the call, with the same `measureText`,
 * `report` as a list that crosses back beside the frame (ADR 0058), and `files` over the
 * refs and markup the host read from the template's folder, which cross beside the call
 * since protocol 12 (ADR 0062, TYTO-478).
 * `brand` is data and crosses as it is (ADR 0063), and so do `values` since protocol 10
 * (TYTO-439): colours, numbers, faces and the refs the host read an image as.
 */
export type TemplateCall = Omit<TemplateContext, 'measure' | 'report' | 'files'>;

/** What an installed template's build answers across the boundary: its frame and reports. */
export interface TemplateAnswer {
  readonly frame: Frame;
  /** Always a list, never absent: an answer crosses as JSON, where `undefined` is lost. */
  readonly reports: readonly TemplateReport[];
}

/**
 * A template whose frame is answered later — an installed code template, running in its
 * plugin's process (ADR 0048).
 *
 * Not a `Template` with a wider return type. A `Template` is called by `compile` inside its
 * loop, and every template in this repository answers there and then; widening `build`
 * would make every caller await what none of them waits for. A different field name keeps
 * the two apart in the types, so a deferred template cannot reach `compile` by mistake,
 * and `compileDeferred` is the one path that awaits.
 *
 * It answers with diagnostics rather than a throw, because what goes wrong on the far side
 * of a process boundary — a timeout, a crash, an answer the IR schema refuses — is already
 * a value by the time it arrives here.
 */
export interface DeferredTemplate {
  readonly manifest: TemplateManifest;
  readonly buildLater: (context: TemplateContext) => Promise<Result<Frame, Diagnostics>>;
  /**
   * Its folder's files, as the host read them (TYTO-478). `compileDeferred` resolves the
   * declared images' defaults against them and hands them on in the context, which
   * `buildLater` sends across as data, since `files` itself does not cross.
   */
  readonly files?: TemplateFiles;
}

export function isDeferredTemplate(
  template: Template | DeferredTemplate,
): template is DeferredTemplate {
  return 'buildLater' in template;
}
