import { describe, expect, it } from 'vitest';

import { capText, plainRuns } from './cap-text.js';
import { fitText } from './fit-text.js';
import { richTextOfPlain } from './highlight.js';
import { huggedText } from './hug-card.js';
import { signatureLine } from './signature.js';
import { slideCounter } from './slide-counter.js';
import {
  type TextBlockOptions,
  type TextStyle,
  grownTextBlock,
  grownTextIn,
  textBlock,
  textIn,
} from './text.js';

import type { Area } from './parameters.js';
import type { RichText, TextMeasurement, TextRun } from '@tyto/core';
import type { NonEmpty, TextDraft } from '@tyto/core/template';

/**
 * What this file holds (TYTO-920): the drafts the seven text pieces draw — `textIn` and
 * `textBlock`, `grownTextIn` and `grownTextBlock`, `fitText`, `huggedText`, `capText`,
 * `signatureLine`, `slideCounter` — over a grid of values, styles, rooms, parameters and
 * measures. The snapshot was written on 6ffb85d2, before the text leaf existed, and is never
 * updated by the card that moves these pieces onto the leaf: equal drafts are equal HTML, so a
 * change here is a change to every template that calls one of them.
 */

/** cyrb53, as `area-frozen.test.ts` hashes a draft: any change to its JSON changes it. */
function hashOf(text: string): string {
  let first = 0xdeadbeef;
  let second = 0x41c6ce57;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    first = Math.imul(first ^ code, 2654435761);
    second = Math.imul(second ^ code, 1597334677);
  }
  first =
    Math.imul(first ^ (first >>> 16), 2246822507) ^ Math.imul(second ^ (second >>> 13), 3266489909);
  second =
    Math.imul(second ^ (second >>> 16), 2246822507) ^ Math.imul(first ^ (first >>> 13), 3266489909);
  return (4294967296 * (2097151 & second) + (first >>> 0)).toString(16);
}

interface Laid {
  readonly width: number;
  readonly height: number;
  readonly draft: unknown;
  readonly anchor?: {
    readonly capTop: number;
    readonly baseline: number;
    readonly firstBaseline?: number;
  };
  readonly overflow?: number;
  readonly fit?: { readonly size: number; readonly lines: number; readonly overflow: number };
}

/** A block's size, anchor, overflow, fit and the hash of its draft, on one line. */
function frozen(laid: Laid): string {
  const anchor =
    laid.anchor === undefined
      ? 'none'
      : `${laid.anchor.capTop}/${laid.anchor.baseline}/${laid.anchor.firstBaseline ?? '-'}`;
  const overflow = laid.overflow === undefined ? '' : ` overflow ${laid.overflow}`;
  const fit =
    laid.fit === undefined ? '' : ` fit ${laid.fit.size}/${laid.fit.lines}/${laid.fit.overflow}`;
  return `${laid.width}×${laid.height}${overflow}${fit} anchor ${anchor} draft ${hashOf(
    JSON.stringify(laid.draft),
  )}`;
}

const FACE = { family: 'CircularXX', source: 'system' } as const;
const STYLES: readonly TextStyle[] = [
  { font: FACE, size: 32, weight: 400, color: '#1a2b3c' },
  { font: FACE, size: 25.66, weight: 700, color: '#000000', paragraphSpacing: 12 },
];
const VALUES: readonly (readonly [string, RichText])[] = [
  ['empty', []],
  ['one line', richTextOfPlain('Uma linha')],
  ['two lines', richTextOfPlain('Duas\nlinhas com **ênfase**')],
  ['paragraphs', richTextOfPlain('Um parágrafo\n\noutro')],
  [
    'long',
    richTextOfPlain('Inscrições abertas para o concurso de analista judiciário de São Paulo'),
  ],
];

/**
 * A measure that wraps like a browser would, roughly: each character is half its run's size
 * wide, a line breaks between words at the box's width, and the runs come back with those breaks
 * written. Deterministic, so the snapshot holds; realistic enough to take every branch a piece
 * has for a wrap, a hug and a fit.
 */
