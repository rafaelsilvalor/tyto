import { group, lineBreak, run, runsOf, text } from '@tyto/core/template';

import { balance, breakPieces } from './balance.js';
import { type Anchor, type Block, block } from './blocks.js';
import { DEFAULT_METRICS, type FontMetrics, capOffset } from './cap-text.js';
import { type Fit, fitSizes } from './fit-text.js';
import { KEEP_TOGETHER_RULES, type KeepTogetherRule, keepTogether } from './keep-together.js';
import { type LabelValueParameters, type LabelValueStyles, labelValueRuns } from './label-value.js';
import { reportOverflow } from './page.js';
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

import type { RichText, TemplateContext, TextRun } from '@tyto/core';
import type { NonEmpty, TextDraft } from '@tyto/core/template';

/**
 * One text leaf (TYTO-920, ADR 0234): the brief's words in a box that is the room (`fixed`),
 * grows to its lines (`grow`), takes the largest type that fits (`fit`) or is as wide as its
 * widest line (`hug`). Seven kit pieces answered those questions on their own — `textIn`,
 * `grownTextIn`, `capText`, `fitText`, `huggedText`, and `signatureLine` and `slideCounter` over
 * `capText` — and they are shortcuts over this leaf now, drawing byte for byte what they drew
 * (`text-frozen.test.ts`).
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
    choices: ['fixed', 'grow', 'fit', 'hug'],
    description:
      'How the box answers its room: the room itself, as tall as its lines, the largest type ' +
      'that fits the room, or as wide as its widest line. One choice: grow and fit are ' +
      'opposite answers to text that does not fit.',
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
  fitPolicy: {
    kind: 'choice',
    default: 'fill',
    choices: ['fill', 'oneLine', 'balance'],
    description:
      "With `fit`: what fits — the room's width and height, one line, or balanced lines that " +
      'end on no function word where they can help it.',
  },
  floor: { kind: 'length', default: 24, min: 1, description: 'With `fit`: the smallest size.' },
  ceiling: { kind: 'length', default: 48, min: 1, description: 'With `fit`: the largest size.' },
  step: {
    kind: 'length',
    default: 1,
    min: 0,
    description: 'With `fit`: from one size tried to the next, in px; 0 is continuous.',
  },
  start: {
    kind: 'choice',
    default: 'ceiling',
    choices: ['ceiling', 'whole'],
    description: 'With `fit`: the first size tried, the ceiling or the whole pixel under it.',
  },
  floorLast: {
    kind: 'choice',
    default: 'always',
    choices: ['always', 'on-step'],
    description: 'With `fit`: whether the floor is tried last even when the step misses it.',
  },
  lineCap: {
    kind: 'length',
    default: 0,
    min: 0,
    description: 'With `fit`: the most lines a fitting size may take; 0 is no cap.',
  },
  keepWrittenLines: {
    kind: 'choice',
    default: 'no',
    choices: ['first', 'no'],
    description: 'With `fit`: `first` looks for a size that keeps the lines as written first.',
  },
  widthTolerance: {
    kind: 'length',
    default: 0.5,
    min: 0,
    description: 'With `fit`: px a line may run past the room and still fit.',
  },
  estimatedAdvance: {
    kind: 'ratio',
    default: 0.55,
    min: 0,
    description:
      "A character's advance, in em, when nothing can measure the text; with `grow` by lines, " +
      '0 counts only the lines the runs write.',
  },
  slack: {
    kind: 'length',
    default: 1,
    min: 0,
    description: "With `hug`: px the text's box is wider than its widest line.",
  },
  capitals: {
    kind: 'choice',
    default: 'no',
    choices: ['no', 'yes'],
    description: 'Preparation, second: the words in capitals, as Portuguese sets them.',
  },
  keepTogether: {
    kind: 'choice',
    default: 'no',
    choices: ['no', 'yes'],
    description:
      'Preparation, first: no-break spaces where the rules say two words stay on one line.',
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
  /** The words a balanced line should not end on (`fitPolicy: 'balance'`): the caller's data. */
  readonly balance?: { readonly functionWords: ReadonlySet<string>; readonly locale?: string };
  /** With `grow` by lines: how many lines the text takes, when the caller knows. */
  readonly lines?: number;
  readonly name?: string;
  readonly measure?: Measure;
  readonly metrics?: FontMetrics;
  readonly report?: TemplateContext['report'];
  /** Any other option of the text node (id, effects, transform…), passed through. */
  readonly text?: TextNodeOptions;
}

