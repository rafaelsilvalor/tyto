import { group, runsOf, text } from '@tyto/core/template';

import { type Anchor, type Block, block } from './blocks.js';
import { DEFAULT_METRICS, type FontMetrics, capOffset } from './cap-text.js';
import { KEEP_TOGETHER_RULES, type KeepTogetherRule, keepTogether } from './keep-together.js';
import { type LabelValueParameters, type LabelValueStyles, labelValueRuns } from './label-value.js';
import { type Area, type ParameterSchema, type ValuesOf, parameterValues } from './parameters.js';
import { rebreak } from './rhythm.js';
import { lines as linesOf, plain } from './rows.js';
import {
  type Measure,
  type TextNodeOptions,
  type TextStyle,
  atLeastOne,
  capitals,
} from './text.js';

import type { RichText, TextRun } from '@tyto/core';
import type { NonEmpty, TextDraft } from '@tyto/core/template';

/**
 * One text leaf (TYTO-920, ADR 0234): the brief's words in a box that is the room (`fixed`) or
 * grows to its lines (`grow`); part B adds the largest type that fits (`fit`) and a box as wide as
 * its widest line (`hug`). Seven kit pieces answered those questions on their own; `textIn`,
 * `grownTextIn`, `capText`, and `signatureLine` and `slideCounter` over `capText`, are shortcuts
 * over this leaf now, drawing byte for byte what they drew (`text-frozen.test.ts`); `fitText`
 * and `huggedText` follow in part B.
 *
 * The names are not `text`, `textIn` and `TEXT_PARAMETERS`: the first is core's text node, which
 * the kit and templates import beside the kit; the other two are the fixed box's published
 * function and schema, with other signatures.
 */

/** The numbers and choices a text leaf uses, so the leaf is a node panel (ADR 0224 decision 2). */
export const TEXT_LEAF_PARAMETERS = {
  size: {
    kind: 'choice',
    default: 'fixed',
    choices: ['fixed', 'grow'],
    description:
      'How the box answers its room: the room itself, or as tall as its lines. One choice, ' +
      'which `fit` and `hug` join (TYTO-920 part B): grow and fit are opposite answers to text ' +
      'that does not fit, and must not be combinable.',
  },
  growBy: {
    kind: 'choice',
    default: 'height',
    choices: ['height', 'lines'],
    description:
      "With `grow`: the measured height written into the text's box, or its lines counted at " +
      'the line pitch, the text node left with no height of its own.',
  },
  measureFrom: {
    kind: 'choice',
    default: 'box',
    choices: ['box', 'capitals'],
    description:
      'How tall the text counts against its room: its line boxes, or from its first capitals ' +
      'to its last baseline (ADR 0230).',
  },
  typeSize: {
    kind: 'length',
    default: 0,
    min: 0,
    description:
      "The type size, in px: the anchor's and the estimate's. 0 takes the style's size, else 32.",
  },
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
    description: "What the text node does when it does not fit its box, in the exporter's hands.",
  },
  minHeight: {
    kind: 'length',
    default: 0,
    min: 0,
    description: 'With `grow`: the least height the block takes, in px, however few its lines.',
  },
  estimatedAdvance: {
    kind: 'ratio',
    default: 0.55,
    min: 0,
    description:
      "A character's advance, in em, when nothing can measure the text; with `grow` by lines, " +
      '0 counts only the lines the runs write.',
  },
  keepTogether: {
    kind: 'choice',
    default: 'no',
    choices: ['no', 'yes'],
    description:
      'Preparation, first: no-break spaces where the rules say two words stay on one line.',
  },
  capitals: {
    kind: 'choice',
    default: 'no',
    choices: ['no', 'yes'],
    description: 'Preparation, second: the words in capitals, as Portuguese sets them.',
  },
  rebreak: {
    kind: 'choice',
    default: 'no',
    choices: ['no', 'yes'],
    description:
      'Preparation, last: once measured, a word moved down so no line ends a paragraph alone ' +
      '(`fixed` and `grow` only).',
  },
  collapse: {
    kind: 'choice',
    default: 'never',
    choices: ['never', 'when-empty'],
    description:
      'In an area: whether a leaf the brief left empty takes no room and no gap (ADR 0232).',
  },
} as const satisfies ParameterSchema;

export type TextLeafParameters = ValuesOf<typeof TEXT_LEAF_PARAMETERS>;

