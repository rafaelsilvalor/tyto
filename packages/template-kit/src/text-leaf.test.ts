import { rect } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import { area, areaIn } from './area.js';
import { sized } from './blocks.js';
import { richTextOfPlain } from './highlight.js';
import { plainRuns } from './cap-text.js';
import { parameterValues } from './parameters.js';
import { rebreak } from './rhythm.js';
import { signatureLine } from './signature.js';
import { slideCounter } from './slide-counter.js';
import {
  TEXT_LEAF_PARAMETERS,
  TEXT_LEAF_PRESETS,
  type TextLeafOptions,
  type TextLeafParameters,
  textLeaf,
  textLeafIn,
} from './text-leaf.js';

import type { TextMeasurement, TextRun } from '@tyto/core';
import type { TextDraft } from '@tyto/core/template';

/*
 * TYTO-920: what the text leaf adds to the seven pieces it replaces. That the pieces draw what
 * they drew is `text-frozen.test.ts`; this file is the leaf's own choices.
 */

const FACE = { family: 'CircularXX', source: 'system' } as const;
const STYLE = { font: FACE, size: 20, weight: 400, color: '#000000' };

/** Each character half its run's size wide; a line breaks between words at the box's width. */
function measures(node: TextDraft): TextMeasurement {
  const lineHeight = node.lineHeight ?? 1.2;
  const lines: { width: number; size: number }[] = [];
  const runs: TextRun[] = [];
  const paragraphs: TextRun[][] = [[]];
  for (const each of node.runs) {
    if (each.kind === 'break') paragraphs.push([]);
    else paragraphs.at(-1)!.push(each);
  }
  for (const [index, paragraph] of paragraphs.entries()) {
    if (index > 0) runs.push({ kind: 'break' });
    let width = 0;
    let size = 0;
    for (const each of paragraph) {
      if (each.kind !== 'text') continue;
      for (const word of each.text.split(' ').filter((piece) => piece !== '')) {
        const advance = [...word].length * each.size * 0.5;
        const space = width === 0 ? 0 : each.size * 0.25;
        if (node.box.w !== undefined && width > 0 && width + space + advance > node.box.w) {
          lines.push({ width, size });
          runs.push({ kind: 'break' });
          width = advance;
        } else width += space + advance;
        size = Math.max(size, each.size);
        runs.push({ ...each, text: word });
      }
    }
    lines.push({ width, size });
  }
  const reference = Math.max(1, ...lines.map((each) => each.size));
  return {
    runs,
    lines: lines.length,
    width: Math.max(0, ...lines.map((each) => each.width)),
    height: lines.length * lineHeight * reference,
    scale: 1,
    overflow: 0,
  } as unknown as TextMeasurement;
}

function leaf(
  words: string,
  given: Partial<TextLeafParameters>,
  extra: Omit<TextLeafOptions, 'value' | 'given'> = {},
): TextLeafOptions {
  return { value: richTextOfPlain(words), style: STYLE, given, measure: measures, ...extra };
}

function runsOf(draft: unknown): readonly TextRun[] {
  return (draft as TextDraft).runs;
}

function plainOf(draft: unknown): string {
  return runsOf(draft)
    .map((each) => (each.kind === 'break' ? '\n' : each.text))
    .join('');
}

const WORDS = 'Inscrições abertas para o concurso de analista';
const ROOM = { width: 200, height: 300 };

