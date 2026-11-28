import type { GroupDraft, NodeDraft } from '@tyto/core/template';
import { rect } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import {
  type Area,
  type AreaOptions,
  type Block,
  type Leaf,
  area,
  areaIn,
  capOffset,
  capText,
  firstBaselineOf,
  plainRuns,
  sized,
} from './index.js';

/**
 * What these tests hold (TYTO-914, ADR 0232's note of that card): an area that lays its children
 * on lines — a grid of columns, or a row that breaks — and a row whose children sit on their
 * first lines' baseline. Nothing renders: an area is arithmetic over drafts.
 */

function box(width: number, height: number, name?: string): Block {
  return sized(rect({ size: { w: width, h: height }, ...(name === undefined ? {} : { name }) }));
}

/** A leaf as large as the room it is given, or its natural size where the room is unbounded. */
function filler(natural: { width: number; height: number }, name?: string): Leaf {
  return (room: Area) =>
    box(
      Number.isFinite(room.width) ? room.width : natural.width,
      Number.isFinite(room.height) ? room.height : natural.height,
      name,
    );
}

function childrenOf(draft: NodeDraft): readonly NodeDraft[] {
  expect(draft.kind).toBe('group');
  return (draft as GroupDraft).children;
}

function placed(draft: NodeDraft): readonly { x: number; y: number; w?: number; h?: number }[] {
  return childrenOf(draft).map((child) => ({
    x: child.transform.x,
    y: child.transform.y,
    ...(child.kind === 'rect' ? { w: child.size.w, h: child.size.h } : {}),
  }));
}

function laidOut(room: Area, options: AreaOptions): ReturnType<typeof areaIn> {
  return areaIn(room, area(options));
}

const FACE = { family: 'neutral-sans', source: 'system' } as const;

/** Words at `size` px, `lines` lines tall, in a box `width` wide. */
function words(size: number, width: number, lines = 1): Block {
  return capText(
    plainRuns('Word', { font: FACE, size, weight: 400, color: '#000000' }),
    { width, height: Infinity },
    { size, lineHeight: 1.25 },
    { lines },
  );
}

describe('grid', () => {
  it('by count: the width less the gaps shared by the columns, rows as tall as their tallest', () => {
    const laid = laidOut(
      { width: 320, height: Infinity },
      {
        flow: 'grid',
        columns: 3,
        gap: 10,
        crossGap: 20,
        children: [30, 50, 40, 10, 25].map((height) => filler({ width: 0, height })),
      },
    );
    // (320 − 2 × 10) ÷ 3 = 100 a column.
    expect(placed(laid.draft)).toEqual([
      { x: 0, y: 0, w: 100, h: 30 },
      { x: 110, y: 0, w: 100, h: 50 },
      { x: 220, y: 0, w: 100, h: 40 },
      { x: 0, y: 70, w: 100, h: 10 },
      { x: 110, y: 70, w: 100, h: 25 },
    ]);
    expect([laid.width, laid.height, laid.overflow]).toEqual([320, 50 + 20 + 25, 0]);
  });

  it('by minimum width: as many columns as fit, widened to fill the width', () => {
    const laid = laidOut(
      { width: 400, height: Infinity },
      {
        flow: 'grid',
        columnMin: 90,
        gap: 10,
        children: [1, 2, 3, 4, 5].map(() => filler({ width: 0, height: 20 })),
      },
    );
    // (400 + 10) ÷ (90 + 10) = 4.1: four columns of (400 − 30) ÷ 4 = 92.5.
    expect(placed(laid.draft).map(({ x, y, w }) => ({ x, y, w }))).toEqual([
      { x: 0, y: 0, w: 92.5 },
      { x: 102.5, y: 0, w: 92.5 },
      { x: 205, y: 0, w: 92.5 },
      { x: 307.5, y: 0, w: 92.5 },
      { x: 0, y: 30, w: 92.5 },
    ]);
  });

  it('spans: a child takes its columns and gaps, and starts the next row when they do not fit', () => {
    const laid = laidOut(
      { width: 320, height: Infinity },
      {
        flow: 'grid',
        columns: 3,
        gap: 10,
        children: [
          { item: filler({ width: 0, height: 10 }), span: 2 },
          filler({ width: 0, height: 10 }),
          filler({ width: 0, height: 10 }),
          { item: filler({ width: 0, height: 10 }), span: 3 },
          filler({ width: 0, height: 10 }),
          { item: filler({ width: 0, height: 10 }), span: 2 },
        ],
      },
    );
    expect(placed(laid.draft).map(({ x, y, w }) => ({ x, y, w }))).toEqual([
      { x: 0, y: 0, w: 210 },
      { x: 220, y: 0, w: 100 },
      { x: 0, y: 20, w: 100 },
      { x: 0, y: 40, w: 320 },
      { x: 0, y: 60, w: 100 },
      { x: 110, y: 60, w: 210 },
    ]);
    expect(laid.overflow).toBe(0);
  });

  it('a span wider than the grid is cut to its columns, and what was cut is the overflow', () => {
    const laid = laidOut(
      { width: 210, height: Infinity },
      {
        flow: 'grid',
        columns: 2,
        gap: 10,
        children: [{ item: filler({ width: 0, height: 10 }), span: 3 }],
      },
    );
    expect(placed(laid.draft)).toEqual([{ x: 0, y: 0, w: 210, h: 10 }]);
    // One column of 100 and its gap were asked for and not given.
    expect(laid.overflow).toBe(110);
  });

  it('stretch builds each child again at its row’s height', () => {
    const laid = laidOut(
      { width: 200, height: Infinity },
      {
        flow: 'grid',
        columns: 2,
        align: 'stretch',
        children: [
          filler({ width: 0, height: 30 }),
          filler({ width: 0, height: 70 }),
          { item: filler({ width: 0, height: 15 }), height: 'hug' },
        ],
      },
    );
    expect(placed(laid.draft).map(({ y, h }) => ({ y, h }))).toEqual([
      { y: 0, h: 70 },
      { y: 0, h: 70 },
      { y: 70, h: 15 },
    ]);
  });

  it('with no width to divide, columns are as wide as the widest child that takes one', () => {
    const laid = laidOut(
      { width: Infinity, height: Infinity },
      { flow: 'grid', columns: 2, gap: 4, children: [box(30, 10), box(50, 10), box(20, 10)] },
    );
    expect(placed(laid.draft).map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 0, y: 0 },
      { x: 54, y: 0 },
      { x: 0, y: 10 + 4 },
    ]);
    expect(laid.width).toBe(50 + 4 + 50);
  });
});