/**
 * The parameters `signatureLine` and `slideCounter` are presets of (TYTO-887, TYTO-888): one line
 * grown by its lines and placed by its capitals.
 */
export const TEXT_LEAF_PRESETS = {
  signatureLine: {
    size: 'grow',
    growBy: 'lines',
    typeSize: 24,
    lineHeight: 1,
    align: 'center',
    estimatedAdvance: 0,
  },
  slideCounter: {
    size: 'grow',
    growBy: 'lines',
    typeSize: 28,
    lineHeight: 1,
    align: 'left',
    estimatedAdvance: 0,
  },
} as const satisfies Record<string, Partial<TextLeafParameters>>;

/** A text leaf's words and everything that is not a number or a choice. */
export interface TextLeafOptions {
  /** The brief's words, prepared in the fixed order (ADR 0234). */
  readonly value?: RichText;
  /** Or runs already styled, drawn as given: no preparation reads them. */
  readonly runs?: readonly TextRun[];
  /** The words' face, weight, colour, highlights; its size is the type size unless `typeSize`. */
  readonly style?: Omit<TextStyle, 'size'> & { readonly size?: number };
  readonly given?: Partial<TextLeafParameters>;
  /** The rules `keepTogether: 'yes'` applies; the kit's when absent. */
  readonly keepTogetherRules?: readonly KeepTogetherRule[];
  /** Lines written `Label: value`, as runs in two styles, in place of the highlights. */
  readonly labelValue?: {
    readonly styles: LabelValueStyles;
    readonly given?: Partial<LabelValueParameters>;
    readonly value?: (value: string) => string;
  };
  /** With `grow` by lines: how many lines the text takes, when the caller knows. */
  readonly lines?: number;
  readonly name?: string;
  readonly measure?: Measure;
  readonly metrics?: FontMetrics;
  /** Any other option of the text node (id, effects, transform…), passed through. */
  readonly text?: TextNodeOptions;
}

/** A laid-out text leaf: a block, and how far it runs past its room. */
export type TextLeafBlock = Block & { readonly overflow: number };

/**
 * The leaf as an area's child (ADR 0232): laid out in the room the area gives it, and absent when
 * the brief left it empty and `collapse` is `'when-empty'`.
 */
export function textLeaf(options: TextLeafOptions): (room: Area) => TextLeafBlock | undefined {
  return (room) => {
    const values = parameterValues(TEXT_LEAF_PARAMETERS, options.given ?? {});
    const laid = textLeafIn(room, options);
    const empty = laid.draft.kind === 'group' && laid.draft.children.length === 0;
    return empty && values.collapse === 'when-empty' ? undefined : laid;
  };
}

/**
 * The words laid out in `room` by `size`, prepared first in a fixed order: keepTogether, then
 * capitals, then runs (highlights, or label/value), then rebreak (once measured). Its anchor
 * is at its first capitals and last baseline; `overflow` is how far it runs past a bounded room.
 */
export function textLeafIn(room: Area, options: TextLeafOptions): TextLeafBlock {
  const values = parameterValues(TEXT_LEAF_PARAMETERS, options.given ?? {});
  const size = values.typeSize > 0 ? values.typeSize : (options.style?.size ?? DEFAULT_TYPE_SIZE);
  const runs = preparedRuns(preparedValue(options, values), options, size);
  const mode =
    values.size === 'fixed' ? fixed : values.growBy === 'height' ? grownByHeight : grownByLines;
  const laid = (each: NonEmpty<TextRun> | undefined): TextLeafBlock =>
    mode(each, room, size, values, options);
  const first = laid(runs);
  return measuredFrom(rebroken(first, runs, values, options, laid), room, values);
}

const DEFAULT_TYPE_SIZE = 32;

/* ---------------------------------------------------------------- preparation -- */

/**
 * The words after the two steps that rewrite them: keepTogether, then capitals. In that order
 * because the rules read the words as written — `10 km` is glued, `10 KM` is not — and capitals
 * keep a no-break space where it is.
 */
function preparedValue(options: TextLeafOptions, values: TextLeafParameters): RichText {
  let value = options.value ?? [];
  if (values.keepTogether === 'yes')
    value = keepTogether(value, options.keepTogetherRules ?? KEEP_TOGETHER_RULES);
  if (values.capitals === 'yes') value = capitals(value);
  return value;
}

