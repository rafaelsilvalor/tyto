import { runsOf, text } from '@tyto/core/template';

import { type Block } from './blocks.js';
import { type TextLeafOptions, textLeafIn } from './text-leaf.js';

import type { FontMetrics } from './cap-text.js';
import { type Area, type ParameterSchema, type ValuesOf, parameterValues } from './parameters.js';

import type { Highlights } from './highlight.js';
import type { FontRef, Inline, RichText, TemplateContext, TextRun } from '@tyto/core';
import type { NonEmpty, TextOptions } from '@tyto/core/template';

/**
 * Text as a {@link Block}: a brief's words at a size somebody stated, or at the size they
 * measure to.
 *
 * Moved here from the weekly agenda's `parts.ts` by TYTO-185. Neither function knows a colour or
 * a face — both arrive in a {@link TextStyle} — so they are mechanism, and mechanism is what
 * this package owns.
 */

/** What a template is handed to ask how tall its text will be (ADR 0038). */
export type Measure = TemplateContext['measure'];

/** The four things a run of brief text is drawn with. */
export interface TextStyle {
  readonly font: FontRef;
  readonly size: number;
  readonly weight: number;
  readonly color: string;
  /**
   * What `**…**`, `*…*` and marks look like in this text. Absent is the house default — bold at
   * 700 in the surrounding colour — because `**…**` works in every template (TYTO-554).
   */
  readonly highlights?: Highlights;
  /**
   * The px between two paragraphs — a blank line between two lines of the brief's text — on
   * top of the line advance (ADR 0205). Absent is 0: a paragraph is drawn as any other line
   * break, exactly as before paragraphs existed.
   */
  readonly paragraphSpacing?: number;
}

/** Everything `text()` takes except what these functions decide themselves. */
export type TextBlockOptions = Omit<TextOptions, 'runs' | 'box'>;

/**
 * At least one run, or nothing.
 *
 * `text()` takes `NonEmpty<TextRun>` because a text node with no runs is
 * `E_SCENE_EMPTY_TEXT` — the SDK makes it unwritable rather than diagnosable. A brief can
 * still leave a field empty, so somebody has to turn "no runs" into "no node", and this is
 * the narrowing that lets the compiler check that it happened.
 */
export function atLeastOne(runs: readonly TextRun[]): NonEmpty<TextRun> | undefined {
  const [first, ...rest] = runs;
  return first === undefined ? undefined : [first, ...rest];
}

function runsIn(value: RichText, style: TextStyle): NonEmpty<TextRun> | undefined {
  return atLeastOne(
    runsOf(
      value,
      { font: style.font, size: style.size, weight: style.weight, color: style.color },
      style.paragraphSpacing === undefined
        ? style.highlights?.options
        : { ...style.highlights?.options, paragraphSpacing: style.paragraphSpacing },
    ),
  );
}

/**
 * A text block of a stated size, or the same space drawn empty.
 *
 * The size is stated either way, which is what keeps a row the same shape when one of its
 * fields was left empty in the brief.
 */
export function textBlock(
  value: RichText,
  size: { readonly w: number; readonly h: number },
  style: TextStyle,
  options: TextBlockOptions = {},
): Block {
  const { given, rest } = splitOptions(options);
  return withoutAnchor(
    textIn(value, { width: size.w, height: size.h }, style, given, { text: rest }),
  );
}

/**
 * A text block as tall as its lines, and never shorter than `minHeight`.
 *
 * **It wraps and grows rather than shrinking** (TYTO-184). The text is built with the width
 * and no height, asked how tall it comes out, and given that height — never less than
 * `minHeight`, so a short line is drawn exactly as a fixed box would draw it.
 *
 * Where nothing can measure (`measure` answers `undefined`: no faces in this compile), the
 * box is `minHeight` and a long line shrinks into it. That height is a guess, and the
 * exporter's own wrap can differ from it.
 */
export function grownTextBlock(
  value: RichText,
  width: number,
  minHeight: number,
  style: TextStyle,
  measure: Measure,
  options: TextBlockOptions = {},
): Block {
  const { given, rest } = splitOptions(options);
  return withoutAnchor(
    grownTextIn(
      value,
      { width, height: Infinity },
      style,
      { ...given, minHeight },
      { measure, text: rest },
    ),
  );
}

/* --------------------------------------------------------- the area-taking forms -- */

/** The numbers and choices a text block uses (TYTO-891); defaults are `text()`'s own. */
export const TEXT_PARAMETERS = {
  lineHeight: {
    kind: 'ratio',
    default: 1.2,
    min: 0,
    description: 'From one line to the next, as a multiple of the size.',
  },
  letterSpacing: { kind: 'length', default: 0, description: 'Space added between letters, in px.' },
  align: {
    kind: 'choice',
    default: 'left',
    choices: ['left', 'center', 'right', 'justify'],
    description: 'Where each line sits across the box.',
  },
  valign: {
    kind: 'choice',
    default: 'top',
    choices: ['top', 'middle', 'bottom'],
    description: 'Where the lines sit down the box.',
  },
  overflow: {
    kind: 'choice',
    default: 'clip',
    choices: ['clip', 'shrink', 'grow'],
    description: 'What the text does when it does not fit its box.',
  },
} as const satisfies ParameterSchema;