describe('the text leaf: one size choice', () => {
  it('answers the same room four ways', () => {
    const fixed = textLeafIn(ROOM, leaf(WORDS, { size: 'fixed' }));
    const grown = textLeafIn(ROOM, leaf(WORDS, { size: 'grow' }));
    const hugged = textLeafIn(ROOM, leaf(WORDS, { size: 'hug' }));
    const fitted = textLeafIn(ROOM, leaf(WORDS, { size: 'fit', floor: 10, ceiling: 40 }));

    // fixed is the room; grow is as tall as its 3 lines of 20 × 1.2.
    expect([fixed.width, fixed.height]).toEqual([200, 300]);
    expect([grown.width, grown.height]).toEqual([200, 3 * 24]);
    // hug: as wide as its widest wrapped line (175), its box 1 px wider.
    expect(hugged.width).toBe(175);
    expect((hugged.draft as TextDraft).box.w).toBe(176);
    // fit takes the largest size whose lines fit 200 × 300.
    expect(fitted.fit?.size).toBe(40);
    expect(fitted.overflow).toBe(0);
  });

  it('declares size as one choice of four, fixed by default', () => {
    expect(TEXT_LEAF_PARAMETERS.size.choices).toEqual(['fixed', 'grow', 'fit', 'hug']);
    expect(parameterValues(TEXT_LEAF_PARAMETERS, {})).toMatchObject({
      size: 'fixed',
      growBy: 'height',
      measureFrom: 'box',
      collapse: 'never',
    });
  });

  it('grows by lines with no box height of its own, and by height with one', () => {
    const byLines = textLeafIn(ROOM, leaf(WORDS, { size: 'grow', growBy: 'lines' }));
    const byHeight = textLeafIn(ROOM, leaf(WORDS, { size: 'grow', growBy: 'height' }));
    expect((byLines.draft as TextDraft).box).toEqual({ w: 200 });
    expect((byHeight.draft as TextDraft).box).toEqual({ w: 200, h: 72 });
    expect(byLines.height).toBe(byHeight.height);
  });

  it('grows by lines to at least minHeight, the node still with no height', () => {
    const laid = textLeafIn(ROOM, leaf('Uma', { size: 'grow', growBy: 'lines', minHeight: 50 }));
    expect(laid.height).toBe(50);
    expect((laid.draft as TextDraft).box).toEqual({ w: 200 });
  });

  it('reports how far grown lines run past a bounded room', () => {
    const laid = textLeafIn({ width: 200, height: 50 }, leaf(WORDS, { size: 'grow' }));
    expect(laid.overflow).toBe(72 - 50);
  });

  it('takes typeSize over the style size', () => {
    const laid = textLeafIn(ROOM, leaf('Uma', { size: 'grow', typeSize: 30 }));
    expect(runsOf(laid.draft)[0]).toMatchObject({ size: 30 });
    expect(laid.height).toBe(36);
  });
});

describe('measureFrom', () => {
  it('measures the overflow from the first capitals to the last baseline', () => {
    const room = { width: 200, height: 60 };
    const box = textLeafIn(room, leaf(WORDS, { size: 'grow' }));
    const capitals = textLeafIn(room, leaf(WORDS, { size: 'grow', measureFrom: 'capitals' }));
    const extent = capitals.anchor!.baseline - capitals.anchor!.capTop;
    expect(box.overflow).toBe(72 - 60);
    expect(capitals.overflow).toBeCloseTo(extent - 60, 9);
    expect(extent).toBeLessThan(72);
  });

  it("reports a fit's own overflow, which capitals do not measure again", () => {
    // 200 × 5 holds no size from 10 to 40 by height. `fill` and `balance` overflow by their own
    // count; `oneLine` fits the width only, so 40 on one line overflows nothing.
    const room = { width: 200, height: 5 };
    const fit = (fitPolicy: 'fill' | 'oneLine' | 'balance') =>
      textLeafIn(
        room,
        leaf('Uma linha', {
          size: 'fit',
          fitPolicy,
          floor: 10,
          ceiling: 40,
          measureFrom: 'capitals',
        }),
      );
    for (const policy of ['fill', 'oneLine', 'balance'] as const) {
      const laid = fit(policy);
      expect(laid.overflow, policy).toBe(laid.fit!.overflow);
    }
    expect(fit('fill').overflow).toBeGreaterThan(0);
    expect(fit('oneLine').fit).toEqual({ size: 40, lines: 1, overflow: 0 });
  });
});