/** The runs: given ones as they are, else label/value when asked, else the highlights'. */
function preparedRuns(
  value: RichText,
  options: TextLeafOptions,
  size: number,
): NonEmpty<TextRun> | undefined {
  if (options.runs !== undefined) return atLeastOne(options.runs);
  if (options.labelValue !== undefined) {
    const { styles, given, value: glue } = options.labelValue;
    return atLeastOne(
      labelValueRuns(
        linesOf(value).map((line) => plain(line)),
        styles,
        given,
        glue === undefined ? {} : { value: glue },
      ),
    );
  }
  const style = options.style;
  if (style === undefined) return undefined;
  return atLeastOne(
    runsOf(
      value,
      { font: style.font, size, weight: style.weight, color: style.color },
      style.paragraphSpacing === undefined
        ? style.highlights?.options
        : { ...style.highlights?.options, paragraphSpacing: style.paragraphSpacing },
    ),
  );
}

/** The leaf laid out again with one word moved down, when `rebreak` finds an orphan. */
function rebroken(
  first: TextLeafBlock,
  runs: NonEmpty<TextRun> | undefined,
  values: TextLeafParameters,
  options: TextLeafOptions,
  laid: (runs: NonEmpty<TextRun>) => TextLeafBlock,
): TextLeafBlock {
  if (values.rebreak === 'no' || runs === undefined) return first;
  if (first.draft.kind !== 'text' || options.measure === undefined) return first;
  const draft = first.draft as TextDraft;
  const measured = options.measure({ ...draft, box: { w: draft.box.w } });
  const moved = measured === undefined ? undefined : rebreak(runs, measured.runs);
  const again = moved === undefined ? undefined : atLeastOne(moved);
  return again === undefined ? first : laid(again);
}

/** With `measureFrom: 'capitals'`, the overflow of the capitals' extent against the room. */
function measuredFrom(laid: TextLeafBlock, room: Area, values: TextLeafParameters): TextLeafBlock {
  if (values.measureFrom === 'box' || laid.anchor === undefined) return laid;
  const extent = laid.anchor.baseline - laid.anchor.capTop;
  return {
    ...laid,
    overflow: Number.isFinite(room.height) ? Math.max(0, extent - room.height) : 0,
  };
}

/* ---------------------------------------------------------------------- sizes -- */

/** The same room, painted with nothing: a group is a transform and a list, one node. */
function nothing(width: number, height: number): TextLeafBlock {
  return { ...block(width, height, group({ children: [] })), overflow: 0 };
}

/** The node options the schema decides, for a node in a box. */
function nodeValues(values: TextLeafParameters) {
  return {
    lineHeight: values.lineHeight,
    letterSpacing: values.letterSpacing,
    align: values.align,
    valign: values.valign,
    overflow: values.overflow,
  };
}

/** `fixed`: the box is the room; with an unbounded height, as tall as its lines. */
function fixed(
  runs: NonEmpty<TextRun> | undefined,
  room: Area,
  size: number,
  values: TextLeafParameters,
  options: TextLeafOptions,
): TextLeafBlock {
  const bounded = Number.isFinite(room.height);
  if (runs === undefined) return nothing(room.width, bounded ? room.height : 0);
  const draft = text({
    ...options.text,
    ...named(options),
    runs,
    box: bounded ? { w: room.width, h: room.height } : { w: room.width },
    ...nodeValues(values),
  });
  const probe = draft.box.h === undefined ? draft : { ...draft, box: { w: draft.box.w } };
  const measured = options.measure?.(probe);
  const lines = measured?.lines ?? linesWritten(runs);
  const tall = measured?.height ?? lines * values.lineHeight * size;
  const height = bounded ? room.height : tall;
  return {
    ...block(room.width, height, draft),
    anchor: anchorIn(height, lines, size, values, options.metrics),
    overflow: bounded ? Math.max(0, tall - room.height) : 0,
  };
}

