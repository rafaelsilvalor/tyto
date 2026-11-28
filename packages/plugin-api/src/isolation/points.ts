import {
  type Diagnostics,
  type Directive,
  type ExpandedInline,
  type Inline,
  type TemplateReport,
  FILE_PATH_LIMIT,
  MARK_WORD_LIMIT,
  ORPHAN_WORD_LIMIT,
  artworkSchema,
  assetRefSchema,
  brandIdSchema,
  brandKitSchema,
  err,
  frameSchema,
  manifestFaceSchema,
  ok,
  sceneSchema,
  sizeSchema,
  templateManifestSchema,
} from '@tyto/core';
import {
  COLUMN_TYPES,
  type CellValue,
  type Plan,
  type PlannedOperation,
  type Table,
} from '@tyto/recipe';
import { z } from 'zod';

import { jsonValueSchema } from '../json.js';
import type { ContributionPoint } from '../manifest.js';
import { panelCallRequestSchema, panelCallResultSchema } from '../panels.js';
import { RECIPE_VERB_KINDS, argumentDescriptionSchema } from '../recipes.js';
import { settingFormSchema } from '../setting-form.js';
import { DECODER_EXTENSION, IMAGE_DECODER_MAX_BYTES } from '../decoders.js';
import { ASSET_SOURCE_MAX_BYTES, FONT_SOURCE_MAX_BYTES, SOURCE_SCHEME } from '../sources.js';
import { THEME_KINDS, isThemePath } from '../theme.js';
import type { GuestFaces, ShippedFace } from './faces.js';
import { type ShippedFiles, guestFiles } from './files.js';
import { resultSchema } from './protocol.js';

/**
 * Which contributions an isolated plugin can make, and what crosses for each (ADR 0041).
 *
 * A contribution is data plus, sometimes, functions. The data crosses as it is and is
 * validated by the host against `data`; each function stays in the guest and crosses as a
 * handle the host calls back. **A function is callable only if it is named here**, with
 * the schema its arguments are checked against in the guest and the schema its answer is
 * checked against in the host — so adding a callable to a point is one entry, which is how
 * a directive got its `transform` (TYTO-49).
 *
 * `failed` is what the caller receives when the call cannot be answered at all — the
 * process died, or answered something the schema refused — shaped like a real answer, so
 * the job reports a frame that failed rather than a promise that rejected.
 */

export interface CallableSpec {
  readonly args: z.ZodType<readonly unknown[]>;
  /** The arguments as sent, from the arguments as the caller passed them. */
  send(args: readonly unknown[]): readonly unknown[];
  readonly result: z.ZodType;
  failed(problems: Diagnostics): unknown;
  /** A contribution may leave it out: a pack of markup templates registers no `build`. */
  readonly optional?: boolean;
  /**
   * In the guest, after `args` accepted them: what the plugin's function is handed. Absent,
   * it is handed the arguments as they crossed. A template's `build` is handed a context
   * whose `measure` is rebuilt here, because a function does not cross (ADR 0048).
   */
  receive?(args: readonly unknown[], guest: GuestState): readonly unknown[];
  /**
   * In the guest: what the plugin's answer becomes on the wire, given the arguments
   * `receive` handed it — which is where a call's own state, such as a template's reports,
   * is found again. Absent, the answer crosses as it is.
   */
  reply?(value: unknown, handed: readonly unknown[]): unknown;
}

/** What a guest keeps between calls, for the callables that need more than their arguments. */
export interface GuestState {
  readonly faces: GuestFaces;
}

export interface PointSpec {
  /** The `PluginHost` method a guest calls, and the host method the proxy calls. */
  readonly method: RegisterMethod;
  /** Every field that is not a function. */
  readonly data: z.ZodObject;
  readonly callables: Readonly<Record<string, CallableSpec>>;
}

export type RegisterMethod =
  | 'registerExporter'
  | 'registerSource'
  | 'registerSink'
  | 'registerRasterizer'
  | 'registerTemplatePack'
  | 'registerBrandKit'
  | 'registerDirective'
  | 'registerCommand'
  | 'registerKeymap'
  | 'registerVim'
  | 'registerPanel'
  | 'registerConfiguration'
  | 'registerTheme'
  | 'registerAssetSource'
  | 'registerFontSource'
  | 'registerImageDecoder'
  | 'registerRecipeVerb'
  | 'registerRecipeDerivation';

