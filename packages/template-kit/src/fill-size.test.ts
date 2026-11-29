import { lineBreak, run, text } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import { FILL_SIZE_PARAMETERS, filledSize, unfilledShare } from './fill-size.js';
import { parameterValues } from './parameters.js';

import type { TemplateContext, TextMeasurement, TextRun } from '@tyto/core';
import type { TextDraft } from '@tyto/core/template';

/*
 * The oracle: informativo's two fill loops in `ruling` and its `unfilledOf` on its origin/main
 * (8cac5b6, src/template.ts :766–820 and :1203), code copied verbatim. `context` is stood in for
 * by what the loops read — `measure` — `number` by informativo's defaults for the names they
 * read, and `layRuling` by a stand-in sheet: the question and the answer as wrapping texts in
 * their boxes, the sheet as tall as their lines plus a fixed rest.
 */

type Ink = (name: string) => string;
type Tunings = ReadonlyMap<string, unknown>;

interface Context {
  readonly measure: (node: TextDraft) => TextMeasurement | undefined;
}

interface Ruling {
  readonly question: string | undefined;
  readonly answer: string;
}

interface Sheet {
  readonly height: number;
  readonly texts?: ReadonlyMap<string, TextDraft>;
}

const SIZE_DRIFT_WEIGHT = 0.1;

/** informativo's defaults (8cac5b6, src/template.ts :149–159) for the names the loops read. */
const NUMBERS: Readonly<Record<string, number>> = {
  'question-size': 40,
  'question-min': 36,
  'question-ceiling': 48,
  'answer-min': 29,
  'answer-ceiling': 36,
  'answer-size': 32,
};

function oracle(context: Context, parts: Ruling, limit: number) {
  const ink: Ink = () => '#000000';
  const number = (name: string): number => NUMBERS[name]!;
  const layRuling = (
    _context: Context,
    _ink: Ink,
    ruling: Ruling,
    sizes: { readonly question: number; readonly answer: number },
    _tunings: Tunings,
  ): Sheet => sheetOf(context, ruling, sizes);

  const questionSize = number('question-size');
  const answerSize = number('answer-size');

  const smallest = Math.min(questionSize, number('question-min'));
  const largest = Math.max(questionSize, number('question-ceiling'));
  const candidates: number[] = [];
  for (let size = smallest; size <= largest + 1e-9; size += 0.5) candidates.push(size);
  // Nearest the normal size first, so a tie keeps it.
  candidates.sort((a, b) => Math.abs(a - questionSize) - Math.abs(b - questionSize));
  let grown = questionSize;
  let bestScore = Infinity;
  for (const size of candidates) {
    const sheet = layRuling(context, ink, parts, { question: size, answer: answerSize }, new Map());
    const node = sheet.texts?.get('pergunta');
    const unfilled = node === undefined ? undefined : unfilledOf(context, node);
    if (unfilled === undefined) break;
    if (sheet.height > limit) continue;
    const drift = (size - questionSize) / questionSize;
    const score = unfilled + SIZE_DRIFT_WEIGHT * drift * drift;
    if (score < bestScore - 1e-9) {
      bestScore = score;
      grown = size;
    }
  }

  // The answer the same way, with the question's size now fixed (Rafael, 2026-11-12: "the
  // answer may have the same problem"): from `answer-min` to `answer-ceiling`.
  const answerSmallest = Math.min(answerSize, number('answer-min'));
  const answerLargest = Math.max(answerSize, number('answer-ceiling'));
  const answerCandidates: number[] = [];
  for (let size = answerSmallest; size <= answerLargest + 1e-9; size += 0.5) {
    answerCandidates.push(size);
  }
  answerCandidates.sort((a, b) => Math.abs(a - answerSize) - Math.abs(b - answerSize));
  let answerGrown = answerSize;
  let answerBest = Infinity;
  for (const size of answerCandidates) {
    const sheet = layRuling(context, ink, parts, { question: grown, answer: size }, new Map());
    const node = sheet.texts?.get('resposta');
    const unfilled = node === undefined ? undefined : unfilledOf(context, node);
    if (unfilled === undefined) break;
    if (sheet.height > limit) continue;
    const drift = (size - answerSize) / answerSize;
    const score = unfilled + SIZE_DRIFT_WEIGHT * drift * drift;
    if (score < answerBest - 1e-9) {
      answerBest = score;
      answerGrown = size;
    }
  }
  return { question: grown, answer: answerGrown };
}