/** A laid-out text leaf: a block, how far it runs past its room, and the fit it chose. */
export type TextLeafBlock = Block & { readonly overflow: number; readonly fit?: Fit };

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
 * capitals, then runs (highlights, or label/value), then balance (`fit` only), then rebreak
 * (`fixed` and `grow` only, once measured). Its anchor is at its first capitals and last
 * baseline; `overflow` is how far it runs past a bounded room.
 */
export function textLeafIn(room: Area, options: TextLeafOptions): TextLeafBlock {
  const values = parameterValues(TEXT_LEAF_PARAMETERS, options.given ?? {});
  const size = values.typeSize > 0 ? values.typeSize : (options.style?.size ?? DEFAULT_TYPE_SIZE);
  const value = preparedValue(options, values);
  if (values.size === 'fit')
    return measuredFrom(fitted(value, room, options, values), room, values);

  const runs = preparedRuns(value, options, size);
  const mode =
    values.size === 'fixed'
      ? fixed
      : values.size === 'hug'
        ? hugged
        : values.growBy === 'height'
          ? grownByHeight
          : grownByLines;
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
  if (values.rebreak === 'no' || values.size === 'hug' || runs === undefined) return first;
  if (first.draft.kind !== 'text' || options.measure === undefined) return first;
  const draft = first.draft as TextDraft;
  const measured = options.measure({ ...draft, box: { w: draft.box.w } });
  const moved = measured === undefined ? undefined : rebreak(runs, measured.runs);
  const again = moved === undefined ? undefined : atLeastOne(moved);
  return again === undefined ? first : laid(again);
}

