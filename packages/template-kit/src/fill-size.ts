import { type ParameterSchema, type ValuesOf, parameterValues } from './parameters.js';

import type { Measure } from './text.js';
import type { TextRun } from '@tyto/core';

/**
 * The size at which a text fills the lines of its box best (TYTO-908, ADR 0224).
 *
 * `fitText` and `fittedColumn` take the largest size that fits. informativo wanted something
 * else for its question and its answer (Rafael, 2026-11-12: the right side as full as possible,
 * even with a smaller letter and fewer lines, but with a limit), and kept a search of its own:
 * every size in a range laid out and scored by the room its lines leave on the right, plus a
 * little for drifting from the size the text is normally set at, the lowest score kept. That
 * search, and its score (`unfilledShare`), are this piece.
 *
 * The caller lays its text out at a trial size (`layoutAt`, the shape `settle` takes) and says
 * whether the whole still fits; a size that does not fit is skipped, never scored. Nothing here
 * shrinks to fit: that stays `fittedColumn`'s, which can start from the size this returns.
 */

/** The text a fill search reads, as `measure` takes it. */
type MeasurableText = Parameters<Measure>[0];

/** The numbers a fill search uses. */
export const FILL_SIZE_PARAMETERS = {
  floor: {
    kind: 'length',
    default: 24,
    min: 1,
    description: 'The smallest size tried, in px; the preferred size is tried even when under it.',
  },
  ceiling: {
    kind: 'length',
    default: 48,
    min: 1,
    description: 'The largest size tried, in px; the preferred size is tried even when over it.',
  },
  preferred: {
    kind: 'length',
    default: 32,
    min: 1,
    description:
      'The size the text is normally set at: tried first, kept on a tie and when nothing can ' +
      'measure, and the size drift is counted from.',
  },
  step: {
    kind: 'length',
    default: 0.5,
    min: 0.01,
    description: 'From one size tried to the next, in px, upwards from the smallest.',
  },
  driftWeight: {
    kind: 'ratio',
    default: 0.1,
    min: 0,
    description:
      "What drifting from the preferred size costs: this times the drift's square, the drift a " +
      'share of the preferred size. Small, so it only settles near-ties of fill.',
  },
} as const satisfies ParameterSchema;

export type FillSizeParameters = ValuesOf<typeof FILL_SIZE_PARAMETERS>;

/** The text laid out at a trial size, and whether the whole it sits in still fits. */
export interface FillTry {
  /** The text scored; absent stops the search at the preferred size, as unmeasurable does. */
  readonly text: MeasurableText | undefined;
  readonly fits: boolean;
}

/** Scores below each other by less than this are a tie, which the size tried earlier keeps. */
const TIE = 1e-9;

/**
 * The size, between the floor and the ceiling (widened to take in the preferred size), whose
 * text scores lowest by `unfilledShare` plus `driftWeight × drift²` among those that fit. Sizes
 * are tried nearest the preferred one first, so a tie keeps the size closer to it. When nothing
 * can measure the text, or it is absent, the search stops there: every size scored so far
 * stands, and none scored is the preferred size.
 */
export function filledSize(
  layoutAt: (size: number) => FillTry,
  given: Partial<FillSizeParameters> = {},
  options: { readonly measure: Measure },
): number {
  const values = parameterValues(FILL_SIZE_PARAMETERS, given);
  const preferred = values.preferred;
  const smallest = Math.min(preferred, values.floor);
  const largest = Math.max(preferred, values.ceiling);
  const candidates: number[] = [];
  for (let size = smallest; size <= largest + TIE; size += values.step) candidates.push(size);
  // Nearest the preferred size first, so a tie keeps it; the sort is stable, so the smaller of
  // two sizes as far from it comes first.
  candidates.sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred));

  let best = preferred;
  let bestScore = Infinity;
  for (const size of candidates) {
    const tried = layoutAt(size);
    const unfilled =
      tried.text === undefined ? undefined : unfilledShare(tried.text, options.measure);
    if (unfilled === undefined) break;
    if (!tried.fits) continue;
    const drift = (size - preferred) / preferred;
    const score = unfilled + values.driftWeight * drift * drift;
    if (score < bestScore - TIE) {
      bestScore = score;
      best = size;
    }
  }
  return best;
}

/**
 * How much of its box a text leaves empty on the right: the mean, over every line but its last,
 * of the line's empty share of the box, squared, so one very short line costs more than two
 * slightly short ones. A text of one line counts that line at a quarter: it is its own last
 * line, and a short text should still prefer to fill. `undefined` when the text has no box width
 * or nothing can measure it.
 *
 * A break the brief wrote ends a paragraph and the layout's own breaks only end lines, but the
 * measured runs do not tell them apart, so every line but the text's last is scored.
 */
export function unfilledShare(text: MeasurableText, measure: Measure): number | undefined {
  const box = text.box?.w;
  const measured = measure(text);
  if (box === undefined || measured === undefined) return undefined;
  const lines: TextRun[][] = [[]];
  for (const each of measured.runs) {
    if (each.kind === 'break') lines.push([]);
    else lines.at(-1)!.push(each);
  }
  const filled = lines.filter((line) => line.length > 0);
  const widthOf = (line: readonly TextRun[]): number => {
    const [head, ...tail] = line;
    return measure({ ...text, box: {}, runs: [head!, ...tail] })?.width ?? box;
  };
  const shares = filled.map((line) => Math.max(0, box - widthOf(line)) / box);
  if (shares.length === 1) return (shares[0]! * shares[0]!) / 4;
  const body = shares.slice(0, -1);
  return body.reduce((sum, share) => sum + share * share, 0) / body.length;
}
