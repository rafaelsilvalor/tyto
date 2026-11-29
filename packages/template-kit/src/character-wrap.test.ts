import { describe, expect, it } from 'vitest';

import {
  CHARACTER_WRAP_ENUMERATION_CAP,
  glueWords,
  wordsAtBreakableSpaces,
  wrapByCharacters,
} from './character-wrap.js';
import { NO_BREAK_SPACE } from './keep-together.js';

/*
 * The caller's side, as concursos-abertos writes it (tyto-template-concursos-abertos,
 * `src/template.ts`, 019fe6c): its connectors and its dash are its own data, and its `wrapAt`
 * and `glueConnectors` are the kit's pieces put together. The kit holds no word list.
 */
const CONNECTORS = new Set([
  'a',
  'à',
  'ao',
  'as',
  'às',
  'aos',
  'o',
  'os',
  'e',
  'ou',
  'de',
  'da',
  'do',
  'das',
  'dos',
  'em',
  'na',
  'no',
  'nas',
  'nos',
  'com',
  'para',
  'por',
]);

const VOCABULARY = {
  travelsWithNext: (word: string): boolean =>
    [...word].length === 1 || CONNECTORS.has(word.toLowerCase()),
  travelsWithPrevious: (word: string): boolean => /^[-–—]$/.test(word),
};

function wrapAt(words: string, limit: number): string[] {
  const pieces = glueWords(wordsAtBreakableSpaces(words), VOCABULARY).map((piece) =>
    piece.join(' '),
  );
  return [...wrapByCharacters(pieces, limit).lines];
}

function glueConnectors(text: string): string {
  const leading = /^\s/.test(text) ? ' ' : '';
  return (
    leading +
    glueWords(wordsAtBreakableSpaces(text), VOCABULARY)
      .map((piece) => piece.join(NO_BREAK_SPACE))
      .join(' ')
  );
}

/* The template's tests (`the limits of an exam slide`), carried over unchanged as the oracle. */
describe("concursos-abertos' wrap, on the kit's pieces", () => {
  it('balances the lines, so a short last word never stands alone under a full line', () => {
    expect(wrapAt('FRANCISCO MACEDO (PI)', 16)).toEqual(['FRANCISCO', 'MACEDO (PI)']);
  });

  it('never ends a line on a connector nor starts one with a dash', () => {
    expect(wrapAt('UNIVERSIDADE FEDERAL DO CEARÁ — UFC (CE)', 16)).toEqual([
      'UNIVERSIDADE',
      'FEDERAL',
      'DO CEARÁ —',
      'UFC (CE)',
    ]);
  });

  it('glues what must not break on the card with no-break spaces', () => {
    expect(glueConnectors(' Fundamental, Médio e Superior')).toBe(
      ' Fundamental, Médio e\u00a0Superior',
    );
    // The kit's no-break space between `R$` and its amount (TYTO-593) is not a word's edge.
    expect(glueConnectors(' até R$\u00a04.318,00 - mais auxílio')).toBe(
      ' até R$\u00a04.318,00\u00a0- mais auxílio',
    );
  });

  it('keeps a word longer than the limit whole, on a line of its own', () => {
    expect(wrapAt('DESEMBARGADORIAS DO RS', 16)).toEqual(['DESEMBARGADORIAS', 'DO RS']);
  });

  // The template asserts this one through a rendered slide; here it is the same title, called
  // directly with the words the slide hands its wrap (in capitals).
  it('breaks a title between words into lines of at most 16 characters, spaces counted', () => {
    const lines = wrapAt('TRIBUNAL REGIONAL DO TRABALHO DA 2A REGIAO', 16);

    expect(lines).toEqual(['TRIBUNAL', 'REGIONAL', 'DO TRABALHO', 'DA 2A REGIAO']);
    expect(Math.max(...lines.map((line) => line.length))).toBeLessThanOrEqual(16);
  });
});

