import { isScene, parseScene } from '@tyto/core';
import type { GroupDraft, NodeDraft, RectDraft } from '@tyto/core/template';
import { color, frame, rect, solid } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import {
  AREA_PARAMETERS,
  type AreaBox,
  type AreaOptions,
  type Block,
  area,
  areaIn,
  clampedRadii,
  parameterValues,
  sized,
} from './index.js';

import type { Frame, SceneNode } from '@tyto/core';

/**
 * What these tests hold (TYTO-913, ADR 0232 decision 5): the box an area draws — its fill,
 * outline, corners and shadow — at the area's final size, under the flow and the floats, and
 * nothing at all when no paint is given.
 */

const ROOM = { width: 400, height: Infinity };
const FILL = solid('#c8a040');
const LINE = solid('#202020');
const SHADE = color('#00000059');

function piece(width: number, height: number, name: string): Block {
  return sized(rect({ name, size: { w: width, h: height } }));
}

function childrenOf(draft: NodeDraft): readonly NodeDraft[] {
  expect(draft.kind).toBe('group');
  return (draft as GroupDraft).children;
}

/** The box an area drew: its group's first child, which must be a rect named for the area. */
function boxDrawn(draft: NodeDraft, name = 'area-box'): RectDraft {
  const first = childrenOf(draft)[0];
  expect(first?.kind).toBe('rect');
  expect(first?.name).toBe(name);
  return first as RectDraft;
}

/** A padded column of two pieces with the given box options, laid out in `ROOM`. */
function boxed(options: Partial<AreaOptions> = {}): ReturnType<typeof areaIn> {
  return areaIn(
    ROOM,
    area({
      padding: [10, 20, 30, 40],
      gap: 5,
      children: [piece(100, 50, 'first'), piece(80, 20, 'second')],
      ...options,
    }),
  );
}

describe('an area without a box', () => {
  it('draws only its children, as TYTO-912 did', () => {
    const laid = boxed();
    expect(childrenOf(laid.draft).map((child) => child.name)).toEqual(['first', 'second']);
  });

  it('box numbers with no paint draw nothing: the draft is the one with no box option', () => {
    const plain = boxed();
    const numbersOnly = boxed({
      radius: [30, 30, 6, 6],
      strokeWidth: 4,
      strokeAlign: 'outside',
      shadowY: 12,
      shadowBlur: 20,
      box: {},
    });
    expect(JSON.stringify(numbersOnly.draft)).toBe(JSON.stringify(plain.draft));
    expect(numbersOnly.width).toBe(plain.width);
    expect(numbersOnly.height).toBe(plain.height);
  });

  it('a description without a box carries no box key', () => {
    expect('box' in area({ children: [] })).toBe(false);
  });
});