function unfilledOf(context: Context, node: TextDraft): number | undefined {
  const box = node.box?.w;
  const measured = context.measure(node);
  if (box === undefined || measured === undefined) return undefined;
  const paragraphs: TextRun[][][] = [[[]]];
  // eslint-disable-next-line @typescript-eslint/no-shadow -- informativo's code, kept verbatim
  for (const run of measured.runs) {
    const lines = paragraphs.at(-1)!;
    if (run.kind === 'break') lines.push([]);
    else lines.at(-1)!.push(run);
  }
  // A break the brief wrote ends a paragraph; the layout's own breaks only end lines. The
  // measured runs do not tell them apart, so every line but the text's last is scored.
  const lines = paragraphs[0]!.filter((line) => line.length > 0);
  const widthOf = (line: readonly TextRun[]): number => {
    const [head, ...tail] = line;
    return context.measure({ ...node, box: {}, runs: [head!, ...tail] } as TextDraft)?.width ?? box;
  };
  const shares = lines.map((line) => Math.max(0, box - widthOf(line)) / box);
  if (shares.length === 1) return (shares[0]! * shares[0]!) / 4;
  const body = shares.slice(0, -1);
  return body.reduce((sum, share) => sum + share * share, 0) / body.length;
}

/* -------------------------------------------------------------------------- the kit -- */

/** The same two searches as two `filledSize` calls over the same sheet. */
function kit(context: Context, parts: Ruling, limit: number) {
  const measure = context.measure as TemplateContext['measure'];
  const tryAt = (sizes: { question: number; answer: number }, name: string) => {
    const sheet = sheetOf(context, parts, sizes);
    return { text: sheet.texts?.get(name), fits: sheet.height <= limit };
  };
  const question = filledSize(
    (size) => tryAt({ question: size, answer: 32 }, 'pergunta'),
    { floor: 36, ceiling: 48, preferred: 40 },
    { measure },
  );
  const answer = filledSize(
    (size) => tryAt({ question, answer: size }, 'resposta'),
    { floor: 29, ceiling: 36, preferred: 32 },
    { measure },
  );
  return { question, answer };
}

/* --------------------------------------------------------------------- the stand-ins -- */

const FACE = { family: 'CircularXX', source: 'system' } as const;
const QUESTION_WIDTH = 700;
const ANSWER_WIDTH = 760;
/** The sheet's height beside its two texts: the title, the band, the source and the gaps. */
const REST = 260;

/** The stand-in sheet: the question (when written) and the answer, wrapped in their boxes. */
function sheetOf(
  context: Context,
  parts: Ruling,
  sizes: { readonly question: number; readonly answer: number },
): Sheet {
  const texts = new Map<string, TextDraft>();
  let height = REST;
  const add = (name: string, words: string, size: number, width: number, lineHeight: number) => {
    const node = textAt(name, words, size, width, lineHeight);
    texts.set(name, node);
    height += (context.measure(node)?.lines ?? 1) * lineHeight * size;
  };
  if (parts.question !== undefined)
    add('pergunta', parts.question, sizes.question, QUESTION_WIDTH, 1.25);
  add('resposta', parts.answer, sizes.answer, ANSWER_WIDTH, 1.3);
  return { height, texts };
}

function textAt(name: string, words: string, size: number, width: number, lineHeight: number) {
  const style = { font: FACE, size, weight: 400, color: '#000000' };
  return text({ name, runs: [run(words, style)], box: { w: width }, lineHeight, letterSpacing: 0 });
}

/**
 * A stand-in measure that wraps for real: a character is 0.55 em plus the letter spacing, words
 * go on a line while they fit the box, and the laid runs carry the breaks it decided.
 */
function measure(node: TextDraft): TextMeasurement {
  const texts = node.runs.filter((each) => each.kind === 'text');
  const style = texts[0]!;
  const advance = 0.55 * style.size + node.letterSpacing;
  const paragraphs: string[] = [''];
  for (const each of node.runs) {
    if (each.kind === 'break') paragraphs.push('');
    else if (each.kind === 'text') paragraphs[paragraphs.length - 1] += each.text;
  }
  const lines: string[] = [];
  for (const paragraph of paragraphs) {
    let line = '';
    for (const word of paragraph.split(' ').filter((each) => each !== '')) {
      const tried = line === '' ? word : `${line} ${word}`;
      if (line !== '' && [...tried].length * advance > (node.box?.w ?? Infinity)) {
        lines.push(line);
        line = word;
      } else line = tried;
    }
    lines.push(line);
  }
  const runs: TextRun[] = lines.flatMap((line, index) => [
    ...(index > 0 ? [lineBreak()] : []),
    run(line, { font: style.font, size: style.size, weight: style.weight, color: style.color }),
  ]);
  return {
    runs,
    lines: lines.length,
    width: Math.max(...lines.map((line) => [...line].length * advance)),
    height: lines.length * node.lineHeight * style.size,
  } as unknown as TextMeasurement;
}

const measured: Context = { measure };

/* -------------------------------------------------------------------------- the texts -- */

const QUESTIONS = [
  'Is the clause valid?',
  'May a tenant withhold rent while the landlord delays repairs that the lease puts on him?',
  'Does the statute of limitations run from the date of the damage or from the date the victim learns who caused it?',
  'Can a municipal ordinance restrict the hours of a pharmacy that a state law allows to open at night?',
  'Is a contract signed by a minor void, voidable, or valid once the minor comes of age and keeps performing it without objection?',
];