describe('wrap', () => {
  it('a child that reaches the line’s end exactly stays; the next one starts a line', () => {
    const laid = laidOut(
      { width: 400, height: Infinity },
      {
        flow: 'row',
        wrap: true,
        width: 100,
        gap: 10,
        children: [box(45, 20), box(45, 30), box(10, 5)],
      },
    );
    expect(placed(laid.draft).map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 0, y: 0 },
      { x: 55, y: 0 },
      { x: 0, y: 30 + 10 },
    ]);
    expect([laid.width, laid.height]).toEqual([100, 30 + 10 + 5]);
  });

  it('a child one pixel past the end starts the next line', () => {
    const laid = laidOut(
      { width: 400, height: Infinity },
      { flow: 'row', wrap: true, width: 100, gap: 10, children: [box(45, 20), box(46, 20)] },
    );
    expect(placed(laid.draft).map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 30 },
    ]);
  });

  it('the lines are `crossGap` apart, and what runs past the area’s height is the overflow', () => {
    const laid = laidOut(
      { width: 400, height: Infinity },
      {
        flow: 'row',
        wrap: true,
        width: 100,
        height: 100,
        gap: 0,
        crossGap: 10,
        children: [box(60, 40), box(60, 40), box(60, 40)],
      },
    );
    expect(placed(laid.draft).map(({ y }) => y)).toEqual([0, 50, 100]);
    expect(laid.height).toBe(100);
    // Three lines of 40 and two gaps of 10: the last line runs 40 past the 100.
    expect(laid.overflow).toBe(40);
  });

  it('a child wider than the line has a line of its own and runs past it', () => {
    const laid = laidOut(
      { width: 100, height: Infinity },
      { flow: 'row', wrap: true, gap: 5, children: [box(20, 10), box(130, 10), box(20, 10)] },
    );
    expect(placed(laid.draft).map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 0, y: 0 },
      { x: 0, y: 15 },
      { x: 0, y: 30 },
    ]);
    expect(laid.overflow).toBe(30);
  });

  it('justify places each line in the width', () => {
    const laid = laidOut(
      { width: 400, height: Infinity },
      {
        flow: 'row',
        wrap: true,
        width: 100,
        justify: 'center',
        gap: 10,
        children: [box(40, 10), box(40, 10), box(60, 10)],
      },
    );
    expect(placed(laid.draft).map(({ x }) => x)).toEqual([5, 55, 20]);
  });

  it('a hugging row breaks at the room’s width and is as wide as its widest line', () => {
    const laid = laidOut(
      { width: 100, height: Infinity },
      { flow: 'row', wrap: true, gap: 10, children: [box(40, 10), box(40, 10), box(70, 10)] },
    );
    expect(placed(laid.draft).map(({ y }) => y)).toEqual([0, 0, 20]);
    expect(laid.width).toBe(90);
  });

  it('a fill width is measured by its content: no line has room left to share', () => {
    const laid = laidOut(
      { width: 100, height: Infinity },
      {
        flow: 'row',
        wrap: true,
        gap: 10,
        children: [box(40, 10), { item: filler({ width: 30, height: 10 }), width: 'fill' }],
      },
    );
    expect(placed(laid.draft).map(({ x, w }) => ({ x, w }))).toEqual([
      { x: 0, w: 40 },
      { x: 50, w: 30 },
    ]);
  });

  it('`wrap: true` and `gap` alone set the schema’s values; a stated crossGap wins', () => {
    expect(area({ wrap: true, gap: 12, children: [] }).parameters).toMatchObject({
      wrap: 'wrap',
      gap: 12,
      crossGap: 12,
    });
    expect(area({ wrap: false, gap: 12, crossGap: 3, children: [] }).parameters).toMatchObject({
      wrap: 'nowrap',
      crossGap: 3,
    });
    expect(area({ children: [] }).parameters).toMatchObject({ wrap: 'nowrap', crossGap: 0 });
  });

  it('a column does not wrap', () => {
    const options: AreaOptions = { gap: 10, height: 50, children: [box(10, 40), box(10, 40)] };
    const wrapping = laidOut({ width: 400, height: 600 }, { ...options, wrap: true });
    expect(wrapping).toEqual(laidOut({ width: 400, height: 600 }, options));
  });
});

