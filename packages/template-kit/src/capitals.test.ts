import { describe, expect, it } from 'vitest';

import { capitals } from './text.js';

import type { Inline, RichText } from '@tyto/core';

const at = (start: number, end: number) => ({ start, end });

const text = (value: string, start = 0): Inline => ({
  kind: 'text',
  value,
  range: at(start, start + value.length),
});

describe('capitals', () => {
  it('sets the words in Portuguese capitals and keeps every other inline where it was', () => {
    const value: RichText = [
      { kind: 'text', value: 'programação ', range: { start: 0, end: 12 } },
      { kind: 'break', range: { start: 12, end: 13 } },
      { kind: 'text', value: 'gratuíta', range: { start: 13, end: 21 } },
    ];

    expect(capitals(value)).toEqual([
      { kind: 'text', value: 'PROGRAMAÇÃO ', range: { start: 0, end: 12 } },
      { kind: 'break', range: { start: 12, end: 13 } },
      { kind: 'text', value: 'GRATUÍTA', range: { start: 13, end: 21 } },
    ]);
  });

  it('sets a bold, an italic and a coloured word in capitals with the rest of the line', () => {
    const value: RichText = [
      text('destaques ', 0),
      { kind: 'bold', children: [text('do', 12)], range: at(10, 16) },
      text(' ', 16),
      { kind: 'italic', children: [text('ação', 18)], range: at(17, 23) },
      text(' ', 23),
      {
        kind: 'mark',
        key: 'cor',
        value: 'laranja',
        children: [text('lição', 38)],
        range: at(24, 44),
      },
    ];

    expect(capitals(value)).toEqual([
      text('DESTAQUES ', 0),
      { kind: 'bold', children: [text('DO', 12)], range: at(10, 16) },
      text(' ', 16),
      { kind: 'italic', children: [text('AÇÃO', 18)], range: at(17, 23) },
      text(' ', 23),
      {
        kind: 'mark',
        key: 'cor',
        value: 'laranja',
        children: [text('LIÇÃO', 38)],
        range: at(24, 44),
      },
    ]);
  });

  it('reaches words nested at any depth: bold inside a mark, italic inside bold', () => {
    const value: RichText = [
      {
        kind: 'mark',
        key: 'destaque',
        value: '',
        children: [
          text('não ', 12),
          {
            kind: 'bold',
            children: [
              text('é ', 18),
              { kind: 'italic', children: [text('óbvio', 21)], range: at(20, 27) },
            ],
            range: at(16, 29),
          },
        ],
        range: at(0, 30),
      },
    ];

    expect(capitals(value)).toEqual([
      {
        kind: 'mark',
        key: 'destaque',
        value: '',
        children: [
          text('NÃO ', 12),
          {
            kind: 'bold',
            children: [
              text('É ', 18),
              { kind: 'italic', children: [text('ÓBVIO', 21)], range: at(20, 27) },
            ],
            range: at(16, 29),
          },
        ],
        range: at(0, 30),
      },
    ]);
  });

  it('leaves a formula and a break as typed', () => {
    const formula: Inline = {
      kind: 'formula',
      source: 'x + y',
      math: [],
      children: [text('x + y', 2)],
      range: at(0, 9),
    };
    const lineBreak: Inline = { kind: 'break', paragraph: true, typed: true, range: at(9, 10) };

    const result = capitals([formula, lineBreak, text('fim', 10)]);

    expect(result[0]).toBe(formula);
    expect(result[1]).toBe(lineBreak);
    expect(result[2]).toEqual(text('FIM', 10));
  });
});