const rangeSchema = z.strictObject({
  start: z.number().int().nonnegative(),
  end: z.number().int().nonnegative(),
});

type RangedInline = Inline;

/** An AST inline, positions included: what the guest checks a directive's body against. */
const rangedInlineSchema: z.ZodType<RangedInline> = z.lazy(() =>
  z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('text'), value: z.string(), range: rangeSchema }),
    z.strictObject({
      kind: z.literal('bold'),
      children: z.array(rangedInlineSchema),
      range: rangeSchema,
    }),
    z.strictObject({
      kind: z.literal('italic'),
      children: z.array(rangedInlineSchema),
      range: rangeSchema,
    }),
    z.strictObject({ kind: z.literal('break'), range: rangeSchema }),
    z.strictObject({
      kind: z.literal('mark'),
      key: z.string(),
      value: z.string(),
      children: z.array(rangedInlineSchema),
      range: rangeSchema,
    }),
  ]),
) as z.ZodType<RangedInline>;

/** A plugin directive as parsed, which is what `transform` is handed (ADR 0043). */
const directiveSchema = z.strictObject({
  name: z.string().min(1),
  namespace: z.string().min(1),
  adjustments: z.array(
    z.strictObject({ name: z.string(), value: z.string().optional(), range: rangeSchema }),
  ),
  body: z.array(rangedInlineSchema),
  range: rangeSchema,
  nameRange: rangeSchema,
}) as unknown as z.ZodType<Directive>;

/** An inline as a plugin answers it: the AST's shapes, and no positions to lie with. */
const expandedInlineSchema: z.ZodType<ExpandedInline> = z.lazy(() =>
  z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('text'), value: z.string() }),
    z.strictObject({ kind: z.literal('bold'), children: z.array(expandedInlineSchema) }),
    z.strictObject({ kind: z.literal('italic'), children: z.array(expandedInlineSchema) }),
    z.strictObject({ kind: z.literal('break') }),
    z.strictObject({
      kind: z.literal('mark'),
      key: z.string(),
      value: z.string(),
      children: z.array(expandedInlineSchema),
    }),
  ]),
) as z.ZodType<ExpandedInline>;

/**
 * A replacement slot directive. Strict, so a `namespace` — which would make it another
 * plugin directive — or a `range` is refused as `E_PLUGIN_PROTOCOL` rather than dropped.
 */
const expandedDirectiveSchema = z.strictObject({
  name: z.string().min(1),
  adjustments: z
    .array(z.strictObject({ name: z.string().min(1), value: z.string().optional() }))
    .optional(),
  body: z.array(expandedInlineSchema),
});

const exportFrameOptionsSchema = z.strictObject({ textAsPaths: z.boolean().optional() });

/**
 * A hex colour as a declared value takes it (ADR 0153): the two colours of a contrast report,
 * and each of the brief's own colours in a call (ADR 0233).
 */
const REPORT_HEX = /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/u;

/** A mark's key or value as the brief grammar writes one (`MarkValue`): `cor`, `destaque-2`. */
const MARK_NAME = /^[a-zA-Z0-9_-]+$/u;

/**
 * A `TemplateCall`: the context a template is built with, less `measure`, `report` and
 * `files`, which the guest rebuilds (ADR 0048, 0058, 0062). `slots` is Tyto's own `ResolvedSlot` record, checked for being one;
 * its shape is the host's to guarantee, and nothing a plugin wrote produced it.
 */