function measures(node: TextDraft): TextMeasurement {
  const lineHeight = node.lineHeight ?? 1.2;
  const words: { readonly text: string; readonly size: number; readonly run: TextRun }[][] = [[]];
  for (const each of node.runs) {
    if (each.kind === 'break') words.push([]);
    else
      for (const word of each.text.split(' ').filter((piece) => piece !== ''))
        words.at(-1)!.push({ text: word, size: each.size, run: each });
  }
  const limit = node.box.w;
  const laid: { width: number; size: number }[] = [];
  const runs: TextRun[] = [];
  for (const [index, line] of words.entries()) {
    if (index > 0) runs.push({ kind: 'break' });
    let width = 0;
    let size = 0;
    for (const word of line) {
      const advance = [...word.text].length * word.size * 0.5;
      const space = width === 0 ? 0 : word.size * 0.25;
      if (limit !== undefined && width > 0 && width + space + advance > limit) {
        laid.push({ width, size });
        runs.push({ kind: 'break' });
        width = advance;
        size = word.size;
      } else {
        width += space + advance;
        size = Math.max(size, word.size);
      }
      runs.push({ ...word.run, text: word.text } as TextRun);
    }
    laid.push({ width, size });
  }
  const reference = Math.max(1, ...laid.map((each) => each.size));
  return {
    runs,
    lines: laid.length,
    width: Math.max(0, ...laid.map((each) => each.width)),
    height: laid.length * lineHeight * reference,
    scale: 1,
    overflow: 0,
  } as unknown as TextMeasurement;
}
const nothingMeasures = (): undefined => undefined;
const MEASURES = [
  ['unmeasured', nothingMeasures],
  ['measured', measures],
] as const;

const ROOMS: readonly (readonly [string, Area])[] = [
  ['bounded', { width: 300, height: 120 }],
  ['short', { width: 333.3, height: 10 / 3 }],
  ['unbounded', { width: 300, height: Infinity }],
];

const OPTIONS: readonly TextBlockOptions[] = [
  {},
  { name: 'corpo', align: 'center', lineHeight: 1.3, letterSpacing: 0.5 },
  { valign: 'middle', overflow: 'grow', letterSpacing: -1.17 },
  { align: 'justify', valign: 'bottom', overflow: 'shrink', lineHeight: 1 },
];

function runsOf(value: RichText, style: TextStyle): NonEmpty<TextRun> | undefined {
  const lines = plainLines(value);
  return lines.length === 0 ? undefined : plainRuns(lines.join('\n'), style);
}

function plainLines(value: RichText): string[] {
  if (value.length === 0) return [];
  const lines = [''];
  const walk = (inlines: RichText): void => {
    for (const inline of inlines) {
      if (inline.kind === 'text') lines[lines.length - 1] += inline.value;
      else if (inline.kind === 'break') lines.push('');
      else if (inline.kind !== 'formula') walk(inline.children);
    }
  };
  walk(value);
  return lines;
}

function splitOptions(options: TextBlockOptions) {
  const { lineHeight, letterSpacing, align, valign, overflow, ...rest } = options;
  const given = Object.fromEntries(
    Object.entries({ lineHeight, letterSpacing, align, valign, overflow }).filter(
      ([, each]) => each !== undefined,
    ),
  );
  return { given, rest };
}

