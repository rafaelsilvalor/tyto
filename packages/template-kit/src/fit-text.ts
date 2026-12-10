import { type Block } from './blocks.js';
import { type Area, type ParameterSchema, type ValuesOf, parameterValues } from './parameters.js';
import { textLeafIn } from './text-leaf.js';

import type { FontMetrics } from './cap-text.js';
import type { Measure, TextBlockOptions, TextStyle } from './text.js';
import type { RichText, TemplateContext } from '@tyto/core';

/**
 * The largest size at which a text fits its room, as one primitive (TYTO-889, ADR 0224).
 *
 * anuncio, house-style, questao-estrategica and voce-conhece each answered that question with a
 * loop of their own, and their loops stepped differently: voce-conhece from its fractional
 * ceiling down a pixel at a time, always trying its floor last; questao from the whole pixel
 * under its ceiling, missing a floor the step skips; anuncio not stepping at all. Those rules
 * are data here (`fitSizes`), so each template keeps its own; what fits is a policy.
 */

/** The numbers and choices a fitted text uses. */
export const FIT_TEXT_PARAMETERS = {
  floor: { kind: 'length', default: 24, min: 1, description: 'The smallest size, in px.' },
  ceiling: { kind: 'length', default: 48, min: 1, description: 'The largest size, in px.' },
  step: {
    kind: 'length',
    default: 1,
    min: 0,
    description:
      'From one size tried to the next, in px. 0 is continuous: `oneLine` solves for the size ' +
      'that makes the line exactly as wide as the area.',
  },
  start: {
    kind: 'choice',
    default: 'ceiling',
    choices: ['ceiling', 'whole'],
    description: 'The first size tried: the ceiling itself, or the whole pixel at or under it.',
  },
  floorLast: {
    kind: 'choice',
    default: 'always',
    choices: ['always', 'on-step'],
    description: 'Whether the floor is tried last even when the step misses it, or only if hit.',
  },
  lineHeight: {
    kind: 'ratio',
    default: 1.2,
    min: 0.5,
    description: 'From one line to the next, as a multiple of the size.',
  },
  lineCap: {
    kind: 'length',
    default: 0,
    min: 0,
    description: 'The most lines a fitting size may take; 0 is no cap.',
  },
  keepWrittenLines: {
    kind: 'choice',
    default: 'no',
    choices: ['first', 'no'],
    description:
      '`first`: look for a size that keeps the lines as written before one that wraps them.',
  },
  widthTolerance: {
    kind: 'length',
    default: 0.5,
    min: 0,
    description: 'Px a line may run past the area and still fit, for the rounding of a measure.',
  },
  measureFrom: {
    kind: 'choice',
    default: 'box',
    choices: ['box', 'capitals'],
    description:
      'How tall the text is against the area: its line boxes, or from its first capitals to its last baseline (ADR 0230).',
  },
  estimatedAdvance: {
    kind: 'ratio',
    default: 0.55,
    min: 0,
    description: "A character's advance, in em, when nothing can measure the text.",
  },
  align: {
    kind: 'choice',
    default: 'left',
    choices: ['left', 'center', 'right'],
    description: 'Where each line sits across the area.',
  },
} as const satisfies ParameterSchema;

export type FitTextParameters = ValuesOf<typeof FIT_TEXT_PARAMETERS>;

/**
 * What fits: one line (`oneLine`), the room's width and height (`fill`), or balanced lines that
 * end on none of the caller's `functionWords` where they can help it (`balance`).
 */
export type FitPolicy =
  | 'oneLine'
  | 'fill'
  | {
      readonly kind: 'balance';
      /** The words a line should not end on: the caller's data, never the kit's. */
      readonly functionWords: ReadonlySet<string>;
      readonly locale?: string;
    };

/** The size a fitted text was set at, its lines, and how far it runs past its room. */
export interface Fit {
  readonly size: number;
  readonly lines: number;
  /** 0 when it fits; at the floor, how far it still runs past the area. */
  readonly overflow: number;
}

/**
 * The sizes a fit tries, largest first: from the ceiling (or the whole pixel under it, `start`)
 * down by `step` while above the floor, then the floor itself (`floorLast: 'always'`) or the
 * floor only when the step lands on it (`'on-step'`). The ceiling is never under the floor.
 * A step of 0 tries the ceiling alone, then the floor.
 */
export function fitSizes(
  given: Partial<
    Pick<FitTextParameters, 'floor' | 'ceiling' | 'step' | 'start' | 'floorLast'>
  > = {},
): number[] {
  const values = parameterValues(FIT_TEXT_PARAMETERS, given);
  const floor = values.floor;
  const ceiling = Math.max(floor, values.ceiling);
  const start = values.start === 'whole' ? Math.floor(ceiling) : ceiling;
  if (values.step === 0) return start === floor ? [floor] : [start, floor];
  const sizes: number[] = [];
  if (values.floorLast === 'always') {
    for (let size = start; size > floor; size -= values.step) sizes.push(size);
    sizes.push(floor);
  } else {
    for (let size = start; size >= floor; size -= values.step) sizes.push(size);
  }
  return sizes;
}

/**
 * `words` at the largest of `fitSizes` that `policy` says fits `area`, as a block as wide as the
 * area and as tall as its lines; when none fits, at the floor, with the overflow reported. The
 * block carries the `fit` it chose, for a caller that places other things by it.
 *
 * A shortcut over the text leaf with `size: 'fit'` (TYTO-920, ADR 0234).
 */
export function fitText(
  words: RichText,
  area: Area,
  style: Omit<TextStyle, 'size'>,
  policy: FitPolicy,
  given: Partial<FitTextParameters> = {},
  options: {
    readonly measure?: Measure;
    readonly report?: TemplateContext['report'];
    readonly name?: string;
    readonly metrics?: FontMetrics;
    /** Any other option of the text node (`overflow`…), passed through. */
    readonly text?: Omit<TextBlockOptions, 'name' | 'align' | 'lineHeight'>;
  } = {},
): Block & { readonly fit: Fit } {
  const values = parameterValues(FIT_TEXT_PARAMETERS, given);
  const { letterSpacing, valign, overflow, ...text } = options.text ?? {};
  const laid = textLeafIn(area, {
    value: words,
    style,
    given: {
      size: 'fit',
      fitPolicy: typeof policy === 'string' ? policy : 'balance',
      ...values,
      ...(letterSpacing === undefined ? {} : { letterSpacing }),
      ...(valign === undefined ? {} : { valign }),
      ...(overflow === undefined ? {} : { overflow }),
    },
    ...(typeof policy === 'string'
      ? {}
      : {
          balance: {
            functionWords: policy.functionWords,
            ...(policy.locale === undefined ? {} : { locale: policy.locale }),
          },
        }),
    ...(options.name === undefined ? {} : { name: options.name }),
    ...(options.metrics === undefined ? {} : { metrics: options.metrics }),
    ...(options.measure === undefined ? {} : { measure: options.measure }),
    ...(options.report === undefined ? {} : { report: options.report }),
    text,
  });
  return {
    width: laid.width,
    height: laid.height,
    draft: laid.draft,
    fit: laid.fit ?? { size: values.floor, lines: 0, overflow: laid.overflow },
  };
}