describe('the parameters fit and hug do not read', () => {
  // At 20 px in 230, these words end on an orphan that rebreak moves (the rebreak test below).
  const words = 'Prazo final para as inscrições do concurso de amanhã';

  it('hugs the measured lines whatever rebreak says', () => {
    const room = { width: 230, height: Infinity };
    const kept = textLeafIn(room, leaf(words, { size: 'hug' }));
    const asked = textLeafIn(room, leaf(words, { size: 'hug', rebreak: 'yes' }));
    // The control: rebreak would move a word in the lines hug draws.
    const grown = textLeafIn(room, leaf(words, { size: 'grow' }));
    expect(rebreak(runsOf(grown.draft), measures(kept.draft as TextDraft).runs)).toBeDefined();
    expect(runsOf(asked.draft)).toEqual(runsOf(kept.draft));
    expect([asked.width, asked.height]).toEqual([kept.width, kept.height]);
  });

  it('fits and draws the measured lines whatever rebreak says', () => {
    const room = { width: 230, height: 1000 };
    const at20 = { size: 'fit', floor: 20, ceiling: 20 } as const;
    const kept = textLeafIn(room, leaf(words, at20));
    const asked = textLeafIn(room, leaf(words, { ...at20, rebreak: 'yes' }));
    // The control: the same words grown at 20 with rebreak do move a word.
    const moved = textLeafIn(room, leaf(words, { size: 'grow', rebreak: 'yes' }));
    expect(kept.fit?.size).toBe(20);
    expect(runsOf(moved.draft)).not.toEqual(runsOf(kept.draft));
    expect(runsOf(asked.draft)).toEqual(runsOf(kept.draft));
  });

  it('fits whatever minHeight says', () => {
    const fit = { size: 'fit', floor: 10, ceiling: 40 } as const;
    const kept = textLeafIn(ROOM, leaf(WORDS, fit));
    const asked = textLeafIn(ROOM, leaf(WORDS, { ...fit, minHeight: 500 }));
    expect(kept.height).toBeLessThan(500);
    expect(asked.height).toBe(kept.height);
    expect((asked.draft as TextDraft).box).toEqual((kept.draft as TextDraft).box);
  });
});