const templateCallSchema = z.strictObject({
  format: z.string().min(1),
  size: sizeSchema,
  idPrefix: z.string().min(1),
  artwork: z.strictObject({
    id: z.string().min(1),
    index: z.number().int().nonnegative(),
    count: z.number().int().positive(),
  }),
  slots: z.record(z.string(), z.unknown()),
  adjustments: z.record(z.string(), z.union([z.string(), z.literal(true)])),
  // Every artwork's adjustments, in brief order (ADR 0203): how a slide reads where it stands.
  // Adjustments only, so no other slide's content reaches the plugin through it.
  artworks: z
    .array(
      z.strictObject({
        adjustments: z.record(z.string(), z.union([z.string(), z.literal(true)])),
      }),
    )
    .optional(),
  // This artwork's blocks in drawing order (ADR 0225), each with the value drawn there (ADR
  // 0227), checked as `slots` is: Tyto's own `ResolvedSlot`, whose shape the host guarantees.
  order: z
    .array(
      z.strictObject({
        name: z.string().min(1),
        place: z.enum(['before', 'own', 'anchored', 'after']),
        slot: z.unknown().optional(),
      }),
    )
    .optional(),
  // Data, so it crosses as it is (ADR 0063): the kit of the template's own brand.
  brand: brandKitSchema,
  // The declared values, resolved by the host (ADR 0153, TYTO-439): an image is the ref the
  // host read it as, so the plugin's process never reads the file (ADR 0049).
  values: z
    .record(z.string(), z.union([z.string(), z.number(), manifestFaceSchema, assetRefSchema]))
    .optional(),
  // The brief's own colours, name to hex (ADR 0233), checked by the host's `resolve`.
  colors: z.record(z.string().regex(MARK_NAME), z.string().regex(REPORT_HEX)).optional(),
});

/**
 * A template's report, as a plugin may send it back (ADR 0058): one of the closed list of
 * codes and its own numbers — or, for an orphan, the word (ADR 0167), for a missing file, its
 * path (TYTO-502), each bounded — nothing else.
 * The host writes the diagnostic, so a plugin cannot put an error, a message or a range of its
 * choosing into the author's run.
 */

const templateReportSchema = z.discriminatedUnion('code', [
  z.strictObject({ code: z.literal('W_TEMPLATE_OVERFLOW'), overflow: z.number().nonnegative() }),
  z.strictObject({
    code: z.literal('W_TEMPLATE_ORPHAN'),
    word: z.string().min(1).max(ORPHAN_WORD_LIMIT),
  }),
  z.strictObject({
    code: z.literal('W_TEMPLATE_FILE_MISSING'),
    path: z.string().min(1).max(FILE_PATH_LIMIT),
  }),
  z.strictObject({
    code: z.literal('W_TEMPLATE_LOW_CONTRAST'),
    foreground: z.string().regex(REPORT_HEX),
    background: z.string().regex(REPORT_HEX),
    // The WCAG 2 ratio is 1 to 21 by definition (TYTO-837).
    ratio: z.number().min(1).max(21),
  }),
  z.strictObject({
    code: z.literal('W_TEMPLATE_MARK_UNKNOWN'),
    family: z.string().min(1).max(MARK_WORD_LIMIT).regex(MARK_NAME),
    name: z.string().min(1).max(MARK_WORD_LIMIT).regex(MARK_NAME),
  }),
]);

/** `TemplateAnswer`: the frame, and the reports beside it, as a list that is always there. */
const templateAnswerSchema = z.strictObject({
  frame: frameSchema,
  reports: z.array(templateReportSchema),
});

/**
 * The reports of the calls in flight, by the context each was handed. Keyed by the context
 * rather than kept in `GuestState`, because two builds may be awaiting at once and each
 * must cross back with its own.
 */
const reportsOf = new WeakMap<object, TemplateReport[]>();

const shippedFaceSchema = z.strictObject({
  face: z.strictObject({
    family: z.string().min(1),
    weight: z.number(),
    style: z.enum(['normal', 'italic']),
  }),
  bytes: z.instanceof(Uint8Array),
});

/**
 * `ShippedFiles`: the refs and markup the host read from the template's own folder (ADR
 * 0062). Bounded, because they ride every call; the host reads a template's folder, which is
 * a handful of pictures, and a ref is a few hundred characters.
 */
const shippedFilesSchema = z.strictObject({
  images: z.record(z.string().min(1).max(1024), assetRefSchema),
  svgs: z.record(z.string().min(1).max(1024), z.string()),
});