/** `grow` by height: as tall as its lines measure, never under `minHeight`; else shrunk into it. */
function grownByHeight(
  runs: NonEmpty<TextRun> | undefined,
  room: Area,
  size: number,
  values: TextLeafParameters,
  options: TextLeafOptions,
): TextLeafBlock {
  const width = room.width;
  if (runs === undefined) return nothing(width, values.minHeight);
  const node = (box: { readonly w: number; readonly h?: number }, overflow = values.overflow) =>
    text({ ...options.text, ...named(options), runs, box, ...nodeValues(values), overflow });
  const measured = options.measure?.(node({ w: width }));
  const height =
    measured === undefined ? values.minHeight : Math.max(values.minHeight, measured.height);
  const draft =
    measured === undefined
      ? node({ w: width, h: height }, 'shrink')
      : node({ w: width, h: height });
  const lines = measured?.lines ?? linesWritten(runs);
  return {
    ...block(width, height, draft),
    anchor: anchorIn(height, lines, size, values, options.metrics),
    overflow: Number.isFinite(room.height) ? Math.max(0, height - room.height) : 0,
  };
}

/**
 * `grow` by lines: the lines counted (given, measured, else estimated) at the line pitch, the
 * node with no height; as wide as the room, or 0 wide when the room has no width.
 */
function grownByLines(
  runs: NonEmpty<TextRun> | undefined,
  room: Area,
  size: number,
  values: TextLeafParameters,
  options: TextLeafOptions,
): TextLeafBlock {
  const width = Number.isFinite(room.width) ? room.width : 0;
  if (runs === undefined) return nothing(width, values.minHeight);
  const node = text({
    ...options.text,
    ...named(options),
    runs,
    ...(Number.isFinite(room.width) ? { box: { w: room.width } } : {}),
    align: values.align,
    lineHeight: values.lineHeight,
    letterSpacing: values.letterSpacing,
    valign: values.valign,
    overflow: values.overflow,
  });
  const lines =
    options.lines ??
    options.measure?.(node)?.lines ??
    estimatedLines(runs, room.width, size, values.estimatedAdvance);
  const pitch = size * values.lineHeight;
  const metrics = options.metrics ?? DEFAULT_METRICS;
  const capTop = capOffset(size, values.lineHeight, metrics);
  const height = Math.max(values.minHeight, lines * pitch);
  return {
    ...block(width, height, node),
    anchor: {
      capTop,
      baseline: capTop + (lines - 1) * pitch + size * metrics.capHeight,
      firstBaseline: capTop + size * metrics.capHeight,
    },
    overflow: Number.isFinite(room.height) ? Math.max(0, height - room.height) : 0,
  };
}

/* -------------------------------------------------------------------- helpers -- */

function named(options: TextLeafOptions): { readonly name?: string } {
  return options.name === undefined ? {} : { name: options.name };
}

function linesWritten(runs: readonly TextRun[]): number {
  return runs.filter((each) => each.kind === 'break').length + 1;
}

/** A box's first capitals and baselines, the lines set by its vertical alignment. */
function anchorIn(
  boxHeight: number,
  lines: number,
  size: number,
  values: Pick<TextLeafParameters, 'lineHeight' | 'valign'>,
  metrics: FontMetrics = DEFAULT_METRICS,
): Anchor {
  const pitch = size * values.lineHeight;
  const room = boxHeight - lines * pitch;
  const top = values.valign === 'middle' ? room / 2 : values.valign === 'bottom' ? room : 0;
  const capTop = top + capOffset(size, values.lineHeight, metrics);
  return {
    capTop,
    baseline: capTop + (lines - 1) * pitch + size * metrics.capHeight,
    firstBaseline: capTop + size * metrics.capHeight,
  };
}

/**
 * The lines the runs take when nothing measures them (TYTO-905). With no advance, or no width to
 * wrap in, the lines they break into themselves. Otherwise a line holds as many whole characters
 * as `width` has room for at `advance` em each, and every written line wraps on its own.
 */
function estimatedLines(
  runs: readonly TextRun[],
  width: number,
  size: number,
  advance: number,
): number {
  const written = charactersPerLine(runs);
  if (advance <= 0 || !Number.isFinite(width)) return written.length;
  const perLine = Math.max(1, Math.floor(width / (size * advance)));
  return written.reduce((sum, characters) => sum + Math.max(1, Math.ceil(characters / perLine)), 0);
}

function charactersPerLine(runs: readonly TextRun[]): number[] {
  const written = [0];
  for (const each of runs) {
    if (each.kind === 'break') written.push(0);
    else if (each.kind === 'text') written[written.length - 1]! += [...each.text].length;
  }
  return written;
}