describe('the preparation steps, in their fixed order', () => {
  it('glues before it sets capitals, so a rule that reads lower case still holds', () => {
    const laid = textLeafIn(
      ROOM,
      leaf('Faltam 10 km', { size: 'grow', keepTogether: 'yes', capitals: 'yes' }),
    );
    expect(plainOf(laid.draft)).toBe('FALTAM 10 KM');
  });

  it('draws label and value runs in place of the highlights', () => {
    const label = { font: FACE, size: 20, weight: 700, color: '#111111' };
    const value = { font: FACE, size: 20, weight: 400, color: '#999999' };
    const laid = textLeafIn(
      ROOM,
      leaf(
        'Vagas: 120\nSalário: R$ 9 mil',
        { size: 'grow' },
        {
          labelValue: { styles: { label, value }, given: { keepTogether: 'yes' } },
        },
      ),
    );
    const spans = runsOf(laid.draft).filter((each) => each.kind === 'text');
    expect(spans.map((each) => [each.text, each.weight])).toEqual([
      ['Vagas: ', 700],
      ['120', 400],
      ['Salário: ', 700],
      ['R$ 9 mil', 400],
    ]);
  });

  it('balances over plain text, so the highlights are not drawn', () => {
    const laid = textLeafIn(
      ROOM,
      leaf('Um **concurso** aberto', { size: 'fit', fitPolicy: 'balance', floor: 10, ceiling: 30 }),
    );
    const spans = runsOf(laid.draft).filter((each) => each.kind === 'text');
    expect(new Set(spans.map((each) => each.weight))).toEqual(new Set([400]));
  });

  it('balances in whole pixels when the step is 0, so the size search ends', () => {
    // A step of 0 means "the ceiling, then the floor" to the fill policy, but the balance
    // search divides by its step, so the leaf hands it 1. Handed 0, that search never ends; the
    // word list below is asked once per candidate setting, so it turns the hang into a failure.
    class BoundedWords extends Set<string> {
      asked = 0;
      override has(word: string): boolean {
        this.asked += 1;
        if (this.asked > 100_000) throw new Error('the balance search did not end');
        return super.has(word);
      }
    }
    const functionWords = new BoundedWords(['em', 'o']);
    const laid = textLeafIn(
      ROOM,
      leaf(
        'Um concurso aberto em todo o país',
        { size: 'fit', fitPolicy: 'balance', floor: 10, ceiling: 30, step: 0 },
        { balance: { functionWords } },
      ),
    );
    expect(laid.fit).toBeDefined();
    expect(Number.isInteger(laid.fit!.size)).toBe(true);
    expect(laid.fit!.size).toBeGreaterThanOrEqual(10);
    expect(laid.fit!.size).toBeLessThanOrEqual(30);
  });

  it('moves a word down once measured when rebreak is asked, and only then', () => {
    const words = 'Prazo final para as inscrições do concurso de amanhã';
    const room = { width: 230, height: Infinity };
    const plain = textLeafIn(room, leaf(words, { size: 'grow' }));
    const moved = textLeafIn(room, leaf(words, { size: 'grow', rebreak: 'yes' }));
    const expected = rebreak(runsOf(plain.draft), measures(plain.draft as TextDraft).runs);
    expect(expected).toBeDefined();
    expect(runsOf(moved.draft)).toEqual(expected);
    expect(runsOf(plain.draft)).not.toEqual(expected);
  });
});

describe('the leaf in an area', () => {
  it('collapses an empty leaf when asked, so it takes no gap', () => {
    const box = sized(rect({ name: 'box', size: { w: 50, h: 10 } }));
    const column = (collapse: 'never' | 'when-empty') =>
      areaIn(
        { width: 200, height: Infinity },
        area({
          gap: 7,
          children: [textLeaf(leaf('', { size: 'grow', minHeight: 5, collapse })), box],
        }),
      );
    expect(column('when-empty').height).toBe(10);
    expect(column('never').height).toBe(5 + 7 + 10);
  });

  it('hugs its one line in a row that hugs, built with an unbounded width', () => {
    const box = sized(rect({ name: 'box', size: { w: 50, h: 10 } }));
    const row = areaIn(
      { width: 1000, height: 100 },
      area({
        flow: 'row',
        gap: 10,
        children: [textLeaf(leaf('Uma linha só', { size: 'hug' })), box],
      }),
    );
    // 12 characters at 10 px and two spaces at 5: one line, 110 wide, then the gap and the box.
    expect(row.width).toBe(110 + 10 + 50);
  });
});

describe('the presets', () => {
  const room = { width: 1080, height: Infinity };

  it('signatureLine is its preset at the piece defaults', () => {
    const style = { font: FACE, weight: 500, color: '#ffffff' };
    const { overflow: _overflow, ...preset } = textLeafIn(room, {
      runs: plainRuns('marca', { ...style, size: 24 }),
      given: TEXT_LEAF_PRESETS.signatureLine,
      name: 'signature',
    });
    expect(preset).toEqual(signatureLine('marca', room, style));
  });

  it('slideCounter is its preset at the piece defaults', () => {
    const counter = {
      font: FACE,
      currentWeight: 700,
      otherWeight: 400,
      current: '#111',
      total: '#999',
    };
    const drawn = slideCounter({ index: 0, count: 4 }, room, counter);
    const { overflow: _overflow, ...preset } = textLeafIn(room, {
      runs: (drawn.draft as TextDraft).runs,
      given: TEXT_LEAF_PRESETS.slideCounter,
      name: 'counter',
    });
    expect(preset).toEqual(drawn);
  });
});