const fontFaceSchema = z.strictObject({
  family: z.string().min(1),
  weight: z.number(),
  style: z.enum(['normal', 'italic']),
});

/**
 * What a source call carries besides the reference (ADR 0117): the plugin's own project
 * section, or nothing when the folder has none or withheld it.
 */
const sourceRequestSchema = z.strictObject({ section: z.unknown().optional() });

/**
 * The same section on every recipe verb call (ADR 0147): the verb's own plugin's, or absent.
 * Opaque here as on a source call, because it is the plugin's data and the plugin checks it.
 */
const verbSection = { section: z.unknown().optional() };

/** Bytes under a ceiling, so an answer over it is refused before anything caches it. */
function boundedBytes(max: number): z.ZodType<Uint8Array> {
  return z
    .instanceof(Uint8Array)
    .refine((bytes) => bytes.byteLength <= max, `must be at most ${String(max)} bytes`);
}

const cellValueSchema: z.ZodType<CellValue> = z.lazy(() =>
  z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(cellValueSchema)]),
);

/**
 * A recipe table as it crosses (ADR 0135): its shape, strictly. What a schema cannot say —
 * unique names and keys, a value of its column's type — is `checkTable`'s, on the host, and
 * the ceilings are `pagedSource`'s.
 */
const tableSchema = z.strictObject({
  columns: z.array(
    z.strictObject({ name: z.string().min(1), type: z.enum(COLUMN_TYPES), origin: z.string() }),
  ),
  rows: z.array(
    z.strictObject({
      key: z.string().min(1),
      values: z.record(z.string(), cellValueSchema),
      provenance: z.strictObject({
        source: z.string().min(1),
        id: z.string().min(1),
        fetchedAt: z.string().min(1),
      }),
    }),
  ),
}) as unknown as z.ZodType<Table>;

/**
 * One planned operation as it crosses, in a plan and again in an `apply` request. `payload` is
 * the plugin's own data for applying it (ADR 0170), which made this protocol 16.
 */
const plannedOperationSchema = z.strictObject({
  write: z.string(),
  rowKey: z.string().optional(),
  description: z.string(),
  payload: jsonValueSchema.optional(),
}) as unknown as z.ZodType<PlannedOperation>;

/** A plan as it crosses (ADR 0135 decision 10): its shape, strictly; the rest is `checkPlan`'s. */
const planSchema = z.strictObject({
  target: z.string(),
  operations: z.array(plannedOperationSchema),
  count: z.number().int().nonnegative(),
}) as unknown as z.ZodType<Plan>;

/**
 * An `apply` answer as it crosses: its shape, strictly. Its length, and a `failed` entry's
 * reason, are the host's to check (`recipeRegistriesOf`), the same for an in-process plugin.
 */
const appliedBatchSchema = z.strictObject({
  operations: z.array(
    z.strictObject({
      status: z.enum(['applied', 'failed', 'skipped', 'continue']),
      reason: z.string().optional(),
      progress: z.string().optional(),
    }),
  ),
});

const argumentValuesSchema = z.record(z.string(), z.union([z.string(), z.number(), z.boolean()]));

/** A recipe verb's arguments, as data: the closed schema of ADR 0135, never JSON Schema. */
const argumentSpecSchema = z.strictObject({
  name: z.string().min(1).max(100),
  type: z.enum(['text', 'number', 'date', 'boolean']),
  positional: z.boolean().optional(),
  required: z.boolean().optional(),
  values: z.array(z.string()).max(200).optional(),
  // The same schema an in-process verb's descriptions meet in `checkRecipeVerb` (TYTO-687).
  description: argumentDescriptionSchema.optional(),
});

