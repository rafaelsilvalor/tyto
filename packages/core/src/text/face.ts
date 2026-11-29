import * as fontkit from 'fontkit';

import type { FontFace, FontSource } from '../ports/font-source.js';

/**
 * A parsed face, reduced to the three questions layout asks it.
 *
 * fontkit rather than opentype.js because it shapes: `layout()` applies the font's own
 * kerning and ligature tables, which is what a browser does, and a width that ignores them
 * drifts a pixel or two per word. Measured against Chromium on the bundled Source Sans 3 at
 * 15px — "Turma nova" 74.25 against 74.25, "Inscrições abertas até o dia 30." 190.65
 * against 190.65625 — the difference is under a hundredth of a pixel, which is Chromium
 * rounding to its 1/64 LayoutUnit and not a disagreement about the glyphs.
 *
 * It also keeps `core` pure, but conditionally, which is the part worth spelling out.
 * `create()` takes bytes, so nothing here opens a file and `fontkit.openSync` is the one
 * function this package may never call — that half is on this file. The other half is not:
 * fontkit ships two builds and its `exports` map picks between them by condition, and the
 * `node` one imports `fs`. Resolving that condition for a browser target is the only way
 * this package can end up with a Node dependency, and the decision lives in a bundler
 * config rather than here. ADR 0010 carries the rule; the same holds for `yaml`, and
 * `tools/repo-checks/src/pure-export-conditions.test.ts` is what measures both.
 */

/**
 * `create` is typed as taking a Node `Buffer`, which a pure package has no types for and
 * fontkit does not actually require — it reads a `Uint8Array`. Narrowed here, once, rather
 * than cast at every call site.
 */
const createFont = fontkit.create as unknown as (bytes: Uint8Array) => unknown;

interface FontkitFont {
  readonly unitsPerEm: number;
  /** hhea ascender, in the font's units. */
  readonly ascent: number;
  /** hhea descender, negative, in the font's units. */
  readonly descent: number;
  readonly 'OS/2'?: TypoTables;
  /** OS/2 `sCapHeight`; fontkit answers 0 or undefined for a face without one. */
  readonly capHeight?: number;
  layout(text: string): {
    readonly advanceWidth: number;
    readonly bbox: { readonly minY: number; readonly maxY: number };
  };
  hasGlyphForCodePoint(codePoint: number): boolean;
}

function isFont(value: unknown): value is FontkitFont {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<FontkitFont>;
  return (
    typeof candidate.unitsPerEm === 'number' &&
    typeof candidate.layout === 'function' &&
    typeof candidate.hasGlyphForCodePoint === 'function'
  );
}

export interface Face {
  /**
   * How far the pen moves across for `text` at one em, before letter spacing.
   *
   * In em units rather than pixels so a caller can try three sizes without three
   * shapings — which is exactly what `overflow: 'shrink'` does.
   */
  advance(text: string): number;
  /** Ascent plus descent, in em. The height of the glyph box, which is not the leading. */
  readonly contentHeight: number;
  /**
   * The face's ascent and descent, in em, descent positive: the ones Chromium builds an inline
   * box from (`inlineBoxMetrics`, ADR 0235) — OS/2 typo where the font sets USE_TYPO_METRICS,
   * hhea where it does not. Where CSS centres the strut of a line, so where a formula's box
   * starts to make the line taller (ADR 0206), and where a run's box is placed from (ADR 0231).
   * Optional so a hand-made face still type-checks; layout splits `contentHeight` 4:1 then.
   */
  readonly ascent?: number;
  readonly descent?: number;
  /**
   * The face's cap height (OS/2 `sCapHeight`), in em: what a run's box is measured from
   * (ADR 0231), and the number CSS's `cap` unit reads. Absent when the face declares none.
   */
  readonly capHeight?: number;
  /**
   * How far the ink of `text` reaches above and below the baseline, in em, below positive:
   * the glyphs' bounding box, which is what a fraction's clearance is measured from (ADR
   * 0206). `undefined` for text with no ink, such as spaces.
   */
  ink?(text: string): { readonly ascent: number; readonly descent: number } | undefined;
  /**
   * Whether the face draws this code point itself, from its `cmap` (TYTO-484, ADR 0168).
   *
   * A face that lacks a glyph still *measures* it, as `.notdef`, while a browser draws it in
   * whatever face it finds next: the width measured and the width drawn part ways. Layout
   * asks this first, and hands what the face lacks to the symbol chain.
   *
   * Optional so a hand-made face (a test's fixed-width stand-in) still type-checks; left out,
   * the face is taken to draw everything, which is what layout assumed before ADR 0168.
   */
  has?(codePoint: number): boolean;
}

/**
 * Faces by family, weight and style, parsed once.
 *
 * A `Map` keyed on the same string the exporters key a `@font-face` on. Parsing Source Sans
 * 3 is about a millisecond and a scene asks for the same face once per run, so the cache is
 * about not doing it per word.
 */
export interface FaceCache {
  get(face: FontFace): Face | undefined;
}

function keyOf(face: FontFace): string {
  return `${face.family}|${String(face.weight)}|${face.style}`;
}

export function createFaceCache(fonts: FontSource): FaceCache {
  const faces = new Map<string, Face | undefined>();

  return {
    get(face: FontFace): Face | undefined {
      const key = keyOf(face);
      // `has` rather than a truthy check: a face nothing bundles caches as `undefined`,
      // and re-asking the port for it once per word would be the slow path.
      if (faces.has(key)) return faces.get(key);

      const built = build(fonts.outlines(face));
      faces.set(key, built);
      return built;
    },
  };
}