describe('wrapByCharacters', () => {
  it("answers each line's first piece beside its text", () => {
    expect(wrapByCharacters(['FRANCISCO', 'MACEDO', '(PI)'], 16)).toEqual({
      starts: [0, 1],
      lines: ['FRANCISCO', 'MACEDO (PI)'],
    });
  });

  it('makes a text with no pieces one empty line', () => {
    expect(wrapByCharacters([], 16)).toEqual({ starts: [0], lines: [''] });
  });

  it('on a tie of the longest line, keeps the breaks that leave the lines least ragged', () => {
    // Every set of three lines here has a longest line of 6; only the raggedness tells them
    // apart: 6/3/4 (9 + 4 = 13) beats the greedy 6/6/1 and 6/1/6 (25 each).
    expect(wrapByCharacters(['AAAAAA', 'B', 'C', 'DD', 'E'], 6).lines).toEqual([
      'AAAAAA',
      'B C',
      'DD E',
    ]);
  });

  it('still balances the rest when a piece longer than the limit stands alone', () => {
    expect(
      wrapByCharacters(['INCONSTITUCIONALIDADE', 'FRANCISCO', 'MACEDO', '(PI)'], 16).lines,
    ).toEqual(['INCONSTITUCIONALIDADE', 'FRANCISCO', 'MACEDO (PI)']);
  });

  it('never joins pieces past the limit, even where that would score better', () => {
    // `DDDDDDDDDDDD EEE` is 16 characters: past the limit of 14, though its longest line ties
    // and it is less ragged than the breaks that keep every line within the limit.
    const pieces = ['AAAAAA', 'BBBBBBB', 'CCCCCCCCC', 'DDDDDDDDDDDD', 'EEE', 'F'.repeat(19)];

    expect(wrapByCharacters(pieces, 14).lines).toEqual([
      'AAAAAA BBBBBBB',
      'CCCCCCCCC',
      'DDDDDDDDDDDD',
      'EEE',
      'F'.repeat(19),
    ]);
  });

  it('breaks greedily above the enumeration cap, and searches at it', () => {
    const atCap = ['FRANCISCO', 'MACEDO', '(PI)'];
    // Pad in front with pieces as long as the limit, each alone on its line whatever is
    // chosen, so the title's last three pieces are where the search and the greedy disagree.
    const padded = (count: number): string[] => [
      ...Array.from({ length: count - atCap.length }, () => 'P'.repeat(16)),
      ...atCap,
    ];
    const lastTwo = (lines: readonly string[]): string[] => lines.slice(-2);

    expect(
      lastTwo(
        wrapByCharacters(padded(CHARACTER_WRAP_ENUMERATION_CAP), 16, {
          enumerationCap: CHARACTER_WRAP_ENUMERATION_CAP,
        }).lines,
      ),
    ).toEqual(['FRANCISCO', 'MACEDO (PI)']);
    expect(lastTwo(wrapByCharacters(padded(CHARACTER_WRAP_ENUMERATION_CAP + 1), 16).lines)).toEqual(
      ['FRANCISCO MACEDO', '(PI)'],
    );
    expect(wrapByCharacters(atCap, 16, { enumerationCap: 2 }).lines).toEqual([
      'FRANCISCO MACEDO',
      '(PI)',
    ]);
  });

  it('counts characters as String length does, in UTF-16 units', () => {
    // An astral character counts two, as the template counted it.
    expect(wrapByCharacters(['😀😀', 'AB'], 5).lines).toEqual(['😀😀', 'AB']);
    expect(wrapByCharacters(['😀', 'AB'], 5).lines).toEqual(['😀 AB']);
  });
});

describe('glueWords', () => {
  it('carries a run of words that travel forward onto the next word', () => {
    expect(glueWords(['TRABALHO', 'DA', 'E', 'REGIAO'], VOCABULARY)).toEqual([
      ['TRABALHO'],
      ['DA', 'E', 'REGIAO'],
    ]);
  });

  it('joins words left waiting at the end to the last piece, or stands them alone', () => {
    expect(glueWords(['MEDIO', 'E'], VOCABULARY)).toEqual([['MEDIO', 'E']]);
    expect(glueWords(['DE', 'E'], VOCABULARY)).toEqual([['DE', 'E']]);
  });

  it('starts a piece with a dash when nothing comes before it', () => {
    expect(glueWords(['—', 'UFC'], VOCABULARY)).toEqual([['—'], ['UFC']]);
  });
});

describe('wordsAtBreakableSpaces', () => {
  it('splits at spaces a line may break at and keeps a no-break space inside a word', () => {
    expect(wordsAtBreakableSpaces('  R$\u00a04.318,00 \t mais ')).toEqual([
      'R$\u00a04.318,00',
      'mais',
    ]);
  });
});