export const ISOLATED_POINTS: Readonly<Partial<Record<ContributionPoint, PointSpec>>> = {
  exporter: {
    method: 'registerExporter',
    data: z.strictObject({
      id: z.string().min(1),
      mime: z.string().min(1),
      extension: z.string().min(1),
      kinds: z.array(z.string().min(1)),
      rasterized: z.boolean(),
    }),
    callables: {
      exportFrame: {
        // Always four: absent options are sent as the empty options they mean, so the
        // guest's check does not have to know which trailing argument a caller may drop.
        args: z.tuple([sceneSchema, artworkSchema, frameSchema, exportFrameOptionsSchema]),
        send: ([scene, artwork, frame, options]) => [scene, artwork, frame, options ?? {}],
        // A document or a binary file's bytes (ADR 0221); bytes cross the desktop's JSON
        // channel as plugin-wire's `$tytoBytes` marker and arrive here as a `Uint8Array`.
        result: resultSchema(z.union([z.string(), z.instanceof(Uint8Array)])),
        failed: (problems) => err(problems),
      },
    },
  },
  'template-pack': {
    method: 'registerTemplatePack',
    data: z.strictObject({
      id: z.string().min(1),
      templates: z.array(templateManifestSchema),
      directory: z.string().min(1).optional(),
    }),
    callables: {
      // `build(template, call, faces, files)` on the host's side; the plugin's own function
      // is `build(template, context)` and returns a frame, which crosses as a result so a
      // throw and an answer arrive in one shape (ADR 0048) — beside the reports the
      // template made while it built (ADR 0058).
      build: {
        args: z.tuple([
          z.string().min(1),
          templateCallSchema,
          z.array(shippedFaceSchema),
          shippedFilesSchema,
        ]),
        send: ([template, call, faces, files]) => [
          template,
          call,
          faces ?? [],
          files ?? { images: {}, svgs: {} },
        ],
        result: resultSchema(templateAnswerSchema),
        failed: (problems) => err(problems),
        optional: true,
        receive: ([template, call, faces, files], guest) => {
          guest.faces.add(faces as readonly ShippedFace[]);
          const reports: TemplateReport[] = [];
          const context = {
            ...(call as object),
            measure: guest.faces.measure,
            // What the host read from the template's own folder (ADR 0062, TYTO-478).
            files: guestFiles(files as ShippedFiles),
            report: (report: TemplateReport) => {
              reports.push(report);
            },
          };
          reportsOf.set(context, reports);
          return [template, context];
        },
        reply: (frame, [, context]) => {
          const reports =
            typeof context === 'object' && context !== null ? reportsOf.get(context) : undefined;
          return ok({ frame, reports: reports ?? [] });
        },
      },
    },
  },
  // Data: a kit is geometry and a string, so the whole contribution crosses and nothing is
  // called back (ADR 0063). The schema bounds a path's length, because a kit rides every
  // call an installed code template answers.
  'brand-kit': {
    method: 'registerBrandKit',
    data: z.strictObject({
      id: z.string().min(1),
      brands: z.record(brandIdSchema, brandKitSchema),
    }),
    callables: {},
  },
  directive: {
    method: 'registerDirective',
    data: z.strictObject({ id: z.string().min(1), names: z.array(z.string().min(1)) }),
    callables: {
      transform: {
        args: z.tuple([directiveSchema]),
        send: ([directive]) => [directive],
        result: resultSchema(z.array(expandedDirectiveSchema)),
        failed: (problems) => err(problems),
      },
    },
  },
  'editor.command': {
    method: 'registerCommand',
    data: z.strictObject({ id: z.string().min(1), title: z.string() }),
    callables: {},
  },
  'editor.keymap': {
    method: 'registerKeymap',
    data: z.strictObject({
      id: z.string().min(1),
      bindings: z.record(z.string(), z.string()),
      mode: z.enum(['normal', 'vim']).optional(),
      when: z.string().min(1).optional(),
    }),
    callables: {},
  },
  // Data: a mapping names an operation the editor implements, so nothing is called back and a
  // keypress never waits on the plugin's process (ADR 0141).
  'editor.vim': {
    method: 'registerVim',
    data: z.strictObject({
      id: z.string().min(1).max(200),
      title: z.string().min(1).max(200).optional(),
      mappings: z
        .array(
          z.strictObject({
            keys: z.string().min(1).max(50),
            context: z.enum(['normal', 'visual', 'operatorPending', 'insert']).optional(),
            operation: z.string().min(1).max(200),
            args: z
              .record(z.string(), z.union([z.string().max(1000), z.number(), z.boolean()]))
              .optional(),
          }),
        )
        .max(200),
      ex: z
        .array(
          z.strictObject({
            name: z.string().min(1).max(100),
            shortName: z.string().min(1).max(100).optional(),
            command: z.string().min(1).max(200),
          }),
        )
        .max(100)
        .optional(),
    }),
    callables: {},
  },
  // Data plus an optional `call`: the page is a file the host serves and talks to the host
  // through the window's bridge (ADR 0045); what it asks of its own plugin reaches the plugin's
  // process here, checked on both sides with the same schemas, under the deadline of every call
  // (ADR 0173). Which panel's `call` runs is the host's to know from the frame, never the page's.
  panel: {
    method: 'registerPanel',
    data: z.strictObject({
      id: z.string().min(1),
      title: z.string().min(1),
      location: z.enum(['left', 'right', 'bottom']).optional(),
      entry: z.string().min(1).max(500),
    }),
    callables: {
      call: {
        args: z.tuple([panelCallRequestSchema]),
        send: ([request]) => [request],
        result: panelCallResultSchema,
        failed: (problems) => err(problems),
        optional: true,
      },
    },
  },
  // Data: a setting's rules cross as a form, and the host builds the schema from it, so the
  // value is validated on the host and nothing is called back (ADR 0145). No `schema`, no
  // `entries`, no `members`: a list form is how an isolated plugin checks entries one by one.
  configuration: {
    method: 'registerConfiguration',
    data: z.strictObject({
      id: z.string().min(1).max(200),
      form: settingFormSchema,
      default: z.unknown(),
      description: z.string().max(2000),
      options: z
        .array(
          z.strictObject({
            value: z.union([z.string().max(1000), z.number(), z.boolean(), z.null()]),
            description: z.string().max(1000),
          }),
        )
        .max(200)
        .optional(),
    }),
    callables: {},
  },
  // Data: the theme is a file the host reads out of the plugin's folder and validates itself,
  // so nothing is called back and no schema has to cross (ADR 0077).
  theme: {
    method: 'registerTheme',
    data: z.strictObject({
      id: z.string().min(1).max(200),
      label: z.string().min(1).max(200),
      kind: z.enum(THEME_KINDS),
      path: z.string().refine(isThemePath, 'must be a relative path inside the plugin folder'),
    }),
    callables: {},
  },
  // Data plus `fetch`, which stays in the plugin's process; the bytes cross back, bounded
  // here and again by the cache that keeps them (ADR 0117).
  'asset-source': {
    method: 'registerAssetSource',
    data: z.strictObject({
      id: z.string().min(1),
      schemes: z.array(z.string().regex(SOURCE_SCHEME)).min(1),
    }),
    callables: {
      fetch: {
        args: z.tuple([z.string().min(1).max(4096), sourceRequestSchema]),
        send: ([reference, request]) => [reference, request ?? {}],
        result: resultSchema(
          z.strictObject({
            bytes: boundedBytes(ASSET_SOURCE_MAX_BYTES),
            mime: z.string().min(1).max(100),
          }),
        ),
        failed: (problems) => err(problems),
      },
    },
  },
  'font-source': {
    method: 'registerFontSource',
    data: z.strictObject({
      id: z.string().min(1),
      families: z.array(z.string().min(1)).min(1),
    }),
    callables: {
      fetch: {
        args: z.tuple([fontFaceSchema, sourceRequestSchema]),
        send: ([face, request]) => [face, request ?? {}],
        result: resultSchema(boundedBytes(FONT_SOURCE_MAX_BYTES)),
        failed: (problems) => err(problems),
      },
    },
  },
  // Data plus `decode`, which stays in the plugin's process and reads the file through the
  // token it is handed; the PNG crosses back, bounded here and again by the cache (ADR 0223).
  'image-decoder': {
    method: 'registerImageDecoder',
    data: z.strictObject({
      id: z.string().min(1),
      extensions: z.array(z.string().regex(DECODER_EXTENSION)).min(1),
    }),
    callables: {
      decode: {
        args: z.tuple([
          z.strictObject({
            token: z.string().min(1).max(200),
            name: z.string().min(1).max(FILE_PATH_LIMIT),
            size: z.number().int().nonnegative(),
          }),
          z.strictObject({ layer: z.string().min(1).max(FILE_PATH_LIMIT).optional() }),
        ]),
        send: ([file, request]) => [file, request ?? {}],
        result: resultSchema(z.strictObject({ bytes: boundedBytes(IMAGE_DECODER_MAX_BYTES) })),
        failed: (problems) => err(problems),
      },
    },
  },
  // A source answers one page per call and a transform a whole table; which of the two a verb
  // has is checked by the host's `registerRecipeVerb`, against its kind (ADR 0135).
  'recipe-verb': {
    method: 'registerRecipeVerb',
    data: z.strictObject({
      id: z.string().min(1).max(200),
      kind: z.enum(RECIPE_VERB_KINDS),
      arguments: z.array(argumentSpecSchema).max(100),
      writes: z.array(z.string().min(1).max(100)).max(100).optional(),
    }),
    callables: {
      page: {
        args: z.tuple([
          z.strictObject({
            arguments: argumentValuesSchema,
            cursor: z.string().optional(),
            // A run without cache (ADR 0148). The host sends only `true`, but the field is typed
            // `boolean` for the plugin, so a host that spells an ordinary run `false` still passes.
            refresh: z.boolean().optional(),
            ...verbSection,
          }),
        ]),
        send: ([request]) => [request],
        result: resultSchema(
          z.strictObject({
            table: tableSchema,
            cursor: z.string().min(1).max(4096).optional(),
            truncated: z.boolean().optional(),
          }),
        ),
        failed: (problems) => err(problems),
        optional: true,
      },
      transform: {
        args: z.tuple([
          z.strictObject({
            arguments: argumentValuesSchema,
            table: tableSchema,
            // A run without cache, as for `page` (TYTO-681): a transform may read remote data.
            refresh: z.boolean().optional(),
            ...verbSection,
          }),
        ]),
        send: ([request]) => [request],
        result: resultSchema(tableSchema),
        failed: (problems) => err(problems),
        optional: true,
      },
      // An action's or a sink's. Its writes and its count are held to the verb's declaration
      // by `checkPlan` on the host, which says so in a person's words.
      plan: {
        args: z.tuple([
          z.strictObject({ arguments: argumentValuesSchema, table: tableSchema, ...verbSection }),
        ]),
        send: ([request]) => [request],
        result: resultSchema(planSchema),
        failed: (problems) => err(problems),
        optional: true,
      },
      // An action's or a sink's, optional: one batch of the plan as shown (ADR 0170). A call
      // that fails here — a deadline, a crash, a refused answer — is answered as a refusal,
      // which the host reads as a batch with no answer.
      apply: {
        args: z.tuple([
          z.strictObject({
            arguments: argumentValuesSchema,
            operations: z.array(plannedOperationSchema),
            target: z.string(),
            ...verbSection,
          }),
        ]),
        send: ([request]) => [request],
        result: resultSchema(appliedBatchSchema),
        failed: (problems) => err(problems),
        optional: true,
      },
    },
  },
  'recipe-derivation': {
    method: 'registerRecipeDerivation',
    data: z.strictObject({
      id: z.string().min(1).max(200),
      requires: z.array(z.string().min(1)),
      produces: z.array(z.string().min(1)),
    }),
    callables: {
      derive: {
        args: z.tuple([tableSchema]),
        send: ([table]) => [table],
        result: resultSchema(tableSchema),
        failed: (problems) => err(problems),
      },
    },
  },
};

/**
 * Points an isolated plugin cannot register into yet, and the method that reaches each.
 *
 * `source`, `sink` and `rasterizer` carry a value whose type lives in a Node package and
 * whose methods nothing here names. Refused by name, so a plugin learns which one, rather
 * than registering something that could never be called.
 */
export const NOT_YET_ISOLATED: Readonly<Record<string, ContributionPoint>> = {
  registerSource: 'source',
  registerSink: 'sink',
  registerRasterizer: 'rasterizer',
};

export function pointSpecOf(point: string): PointSpec | undefined {
  return (ISOLATED_POINTS as Readonly<Record<string, PointSpec | undefined>>)[point];
}