export type TextParameters = ValuesOf<typeof TEXT_PARAMETERS>;

/** The numbers a grown text block uses: the text's, and the least height it takes. */
export const GROWN_TEXT_PARAMETERS = {
  ...TEXT_PARAMETERS,
  minHeight: {
    kind: 'length',
    default: 0,
    min: 0,
    description: 'The least height the block takes, in px, however few its lines.',
  },
} as const satisfies ParameterSchema;

export type GrownTextParameters = ValuesOf<typeof GROWN_TEXT_PARAMETERS>;

/** Everything `text()` takes that the schema does not: the node's name, id, effects… */
export type TextNodeOptions = Omit<TextBlockOptions, keyof TextParameters>;

interface TextFormOptions {
  readonly text?: TextNodeOptions;
  readonly measure?: Measure;
  readonly metrics?: FontMetrics;
}

/**
 * `value` in a box as large as `area`, drawn empty when the brief left it empty, with its anchor
 * at its first capitals and last baseline (ADR 0230 decision 2): its lines are measured when
 * `measure` can, else counted as written. With an unbounded height the box has none and the
 * block is as tall as its lines. `overflow` is how far the lines run past a bounded box.
 *
 * A shortcut over the text leaf with `size: 'fixed'` (TYTO-920, ADR 0234).
 */
export function textIn(
  value: RichText,
  area: Area,
  style: TextStyle,
  given: Partial<TextParameters> = {},
  options: TextFormOptions = {},
): Block & { readonly overflow: number } {
  const values = parameterValues(TEXT_PARAMETERS, given);
  return textLeafIn(area, {
    value,
    style,
    given: { size: 'fixed', ...values },
    ...formOptions(options),
  });
}

/**
 * `value` as tall as its lines measure at `area`'s width, never shorter than `minHeight`; with
 * nothing to measure, `minHeight` tall and shrunk into it. Its anchor as {@link textIn}'s;
 * `overflow` is how far it runs past a bounded area.
 *
 * A shortcut over the text leaf with `size: 'grow'`, `growBy: 'height'` (TYTO-920, ADR 0234).
 */
export function grownTextIn(
  value: RichText,
  area: Area,
  style: TextStyle,
  given: Partial<GrownTextParameters> = {},
  options: TextFormOptions = {},
): Block & { readonly overflow: number } {
  const values = parameterValues(GROWN_TEXT_PARAMETERS, given);
  return textLeafIn(area, {
    value,
    style,
    given: { size: 'grow', growBy: 'height', ...values },
    ...formOptions(options),
  });
}

function formOptions(
  options: TextFormOptions,
): Pick<TextLeafOptions, 'text' | 'measure' | 'metrics'> {
  return {
    ...(options.text === undefined ? {} : { text: options.text }),
    ...(options.measure === undefined ? {} : { measure: options.measure }),
    ...(options.metrics === undefined ? {} : { metrics: options.metrics }),
  };
}

/** The text options the schema names, and everything else for the node. */
function splitOptions(options: TextBlockOptions): {
  readonly given: Partial<TextParameters>;
  readonly rest: TextNodeOptions;
} {
  const { lineHeight, letterSpacing, align, valign, overflow, ...rest } = options;
  return {
    given: {
      ...(lineHeight === undefined ? {} : { lineHeight }),
      ...(letterSpacing === undefined ? {} : { letterSpacing }),
      ...(align === undefined ? {} : { align }),
      ...(valign === undefined ? {} : { valign }),
      ...(overflow === undefined ? {} : { overflow }),
    },
    rest,
  };
}

/** The block the older forms returned: no anchor, no overflow. */
function withoutAnchor(item: Block): Block {
  return { width: item.width, height: item.height, draft: item.draft };
}

/**
 * How wide a brief's words come out on one line, rounded up to a whole pixel: 0 for an empty
 * field, and nothing when nothing can measure.
 *
 * Rounded up so a box made exactly this wide never wraps the line it was measured for over a
 * fraction of a pixel.
 */
export function naturalWidth(
  value: RichText,
  style: TextStyle,
  measure: Measure,
): number | undefined {
  const runs = runsIn(value, style);
  if (runs === undefined) return 0;
  const measured = measure(text({ runs, box: {} }));
  return measured === undefined ? undefined : Math.ceil(measured.width);
}

/**
 * A brief's words in capitals, as Portuguese sets them (`ç` → `Ç`), whatever the brief typed.
 * Only the words change: emphasis, marks and line breaks stay where they were (TYTO-860).
 *
 * The words inside bold, italic and a mark are set in capitals too, at any depth, so a title
 * with a highlighted word comes out in capitals whole (TYTO-917). A formula is left as typed:
 * its letters are symbols, and `x` is not `X`.
 */
export function capitals(value: RichText): RichText {
  return value.map(capitalInline);
}

function capitalInline(inline: Inline): Inline {
  switch (inline.kind) {
    case 'text':
      return { ...inline, value: inline.value.toLocaleUpperCase('pt-BR') };
    case 'bold':
    case 'italic':
    case 'mark':
      return { ...inline, children: capitals(inline.children) };
    case 'break':
    case 'formula':
      return inline;
  }
}