describe('baseline', () => {
  it('a row puts the first baselines of two sizes on one line', () => {
    const small = words(10, 60);
    const large = words(32, 120);
    const laid = laidOut(
      { width: 400, height: Infinity },
      { flow: 'row', align: 'baseline', gap: 8, children: [small, large] },
    );
    const [first, second] = placed(laid.draft);
    expect(first!.y + firstBaselineOf(small)).toBeCloseTo(second!.y + firstBaselineOf(large), 12);
    // The larger text sits at the top; the smaller one moves down to its baseline.
    expect(second!.y).toBe(0);
    expect(first!.y).toBeCloseTo(firstBaselineOf(large) - firstBaselineOf(small), 12);
  });

  it('a two-line text aligns by its first line, not its last', () => {
    const two = words(10, 60, 2);
    const one = words(24, 120);
    const laid = laidOut(
      { width: 400, height: Infinity },
      { flow: 'row', align: 'baseline', children: [two, one] },
    );
    const [twoAt, oneAt] = placed(laid.draft);
    // The first baseline is the capitals' top plus the capitals, read from the text's metrics.
    const firstLine = capOffset(10, 1.25) + 10 * 0.709;
    expect(firstBaselineOf(two)).toBeCloseTo(firstLine, 12);
    expect(two.anchor!.baseline).toBeGreaterThan(firstLine);
    expect(twoAt!.y + firstLine).toBeCloseTo(oneAt!.y + firstBaselineOf(one), 12);
    // The row is as tall as its lowest foot once the texts sit on one line.
    expect(laid.height).toBeCloseTo(Math.max(twoAt!.y + two.height, oneAt!.y + one.height), 12);
  });

  it('a block with no words sits on its foot', () => {
    const text = words(20, 80);
    const laid = laidOut(
      { width: 400, height: Infinity },
      { flow: 'row', align: 'baseline', children: [box(30, 10), text] },
    );
    const [shape, words20] = placed(laid.draft);
    expect(shape!.y + 10).toBeCloseTo(words20!.y + firstBaselineOf(text), 12);
  });

  it('each line of a wrapping row and each row of a grid is aligned on its own', () => {
    const small = words(10, 45);
    const large = words(30, 45);
    const children = [small, large, large, small];
    for (const flow of [
      { flow: 'row', wrap: true, width: 100, gap: 10 },
      { flow: 'grid', columns: 2, gap: 10 },
    ] as const) {
      const laid = laidOut(
        { width: 100, height: Infinity },
        { ...flow, align: 'baseline', children },
      );
      const at = placed(laid.draft);
      expect(at[0]!.y + firstBaselineOf(small)).toBeCloseTo(at[1]!.y + firstBaselineOf(large), 12);
      expect(at[2]!.y + firstBaselineOf(large)).toBeCloseTo(at[3]!.y + firstBaselineOf(small), 12);
      // The second line starts `crossGap` under the first one's foot.
      expect(at[2]!.y).toBeCloseTo(at[1]!.y + large.height + 10, 12);
    }
  });

  it('a column reads baseline as start', () => {
    const children = [box(30, 10), words(20, 80)];
    expect(laidOut({ width: 400, height: 600 }, { align: 'baseline', children })).toEqual(
      laidOut({ width: 400, height: 600 }, { align: 'start', children }),
    );
  });
});