function build(bytes: Uint8Array | undefined): Face | undefined {
  if (bytes === undefined) return undefined;

  let parsed: unknown;
  try {
    parsed = createFont(bytes);
  } catch {
    // Bytes that are not a font are the caller's problem to notice, not a reason to take
    // the compile down: layout falls back to the lines the brief wrote, which is what
    // happens when there is no font at all.
    return undefined;
  }

  // A `.ttc` parses to a collection, which is a container and not a face. Nothing bundles
  // one today; refusing is better than picking its first font and measuring a stranger.
  if (!isFont(parsed)) return undefined;

  const font = parsed;
  const unitsPerEm = font.unitsPerEm;
  if (unitsPerEm <= 0) return undefined;

  const widths = new Map<string, number>();
  const { ascent, descent } = inlineBoxMetrics(font);

  return {
    advance(text: string): number {
      const cached = widths.get(text);
      if (cached !== undefined) return cached;
      const advance = font.layout(text).advanceWidth / unitsPerEm;
      widths.set(text, advance);
      return advance;
    },
    contentHeight: (ascent + descent) / unitsPerEm,
    ascent: ascent / unitsPerEm,
    descent: descent / unitsPerEm,
    ...(typeof font.capHeight === 'number' && font.capHeight > 0
      ? { capHeight: font.capHeight / unitsPerEm }
      : {}),
    ink(text: string) {
      const box = font.layout(text).bbox;
      if (!Number.isFinite(box.minY) || !Number.isFinite(box.maxY)) return undefined;
      return { ascent: box.maxY / unitsPerEm, descent: -box.minY / unitsPerEm };
    },
    has(codePoint: number): boolean {
      return font.hasGlyphForCodePoint(codePoint);
    },
  };
}

/** The slice of the OS/2 table that decides which vertical metrics a browser uses. */
interface TypoTables {
  readonly fsSelection?: { readonly useTypoMetrics?: boolean };
  readonly typoAscender?: number;
  readonly typoDescender?: number;
}

/**
 * The ascent and descent Chromium builds a run's inline box from, in the font's units, descent
 * positive (ADR 0235): OS/2 `sTypoAscender` and `sTypoDescender` when the font sets
 * `fsSelection` bit 7 (USE_TYPO_METRICS), hhea otherwise.
 *
 * Measured, not assumed (TYTO-907): one copy of IBM Plex Mono Bold with only that bit flipped
 * draws an inline box 103 px above the baseline and 28 below at 100 px with the bit off (hhea,
 * 1025 and 275) and 78 and 22 with it on (typo, 780 and 220), in system Chrome 158 and in
 * Electron 44's Chromium 152 alike. CircularXX sets the bit, and reading its hhea put a run's
 * box 12 px too low. fontkit's own `ascent` is always hhea, which is why this reads OS/2.
 */
export function inlineBoxMetrics(font: {
  readonly ascent: number;
  readonly descent: number;
  readonly 'OS/2'?: TypoTables;
}): { readonly ascent: number; readonly descent: number } {
  const os2 = font['OS/2'];
  const typoAscender = os2?.typoAscender;
  const typoDescender = os2?.typoDescender;
  if (
    os2?.fsSelection?.useTypoMetrics === true &&
    typeof typoAscender === 'number' &&
    typeof typoDescender === 'number'
  ) {
    return { ascent: typoAscender, descent: -typoDescender };
  }
  // `descent` is negative in a font's own units, which is why this takes its magnitude.
  return { ascent: font.ascent, descent: -font.descent };
}

interface DescriptiveTables {
  readonly familyName?: unknown;
  readonly italicAngle?: unknown;
  readonly name?: { readonly records?: { readonly preferredFamily?: Record<string, string> } };
  readonly 'OS/2'?: {
    readonly usWeightClass?: unknown;
    readonly fsSelection?: { readonly italic?: boolean };
  };
}

/**
 * The face a font file holds, read from its own tables rather than from its file name.
 *
 * Here and not in `@tyto/fonts`, which reads installed files (ADR 0037) and is the one
 * package the desktop ships outside its bundle: a `fontkit` import there would be a module
 * the packaged app does not contain. `core` already bundles fontkit, and naming a face from
 * its bytes opens no file, so the adapter is handed this function instead of importing it.
 *
 * The preferred family (name ID 16) where there is one, because that is the family a type
 * designer groups weights under: CircularXX's Medium says `CircularXX Medium` in the legacy
 * family field and `CircularXX` in the preferred one. Italic is the slant *or* the flag,
 * because CircularStd sets the angle to -12 and leaves `fsSelection.italic` false. Both
 * measured on the maintainer's installed files for TYTO-182.
 */
export function describeFace(bytes: Uint8Array): FontFace | undefined {
  let parsed: unknown;
  try {
    parsed = createFont(bytes);
  } catch {
    return undefined;
  }
  if (!isFont(parsed)) return undefined;

  const tables = parsed as DescriptiveTables;
  const os2 = tables['OS/2'];
  const weight = os2?.usWeightClass;
  if (typeof tables.familyName !== 'string' || typeof weight !== 'number') return undefined;

  const preferred = tables.name?.records?.preferredFamily;
  const family = preferred?.en ?? Object.values(preferred ?? {})[0] ?? tables.familyName;
  const slanted = typeof tables.italicAngle === 'number' && tables.italicAngle !== 0;
  const italic = slanted || os2?.fsSelection?.italic === true;
  return { family, weight, style: italic ? 'italic' : 'normal' };
}
