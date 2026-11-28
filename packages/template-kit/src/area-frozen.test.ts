import { color, rect, solid } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import {
  type Area,
  type AreaChild,
  type AreaOptions,
  type Block,
  type Leaf,
  area,
  areaIn,
  sized,
} from './index.js';

/**
 * What this file holds (TYTO-914): the areas TYTO-912 and TYTO-913 already lay out stay
 * byte-identical when the grid, the wrapping row and the baseline enter. The snapshot was
 * written on 21cb2f96, before any of them existed, and is never updated by a card that only adds
 * to the area: a change here is a change to every published template built on it.
 *
 * Only `capTop` and `baseline` of the anchor are frozen: TYTO-914 adds the first line's
 * baseline to the anchor, which is new information, not a change to the old one.
 */

function box(width: number, height: number, name: string): Block {
  return sized(rect({ name, size: { w: width, h: height } }));
}

/** A block with words: its capitals 4 px below its top and its baseline 4 px above its foot. */
function worded(width: number, height: number, name: string): Block {
  return { ...box(width, height, name), anchor: { capTop: 4, baseline: height - 4 } };
}

/** A leaf as large as the room it is given, or its own size where the room is unbounded. */
function filler(name: string, width: number, height: number): Leaf {
  return (room: Area) =>
    box(
      Number.isFinite(room.width) ? room.width : width,
      Number.isFinite(room.height) ? room.height : height,
      name,
    );
}

/**
 * cyrb53: a 53-bit hash of a string, so a snapshot holds one line per area instead of its whole
 * draft. Any change to the draft's JSON — a coordinate, a name, a key's order — changes it.
 */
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

/** The area's size, overflow, anchor and the hash of its draft, on one line. */
function frozen(room: Area, options: AreaOptions): string {
  const laid = areaIn(room, area(options));
  const anchor =
    laid.anchor === undefined ? 'none' : `${laid.anchor.capTop}/${laid.anchor.baseline}`;
  return `${laid.width}×${laid.height} overflow ${laid.overflow} anchor ${anchor} draft ${hashOf(
    JSON.stringify(laid.draft),
  )}`;
}

const FLOWS = ['column', 'row'] as const;
const ALIGNS = ['start', 'center', 'end', 'stretch'] as const;
const JUSTIFIES = ['start', 'center', 'end', 'space-between'] as const;
const SIZES = [
  { name: 'hug' },
  { name: 'fixed', width: 300, height: 200 },
  { name: 'fill', width: 'fill', height: 'fill' },
] as const satisfies readonly (Pick<AreaOptions, 'width' | 'height'> & { name: string })[];

const ROOM: Area = { width: 400, height: 600 };

function mixed(): AreaChild[] {
  return [
    box(40.3, 20.1, 'a'),
    worded(60, 30.7, 'b'),
    { item: filler('c', 25, 15), width: 'fill', height: 'fill' },
    undefined,
    { item: box(10, 10, 'd'), gapAbove: 3.3 },
  ];
}

describe('areas laid out before TYTO-914 keep their drafts', () => {
  it('every flow, align, justify and size mode', () => {
    const laid: Record<string, string> = {};
    for (const flow of FLOWS) {
      for (const align of ALIGNS) {
        for (const justify of JUSTIFIES) {
          for (const size of SIZES) {
            const { name: _name, ...sizes } = size;
            laid[`${flow} · align ${align} · justify ${justify} · ${size.name}`] = frozen(ROOM, {
              name: 'frozen',
              flow,
              align,
              justify,
              gap: 7.1,
              padding: [5, 6, 7, 8],
              ...sizes,
              children: mixed(),
            });
          }
        }
      }
    }
    expect(laid).toMatchSnapshot();
  });

  it('a column measured from the capitals', () => {
    expect(
      frozen(ROOM, {
        measureFrom: 'capitals',
        gap: 12,
        children: [worded(50, 30, 'a'), box(40, 20, 'b'), worded(70, 44.5, 'c')],
      }),
    ).toMatchSnapshot();
  });

  it('min, max and weights', () => {
    expect(
      frozen(ROOM, {
        flow: 'row',
        width: 'fill',
        gap: 10,
        children: [
          { item: filler('a', 0, 20), width: { fill: 1 }, min: 120 },
          { item: filler('b', 0, 20), width: { fill: 3 }, max: 90 },
          { item: filler('c', 0, 20), width: 'fill' },
          { item: box(300, 10, 'd'), max: 50 },
        ],
      }),
    ).toMatchSnapshot();
  });

  it('nested areas, floats, order and a collapsed child', () => {
    expect(
      frozen(ROOM, {
        name: 'outer',
        gap: 9,
        align: 'stretch',
        order: [{ name: 'second' }, { name: 'first' }],
        children: [
          area({
            name: 'first',
            flow: 'row',
            gap: 4,
            children: [box(30, 30, 'x'), box(20, 40, 'y')],
          }),
          area({ name: 'empty', children: [undefined, null, false] }),
          area({ name: 'second', padding: 6, children: [worded(80, 24, 'z')] }),
          { item: box(16, 16, 'badge'), float: { anchor: 'top-right', x: -4, y: 4 } },
          { item: box(10, 10, 'dot'), float: { anchor: 'center' } },
        ],
      }),
    ).toMatchSnapshot();
  });

  it('a box with every paint, and overflow past a bounded room', () => {
    expect(
      frozen(
        { width: 120, height: 50 },
        {
          name: 'boxed',
          padding: 10,
          radius: [4, 8, 12, 16],
          strokeAlign: 'center',
          box: { fill: solid('#c8a040'), stroke: solid('#202020'), shadow: color('#00000059') },
          children: [box(150, 30, 'wide'), box(40, 30, 'tall')],
        },
      ),
    ).toMatchSnapshot();
  });

  it('collapse never keeps an empty area', () => {
    expect(
      frozen(ROOM, { collapse: 'never', padding: 12, width: 100, children: [undefined] }),
    ).toMatchSnapshot();
  });
});