/** With `measureFrom: 'capitals'`, the overflow of the capitals' extent against the room. */
function measuredFrom(laid: TextLeafBlock, room: Area, values: TextLeafParameters): TextLeafBlock {
  if (values.measureFrom === 'box' || values.size === 'fit' || laid.anchor === undefined)
    return laid;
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

/**
 * `hug`: as wide as its widest line — one line each when they fit the room's width, else wrapped
 * there and measured again, the wrap's breaks kept — and grown by its lines; the node's box is
 * `slack` wider than the block. With nothing to measure, `estimatedAdvance` em per character.
 */
function hugged(
  runs: NonEmpty<TextRun> | undefined,
  room: Area,
  size: number,
  values: TextLeafParameters,
  options: TextLeafOptions,
): TextLeafBlock {
  if (runs === undefined) return nothing(0, 0);
  const probe = (box: { readonly w?: number }) =>
    text({
      ...named(options),
      runs,
      box,
      lineHeight: values.lineHeight,
      valign: values.valign,
      overflow: values.overflow,
      ...options.text,
    });
  const maxWidth = room.width;
  const fit = hugWidth((w) => options.measure?.(probe(w === undefined ? {} : { w })), maxWidth);
  const width =
    fit?.width ??
    Math.min(maxWidth, Math.ceil(estimatedWidth(runs, size, values.estimatedAdvance)));
  const drawn = grownByLines(
    fit?.wrappedRuns ?? runs,
    { width: width + values.slack, height: room.height },
    size,
    { ...values, estimatedAdvance: 0 },
    { ...options, lines: fit?.lines ?? linesWritten(runs) },
  );
  return { ...drawn, width };
}

/** The widest line's width and the line count, or `undefined` when nothing can measure. */
function hugWidth(
  measure: (w?: number) => ReturnType<Measure>,
  widest: number,
):
  | { readonly width: number; readonly lines: number; readonly wrappedRuns?: NonEmpty<TextRun> }
  | undefined {
  const natural = measure();
  if (natural === undefined) return undefined;
  if (natural.width <= widest) return { width: Math.ceil(natural.width), lines: natural.lines };
  const laid = measure(widest);
  if (laid === undefined) return { width: widest, lines: natural.lines };
  const wrappedRuns = atLeastOne(laid.runs);
  return {
    width: Math.min(widest, Math.ceil(laid.width)),
    lines: laid.lines,
    ...(wrappedRuns === undefined ? {} : { wrappedRuns }),
  };
}

/** `fit`: the largest of the sizes tried that `fitPolicy` says fits the room. */
function fitted(
  words: RichText,
  room: Area,
  options: TextLeafOptions,
  values: TextLeafParameters,
): TextLeafBlock {
  const measure: Measure = options.measure ?? (() => undefined);
  const style = options.style ?? {
    font: { family: 'sans-serif', source: 'system' },
    weight: 400,
    color: '#000000',
  };
  const at = (size: number): TextStyle => ({ ...style, size });
  // Every option but the size: what the drawn text and its probes are set with.
  // The probes are not measured by the leaf they lay out; `layout` measures them once.
  const { runs: _runs, labelValue: _labelValue, measure: _measure, ...rest } = options;
  const leafAt = (size: number, given: Partial<TextLeafParameters>) => (area: Area) =>
    textLeafIn(area, {
      ...rest,
      ...(given.size === 'fixed' || options.measure === undefined
        ? {}
        : { measure: options.measure }),
      value: words,
      style: at(size),
      given: {
        ...values,
        ...given,
        capitals: 'no',
        keepTogether: 'no',
        rebreak: 'no',
        typeSize: 0,
      },
    });

  if (values.fitPolicy === 'balance') return balanced(words, room, at, values, options);

  const written = linesOf(words).map((line) => plain(line));
  const layout = (size: number): { readonly lines: number; readonly width: number } => {
    const probe = leafAt(size, { size: 'fixed' })({ width: room.width, height: 0 }).draft;
    const measured =
      probe.kind === 'text'
        ? measure({ ...(probe as TextDraft), box: { w: room.width } })
        : undefined;
    if (measured !== undefined) return measured;
    const widest = Math.max(0, ...written.map((line) => [...line].length));
    return { lines: written.length, width: widest * values.estimatedAdvance * size };
  };
  const metrics = options.metrics ?? DEFAULT_METRICS;
  const height = (size: number, lines: number): number =>
    values.measureFrom === 'capitals'
      ? (lines - 1) * size * values.lineHeight + size * metrics.capHeight
      : lines * size * values.lineHeight;

  let size: number;
  let overflow = 0;
  if (values.fitPolicy === 'oneLine') {
    size = oneLineSize(words, room, at, values, measure, layout);
  } else {
    const sizes = fitSizes(values);
    const fits = (each: number, keepLines: boolean): boolean => {
      const laid = layout(each);
      return (
        laid.width <= room.width + values.widthTolerance &&
        height(each, laid.lines) <= room.height &&
        (!keepLines || laid.lines <= Math.max(1, written.length)) &&
        (values.lineCap === 0 || laid.lines <= values.lineCap)
      );
    };
    const chosen =
      (values.keepWrittenLines === 'first' ? sizes.find((each) => fits(each, true)) : undefined) ??
      sizes.find((each) => fits(each, false));
    size = chosen ?? values.floor;
    if (chosen === undefined) {
      const bottom = height(size, layout(size).lines);
      overflow = Math.max(0, bottom - room.height);
      if (options.report !== undefined) reportOverflow(options.report, bottom, room.height);
    }
  }
  const drawn = leafAt(size, { size: 'grow', growBy: 'height', minHeight: 0 })({
    width: room.width,
    height: Infinity,
  });
  return { ...drawn, overflow, fit: { size, lines: layout(size).lines, overflow } };
}

/** `oneLine`: continuous with a step of 0, otherwise the largest size laid on one line. */
function oneLineSize(
  words: RichText,
  room: Area,
  at: (size: number) => TextStyle,
  values: TextLeafParameters,
  measure: Measure,
  layout: (size: number) => { readonly lines: number },
): number {
  const ceiling = Math.max(values.floor, values.ceiling);
  if (values.step === 0) {
    const natural = naturalWidthOf(words, at(ceiling), measure);
    if (natural === undefined || natural <= room.width) return ceiling;
    return Math.max(values.floor, (ceiling * room.width) / natural);
  }
  const sizes = fitSizes(values);
  return sizes.find((size) => layout(size).lines === 1) ?? sizes[sizes.length - 1] ?? values.floor;
}

/** How wide the words come out on one line, rounded up; 0 empty, nothing when unmeasurable. */
function naturalWidthOf(value: RichText, style: TextStyle, measure: Measure): number | undefined {
  const runs = preparedRuns(value, { style }, style.size);
  if (runs === undefined) return 0;
  const measured = measure(text({ runs, box: {} }));
  return measured === undefined ? undefined : Math.ceil(measured.width);
}

/**
 * `balance`: the kit's balanced breaks over the words' plain text, each written line kept. It
 * reads plain text, so the highlights are not drawn (ADR 0234), as `fitText` drew it.
 */
function balanced(
  words: RichText,
  room: Area,
  at: (size: number) => TextStyle,
  values: TextLeafParameters,
  options: TextLeafOptions,
): TextLeafBlock {
  const measure: Measure = options.measure ?? (() => undefined);
  const pieces: string[] = [];
  const forced = new Set<number>();
  for (const line of linesOf(words)) {
    const split = breakPieces(plain(line));
    if (pieces.length > 0 && split.length > 0) forced.add(pieces.length);
    pieces.push(...split);
  }
  const reference = Math.max(values.floor, values.ceiling);
  const style = at(reference);
  const runStyle = { font: style.font, size: reference, weight: style.weight, color: style.color };
  const setting = balance({
    pieces,
    forced,
    widthOf: (from, to) =>
      measure(text({ runs: [run(pieces.slice(from, to).join(' '), runStyle)], box: {} }))?.width,
    reference,
    box: { w: room.width, h: room.height },
    lineHeight: values.lineHeight,
    sizes: { floor: values.floor, ceiling: reference, step: values.step === 0 ? 1 : values.step },
    functionWords: options.balance?.functionWords ?? new Set<string>(),
    ...(options.balance?.locale === undefined ? {} : { locale: options.balance.locale }),
  });
  const size = setting?.size ?? values.floor;
  const starts = setting?.starts ?? [0];
  const drawnStyle = { ...runStyle, size };
  const runs: TextRun[] = [];
  for (const [index, start] of starts.entries()) {
    if (index > 0) runs.push(lineBreak());
    runs.push(run(pieces.slice(start, starts[index + 1] ?? pieces.length).join(' '), drawnStyle));
  }
  const [first = run('', drawnStyle), ...others] = runs;
  const overflow =
    setting === undefined || !Number.isFinite(setting.overflow) ? 0 : setting.overflow;
  if (options.report !== undefined && overflow > 0)
    options.report({ code: 'W_TEMPLATE_OVERFLOW', overflow });
  const height = starts.length * values.lineHeight * size;
  const draft = text({
    ...options.text,
    ...named(options),
    runs: [first, ...others],
    box: { w: room.width },
    ...nodeValues(values),
  });
  return {
    ...block(room.width, height, draft),
    anchor: anchorIn(height, starts.length, size, values, options.metrics),
    overflow,
    fit: { size, lines: starts.length, overflow },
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

/** The longest written line's characters times an estimated advance. */
function estimatedWidth(runs: readonly TextRun[], size: number, advance: number): number {
  return Math.max(...charactersPerLine(runs)) * advance * size;
}

function charactersPerLine(runs: readonly TextRun[]): number[] {
  const written = [0];
  for (const each of runs) {
    if (each.kind === 'break') written.push(0);
    else if (each.kind === 'text') written[written.length - 1]! += [...each.text].length;
  }
  return written;
}