describe('the text pieces drawn before the text leaf keep their drafts', () => {
  it('textIn and textBlock', () => {
    const laid: Record<string, string> = {};
    for (const [valueName, value] of VALUES)
      for (const [styleIndex, style] of STYLES.entries())
        for (const [optionIndex, options] of OPTIONS.entries())
          for (const [measureName, measure] of MEASURES)
            for (const [roomName, room] of ROOMS) {
              const { given, rest } = splitOptions(options);
              const key = `${valueName} · style ${styleIndex} · options ${optionIndex} · ${measureName} · ${roomName}`;
              laid[`textIn · ${key}`] = frozen(
                textIn(value, room, style, given, {
                  text: rest,
                  ...(measure === nothingMeasures ? {} : { measure }),
                  ...(optionIndex === 2
                    ? { metrics: { ascent: 0.9, descent: 0.3, capHeight: 0.7 } }
                    : {}),
                }),
              );
              if (measureName === 'unmeasured' && roomName !== 'unbounded')
                laid[`textBlock · ${key}`] = frozen(
                  textBlock(value, { w: room.width, h: room.height }, style, options),
                );
            }
    expect(Object.keys(laid).length).toBe(5 * 2 * 4 * (2 * 3 + 2));
    expect(laid).toMatchSnapshot();
  });

  it('grownTextIn and grownTextBlock', () => {
    const laid: Record<string, string> = {};
    for (const [valueName, value] of VALUES)
      for (const [styleIndex, style] of STYLES.entries())
        for (const [optionIndex, options] of OPTIONS.entries())
          for (const [measureName, measure] of MEASURES)
            for (const minHeight of [0, 38.4, 200]) {
              const { given, rest } = splitOptions(options);
              const key = `${valueName} · style ${styleIndex} · options ${optionIndex} · ${measureName} · min ${minHeight}`;
              laid[`grownTextIn bounded · ${key}`] = frozen(
                grownTextIn(
                  value,
                  { width: 300, height: 120 },
                  style,
                  { ...given, minHeight },
                  { text: rest, measure },
                ),
              );
              laid[`grownTextBlock · ${key}`] = frozen(
                grownTextBlock(value, 300, minHeight, style, measure, options),
              );
            }
    expect(Object.keys(laid).length).toBe(5 * 2 * 4 * 2 * 3 * 2);
    expect(laid).toMatchSnapshot();
  });

  it('capText', () => {
    const laid: Record<string, string> = {};
    const parameters = [
      {},
      { size: 40, lineHeight: 1.25, letterSpacing: 1.5, align: 'center' as const },
      { size: 28, align: 'right' as const, estimatedAdvance: 0.55 },
    ];
    for (const [valueName, value] of VALUES)
      for (const [styleIndex, style] of STYLES.entries()) {
        const runs = runsOf(value, style);
        if (runs === undefined) continue;
        for (const [parameterIndex, given] of parameters.entries())
          for (const [measureName, measure] of MEASURES)
            for (const [roomName, room] of [
              ...ROOMS,
              ['no width', { width: Infinity, height: Infinity }] as const,
            ])
              for (const lines of [undefined, 3]) {
                const key = `${valueName} · style ${styleIndex} · parameters ${parameterIndex} · ${measureName} · ${roomName} · lines ${lines ?? 'counted'}`;
                laid[key] = frozen(
                  capText(runs, room, given, {
                    ...(measure === nothingMeasures ? {} : { measure }),
                    ...(lines === undefined ? {} : { lines }),
                    ...(parameterIndex === 1
                      ? { name: 'titulo', metrics: { ascent: 0.9, descent: 0.3, capHeight: 0.7 } }
                      : {}),
                    ...(parameterIndex === 2 ? { text: { valign: 'middle' as const } } : {}),
                  }),
                );
              }
      }
    expect(Object.keys(laid).length).toBe(4 * 2 * 3 * 2 * 4 * 2);
    expect(laid).toMatchSnapshot();
  });

  it('signatureLine and slideCounter', () => {
    const laid: Record<string, string> = {};
    const style = { font: FACE, weight: 500, color: '#ffffff' };
    for (const words of ['marca', 'duas\nlinhas'])
      for (const [roomName, room] of [
        ['slide', { width: 1080, height: Infinity }],
        ['no width', { width: Infinity, height: Infinity }],
      ] as const)
        for (const [parameterIndex, given] of [
          {},
          { size: 30, letterSpacing: 2, lineHeight: 1.1, align: 'left' as const },
        ].entries())
          for (const options of [
            {},
            { name: 'assinatura', metrics: { ascent: 0.9, descent: 0.3, capHeight: 0.7 } },
          ])
            laid[
              `signatureLine · ${words} · ${roomName} · ${parameterIndex} · ${options.name ?? '-'}`
            ] = frozen(signatureLine(words, room, style, given, options));
    const counter = {
      font: FACE,
      currentWeight: 700,
      otherWeight: 400,
      current: '#111111',
      total: '#999999',
    };
    for (const artwork of [
      { index: 0, count: 4 },
      { index: 11, count: 120 },
    ])
      for (const [parameterIndex, given] of [
        {},
        { size: 22, letterSpacing: 1, lineHeight: 1.2, digits: 3 },
      ].entries())
        for (const options of [{}, { name: 'contador', separator: ' / ' }])
          laid[
            `slideCounter · ${artwork.index}/${artwork.count} · ${parameterIndex} · ${options.name ?? '-'}`
          ] = frozen(
            slideCounter(artwork, { width: 400, height: Infinity }, counter, given, options),
          );
    expect(Object.keys(laid).length).toBe(16 + 8);
    expect(laid).toMatchSnapshot();
  });

  it('huggedText', () => {
    const laid: Record<string, string> = {};
    for (const [valueName, value] of VALUES)
      for (const [styleIndex, style] of STYLES.entries()) {
        const runs = runsOf(value, style);
        if (runs === undefined) continue;
        for (const maxWidth of [120, 300, Infinity])
          for (const [parameterIndex, given] of [
            {},
            { size: style.size, lineHeight: 1.1, slack: 0, estimatedAdvance: 0.6 },
          ].entries())
            for (const [measureName, measure] of MEASURES)
              laid[
                `${valueName} · style ${styleIndex} · max ${maxWidth} · ${parameterIndex} · ${measureName}`
              ] = frozen(
                huggedText(runs, maxWidth, given, {
                  ...(measure === nothingMeasures ? {} : { measure }),
                  ...(parameterIndex === 1
                    ? {
                        name: 'fato',
                        metrics: { ascent: 0.9, descent: 0.3, capHeight: 0.7 },
                        text: { align: 'center' as const },
                      }
                    : {}),
                }),
              );
      }
    expect(Object.keys(laid).length).toBe(4 * 2 * 3 * 2 * 2);
    expect(laid).toMatchSnapshot();
  });

  it('fitText, every policy', () => {
    const laid: Record<string, string> = {};
    const policies = [
      ['oneLine', 'oneLine'],
      ['fill', 'fill'],
      ['balance', { kind: 'balance', functionWords: new Set(['de', 'o', 'para']) }],
    ] as const;
    const parameters = [
      {},
      { floor: 18, ceiling: 40.5, step: 2, start: 'whole' as const, floorLast: 'on-step' as const },
      { floor: 20, ceiling: 44, step: 0, lineHeight: 1, align: 'center' as const },
      {
        floor: 16,
        ceiling: 36,
        lineCap: 2,
        keepWrittenLines: 'first' as const,
        measureFrom: 'capitals' as const,
        widthTolerance: 2,
        estimatedAdvance: 0.6,
      },
    ];
    for (const [valueName, value] of VALUES)
      for (const [styleIndex, style] of STYLES.entries())
        for (const [policyName, policy] of policies)
          for (const [parameterIndex, given] of parameters.entries())
            for (const [measureName, measure] of MEASURES)
              for (const [roomName, room] of [
                ['wide', { width: 600, height: 160 }],
                ['narrow', { width: 180, height: 90 }],
              ] as const) {
                const reports: unknown[] = [];
                const drawn = fitText(value, room, style, policy, given, {
                  ...(measure === nothingMeasures ? {} : { measure }),
                  report: (diagnostic) => reports.push(diagnostic),
                  ...(parameterIndex === 3
                    ? { name: 'titulo', metrics: { ascent: 0.9, descent: 0.3, capHeight: 0.7 } }
                    : {}),
                  ...(parameterIndex === 1 ? { text: { overflow: 'clip' as const } } : {}),
                });
                laid[
                  `${valueName} · style ${styleIndex} · ${policyName} · ${parameterIndex} · ${measureName} · ${roomName}`
                ] = `${frozen(drawn)} reports ${hashOf(JSON.stringify(reports))}`;
              }
    expect(Object.keys(laid).length).toBe(5 * 2 * 3 * 4 * 2 * 2);
    expect(laid).toMatchSnapshot();
  });
});