const ANSWERS = [
  'Yes.',
  'No, the court held that the duty to repair does not suspend the duty to pay.',
  'From the date the victim learns of the damage and of who caused it, under the theory of actual knowledge.',
  'Yes. The local interest prevails over the general rule, as long as the restriction is reasonable and does not empty the state law of meaning.',
];

/** A room the longer pairs fill at their preferred sizes, so some larger sizes do not fit. */
const TIGHT = 600;

/** Every pair of a question and an answer, each under a loose room and a tight one. */
const CASES = QUESTIONS.flatMap((question) =>
  ANSWERS.flatMap((answer) => [
    { question, answer, limit: 1600 },
    { question, answer, limit: TIGHT },
  ]),
);

/* -------------------------------------------------------------------------- the tests -- */

describe('filledSize', () => {
  it("picks the sizes informativo's loops pick, on texts that pick different sizes", () => {
    const picked = CASES.map((each) => {
      const parts = { question: each.question, answer: each.answer };
      const expected = oracle(measured, parts, each.limit);
      expect(kit(measured, parts, each.limit), `${each.question} / ${each.answer}`).toEqual(
        expected,
      );
      return expected;
    });
    const questions = new Set(picked.map((each) => each.question));
    const answers = new Set(picked.map((each) => each.answer));
    // The texts must tell the sizes apart, or the agreement proves nothing about the score:
    // over 40 cases, five question sizes and four answer sizes.
    const sorted = (sizes: Set<number>) => [...sizes].sort((x, y) => x - y);
    expect(sorted(questions)).toEqual([37, 39.5, 40, 41, 48]);
    expect(sorted(answers)).toEqual([32, 32.5, 34.5, 36]);
  });

  it('skips a size whose layout does not fit, as the loops do under a tight room', () => {
    const loose = CASES.filter((each) => each.limit === 1600);
    const moved = loose.filter((each) => {
      const parts = { question: each.question, answer: each.answer };
      const free = oracle(measured, parts, 1600);
      const tight = oracle(measured, parts, TIGHT);
      return free.question !== tight.question || free.answer !== tight.answer;
    });
    // 3 of the 20 pairs pick another size once the room is tight.
    expect(moved.length).toBe(3);
  });

  it('keeps the preferred size when nothing can measure, or the text is absent', () => {
    const blind: Context = { measure: () => undefined };
    const parts = { question: QUESTIONS[1], answer: ANSWERS[1]! };
    expect(kit(blind, parts, 1600)).toEqual({ question: 40, answer: 32 });
    expect(oracle(blind, parts, 1600)).toEqual({ question: 40, answer: 32 });
    const noQuestion = { question: undefined, answer: ANSWERS[2]! };
    expect(kit(measured, noQuestion, 1600)).toEqual(oracle(measured, noQuestion, 1600));
    expect(kit(measured, noQuestion, 1600).question).toBe(40);
  });

  it('keeps the size tried first on a tie: the smaller of two as far from the preferred', () => {
    // Every line fills its box, so every size scores its drift alone, and 39.5 and 40.5 tie
    // once the preferred 40 does not fit.
    const full = (node: TextDraft) => ({ ...measure(node), width: node.box?.w ?? 0 });
    const filling = full as unknown as TemplateContext['measure'];
    const node = textAt('texto', 'words', 40, 500, 1.2);
    const size = filledSize(
      (size) => ({ text: node, fits: size !== 40 }),
      { floor: 36, ceiling: 44, preferred: 40 },
      { measure: filling },
    );
    expect(size).toBe(39.5);
  });

  it('declares its numbers with the loops as defaults for the step and the drift', () => {
    const values = parameterValues(FILL_SIZE_PARAMETERS, {});
    expect(values.step).toBe(0.5);
    expect(values.driftWeight).toBe(SIZE_DRIFT_WEIGHT);
  });
});

describe('unfilledShare', () => {
  const at = (words: string, width: number) => textAt('texto', words, 20, width, 1.2);

  it('counts a text of one line at a quarter of its empty share, squared', () => {
    // 10 characters at 11 px each: 110 of 220 px, half the box empty.
    expect(unfilledShare(at('abcdefghij', 220), measure)).toBeCloseTo(0.25 / 4);
  });

  it('scores every line but the last, by the mean of their squared empty shares', () => {
    // "aaaa bbbb" (99 px) wraps before "cc" in 110 px; the last line is not scored.
    const share = (110 - 99) / 110;
    expect(unfilledShare(at('aaaa bbbb cc', 110), measure)).toBeCloseTo(share * share);
  });

  it('is undefined without a box width or a measure', () => {
    const node = at('words', 100);
    expect(unfilledShare({ ...node, box: {} }, measure)).toBeUndefined();
    expect(unfilledShare(node, () => undefined)).toBeUndefined();
  });
});