describe('the box', () => {
  it('fill: one rect at the area’s final size, first in its group, under the children', () => {
    const laid = boxed({ box: { fill: FILL } });
    const drawn = boxDrawn(laid.draft);
    // 40 + 100 + 20 across; 10 + 50 + 5 + 20 + 30 down.
    expect({ width: laid.width, height: laid.height }).toEqual({ width: 160, height: 115 });
    expect(drawn.size).toEqual({ w: 160, h: 115 });
    expect({ x: drawn.transform.x, y: drawn.transform.y }).toEqual({ x: 0, y: 0 });
    expect(drawn.fill).toEqual(FILL);
    expect(drawn.radius).toEqual([0, 0, 0, 0]);
    expect('stroke' in drawn).toBe(false);
    expect(drawn.effects).toEqual([]);
    expect(childrenOf(laid.draft).map((child) => child.name)).toEqual([
      'area-box',
      'first',
      'second',
    ]);
  });

  it('takes the area’s name, and follows the size the area was given, not its content', () => {
    const laid = areaIn(
      { width: 300, height: 200 },
      area({
        name: 'band',
        width: 'fill',
        height: 'fill',
        box: { fill: FILL },
        children: [piece(10, 10, 'dot')],
      }),
    );
    expect(boxDrawn(laid.draft, 'band-box').size).toEqual({ w: 300, h: 200 });
  });

  it.each([
    ['top-left', [12, 0, 0, 0]],
    ['top-right', [0, 12, 0, 0]],
    ['bottom-right', [0, 0, 12, 0]],
    ['bottom-left', [0, 0, 0, 12]],
  ] as const)('radius: the %s corner alone', (_corner, radius) => {
    const drawn = boxDrawn(boxed({ radius, box: { fill: FILL } }).draft);
    expect(drawn.radius).toEqual(radius);
  });

  it('radius: one number for all four corners, and the four parameters it becomes', () => {
    const described = area({ radius: 18, children: [] });
    expect(described.parameters).toMatchObject({
      radiusTopLeft: 18,
      radiusTopRight: 18,
      radiusBottomRight: 18,
      radiusBottomLeft: 18,
    });
    expect(boxDrawn(boxed({ radius: 18, box: { fill: FILL } }).draft).radius).toEqual([
      18, 18, 18, 18,
    ]);
  });

  it('radius: corners larger than half the height are scaled down together, as CSS does', () => {
    // A 400 × 40 band asked for 30 on every corner: each side of 40 holds 60 of radius, so every
    // corner is scaled by 40 / 60.
    const laid = areaIn(
      { width: 400, height: 40 },
      area({
        width: 'fill',
        height: 'fill',
        collapse: 'never',
        radius: 30,
        box: { fill: FILL },
        children: [],
      }),
    );
    expect(boxDrawn(laid.draft).radius).toEqual([20, 20, 20, 20]);
  });

  it('stroke: the paint with the area’s width and side, inside by default', () => {
    const inside = boxDrawn(boxed({ box: { stroke: LINE } }).draft);
    expect(inside.stroke).toEqual({ paint: LINE, width: 1, align: 'inside' });
    expect('fill' in inside).toBe(false);
    const outside = boxDrawn(
      boxed({ strokeWidth: 3, strokeAlign: 'outside', box: { stroke: LINE } }).draft,
    );
    expect(outside.stroke).toEqual({ paint: LINE, width: 3, align: 'outside' });
  });

  it('shadow: the colour with paddedCard’s offset and blur by default, or the area’s own', () => {
    const plain = boxDrawn(boxed({ box: { fill: FILL, shadow: SHADE } }).draft);
    expect(plain.effects).toEqual([
      { kind: 'shadow', x: 0, y: 4, blur: 8, spread: 0, color: SHADE },
    ]);
    const own = boxDrawn(
      boxed({
        shadowX: 2,
        shadowY: 6,
        shadowBlur: 12,
        shadowSpread: -1,
        box: { fill: FILL, shadow: SHADE },
      }).draft,
    );
    expect(own.effects).toEqual([
      { kind: 'shadow', x: 2, y: 6, blur: 12, spread: -1, color: SHADE },
    ]);
  });

  it('goes under the floats as well as the flow', () => {
    const laid = areaIn(
      ROOM,
      area({
        box: { fill: FILL },
        children: [
          { item: piece(20, 20, 'seal'), float: { anchor: 'top-right' } },
          piece(100, 50, 'body'),
        ],
      }),
    );
    expect(childrenOf(laid.draft).map((child) => child.name)).toEqual(['area-box', 'body', 'seal']);
  });

  it('an area that collapses draws no box; one that never collapses draws it at its padding', () => {
    const empty = (collapse: 'when-empty' | 'never'): ReturnType<typeof areaIn> =>
      areaIn(ROOM, area({ collapse, padding: 8, box: { fill: FILL }, children: [undefined] }));
    expect(childrenOf(empty('when-empty').draft)).toEqual([]);
    expect(boxDrawn(empty('never').draft).size).toEqual({ w: 16, h: 16 });
  });

  it('a nested area draws its own box inside its parent’s', () => {
    const laid = areaIn(
      ROOM,
      area({
        name: 'outer',
        padding: 10,
        box: { fill: FILL },
        children: [area({ name: 'inner', box: { fill: LINE }, children: [piece(50, 50, 'core')] })],
      }),
    );
    const [outerBox, inner] = childrenOf(laid.draft);
    expect(outerBox?.name).toBe('outer-box');
    expect(boxDrawn(inner!, 'inner-box').size).toEqual({ w: 50, h: 50 });
    expect({ x: inner!.transform.x, y: inner!.transform.y }).toEqual({ x: 10, y: 10 });
  });
});

describe('in a scene', () => {
  function sceneOf(children: readonly NodeDraft[]): { scene: unknown; frame: Frame } {
    const built = frame({ format: 'grid', size: { w: 400, h: 400 }, children });
    return { scene: { version: 1, artworks: [{ id: 'slide-1', frames: [built] }] }, frame: built };
  }

  function ids(nodes: readonly SceneNode[]): string[] {
    return nodes.flatMap((node) => [node.id, ...(node.kind === 'group' ? ids(node.children) : [])]);
  }

  it('two unnamed boxed areas in one frame get distinct ids, and the scene is valid', () => {
    const box: AreaBox = { fill: FILL, stroke: LINE, shadow: SHADE };
    const one = areaIn(ROOM, area({ radius: [30, 30, 6, 6], box, children: [piece(10, 10, 'a')] }));
    const two = areaIn(ROOM, area({ radius: 4, box, children: [piece(10, 10, 'b')] }));
    const { scene, frame: built } = sceneOf([one.draft, two.draft]);
    const all = ids(built.children);
    expect(new Set(all).size).toBe(all.length);
    expect(all).toEqual(['grid.0', 'grid.0.0', 'grid.0.1', 'grid.1', 'grid.1.0', 'grid.1.1']);
    const parsed = parseScene(scene);
    expect(parsed.ok ? [] : parsed.error).toEqual([]);
    expect(isScene(scene)).toBe(true);
  });
});

describe('clampedRadii', () => {
  it('leaves corners that fit', () => {
    expect(clampedRadii([10, 20, 5, 0], 100, 40)).toEqual([10, 20, 5, 0]);
  });

  it('scales every corner by the tightest side', () => {
    // Left side: 30 + 30 on a height of 40 → 2/3; the top fits, so the left side decides.
    expect(clampedRadii([30, 0, 0, 30], 400, 40)).toEqual([20, 0, 0, 20]);
  });
});

describe('AREA_PARAMETERS', () => {
  it('declares the box numbers with no box by default: square corners, paddedCard’s shadow', () => {
    expect(parameterValues(AREA_PARAMETERS, {})).toMatchObject({
      radiusTopLeft: 0,
      radiusTopRight: 0,
      radiusBottomRight: 0,
      radiusBottomLeft: 0,
      strokeWidth: 1,
      strokeAlign: 'inside',
      shadowX: 0,
      shadowY: 4,
      shadowBlur: 8,
      shadowSpread: 0,
    });
  });
});
