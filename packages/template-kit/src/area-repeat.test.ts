import { isScene, parseScene } from '@tyto/core';
import type { GroupDraft, NodeDraft, RectDraft, TextDraft } from '@tyto/core/template';
import { frame, rect } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import {
  type AreaDescription,
  type AreaLayoutOptions,
  type Block,
  GUIDE_OUTLINE,
  area,
  areaIn,
  capText,
  plainRuns,
  repeat,
  sized,
} from './index.js';

import type { Frame, SceneNode } from '@tyto/core';

/**
 * What these tests hold (TYTO-915, ADR 0232's note): `repeat` stands for a child per item, named
 * `<area>.<index>` in a named area, in the items' order, absent and collapsing like any child; and
 * `areaIn(room, d, { guide: true })` draws each area's outline and name last, at its final box, at
 * every level of nesting, without changing a measured size — and nothing at all without it.
 */

const ROOM = { width: 400, height: Infinity };
const FACE = { family: 'neutral-sans', source: 'system' } as const;

function piece(width: number, height: number, name: string): Block {
  return sized(rect({ name, size: { w: width, h: height } }));
}

function words(text: string, width = 200): Block {
  return capText(
    plainRuns(text, { font: FACE, size: 30, weight: 700, color: '#101010' }),
    { width, height: Infinity },
    { size: 30, lineHeight: 1.25 },
  );
}

function childrenOf(draft: NodeDraft): readonly NodeDraft[] {
  expect(draft.kind).toBe('group');
  return (draft as GroupDraft).children;
}

function tops(draft: NodeDraft): number[] {
  return childrenOf(draft).map((child) => child.transform.y);
}

const FACTS = [
  { name: 'first', height: 40 },
  { name: 'second', height: 20 },
  { name: 'third', height: 30 },
] as const;

/** A column of one card per fact, each card an unnamed area holding the fact's piece. */
function list(
  facts: readonly { readonly name: string; readonly height: number }[],
  name: string | null = 'facts',
): AreaDescription {
  return area({
    ...(name === null ? {} : { name }),
    gap: 10,
    children: [repeat(facts, (fact) => area({ children: [piece(100, fact.height, fact.name)] }))],
  });
}

describe('repeat', () => {
  it('many items: one child per item, in the items’ order, each named <area>.<index>', () => {
    const laid = areaIn(ROOM, list(FACTS));
    const cards = childrenOf(laid.draft);
    expect(cards.map((card) => card.name)).toEqual(['facts.0', 'facts.1', 'facts.2']);
    expect(cards.map((card) => childrenOf(card)[0]?.name)).toEqual(['first', 'second', 'third']);
    expect(tops(laid.draft)).toEqual([0, 50, 80]);
    expect(laid.height).toBe(110);
  });

  it('one item lays out as the same child written by hand', () => {
    const repeated = areaIn(ROOM, list([FACTS[0]]));
    const written = areaIn(
      ROOM,
      area({
        name: 'facts',
        gap: 10,
        children: [area({ name: 'facts.0', children: [piece(100, 40, 'first')] })],
      }),
    );
    expect(repeated).toEqual(written);
  });

  it('zero items: the area collapses, and takes no room and no gap in its parent', () => {
    expect(areaIn(ROOM, list([]))).toEqual({
      width: 0,
      height: 0,
      draft: emptyDraft('facts'),
      overflow: 0,
    });
    const parent = areaIn(
      ROOM,
      area({ gap: 7, children: [piece(50, 10, 'above'), list([]), piece(50, 10, 'below')] }),
    );
    expect(tops(parent.draft)).toEqual([0, 17]);
    expect(parent.height).toBe(27);
  });

  it('an item make() answers nothing for is absent: no room, no gap, the others keep their index', () => {
    const laid = areaIn(
      ROOM,
      area({
        name: 'facts',
        gap: 10,
        children: [
          repeat(FACTS, (fact, index) =>
            index === 1
              ? undefined
              : { item: area({ children: [piece(100, fact.height, fact.name)] }) },
          ),
        ],
      }),
    );
    expect(childrenOf(laid.draft).map((card) => card.name)).toEqual(['facts.0', 'facts.2']);
    expect(tops(laid.draft)).toEqual([0, 50]);
  });

  it('the brief’s order names a repeated child by <area>.<index>, among the area’s other children', () => {
    const laid = areaIn(
      ROOM,
      area({
        name: 'facts',
        order: [{ name: 'facts.2' }, { name: 'facts.0' }],
        children: [
          piece(10, 5, 'title'),
          repeat(FACTS, (fact) => area({ children: [piece(100, fact.height, fact.name)] })),
        ],
      }),
    );
    // The two named take the places of the two written, in the brief's order; the rest stay.
    expect(childrenOf(laid.draft).map((child) => child.name)).toEqual([
      'title',
      'facts.2',
      'facts.1',
      'facts.0',
    ]);
  });

  it('a child area that names itself keeps its name; its slot is still <area>.<index>', () => {
    const laid = areaIn(
      ROOM,
      area({
        name: 'facts',
        order: [{ name: 'facts.1' }, { name: 'facts.0' }],
        children: [
          repeat(['a', 'b'], (letter) =>
            area({ name: `own-${letter}`, children: [piece(10, 10, letter)] }),
          ),
        ],
      }),
    );
    expect(childrenOf(laid.draft).map((child) => child.name)).toEqual(['own-b', 'own-a']);
  });

  it('in an unnamed area the items keep positional names, and every id in the scene is unique', () => {
    const named = areaIn(ROOM, list(FACTS));
    const unnamed = areaIn(ROOM, list(FACTS, null));
    expect(childrenOf(unnamed.draft).map((card) => card.name)).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
    // An order cannot reach them: there is no name to write.
    const ordered = areaIn(
      ROOM,
      area({
        order: [{ name: 'facts.2' }],
        children: [
          repeat(FACTS, (fact) => area({ children: [piece(100, fact.height, fact.name)] })),
        ],
      }),
    );
    expect(tops(ordered.draft)).toEqual([0, 40, 60]);

    const { scene, frame: built } = sceneOf([named.draft, unnamed.draft]);
    const all = ids(built.children);
    expect(new Set(all).size).toBe(all.length);
    expect(all).toHaveLength(2 * (1 + 3 * 2));
    const parsed = parseScene(scene);
    expect(parsed.ok ? [] : parsed.error).toEqual([]);
    expect(isScene(scene)).toBe(true);
  });

  it('repeats in a row and in a grid as in a column', () => {
    const row = areaIn(
      ROOM,
      area({
        name: 'row',
        flow: 'row',
        gap: 5,
        children: [repeat([30, 20], (w) => piece(w, 10, `w${w}`))],
      }),
    );
    expect(childrenOf(row.draft).map((child) => child.transform.x)).toEqual([0, 35]);
    const grid = areaIn(
      ROOM,
      area({
        name: 'grid',
        flow: 'grid',
        columns: 2,
        gap: 0,
        children: [
          repeat([1, 2, 3], (n) => area({ height: 10, children: [piece(1, 1, `n${n}`)] })),
        ],
      }),
    );
    expect(
      childrenOf(grid.draft).map((child) => [child.name, child.transform.x, child.transform.y]),
    ).toEqual([
      ['grid.0', 0, 0],
      ['grid.1', 200, 0],
      ['grid.2', 0, 10],
    ]);
  });
});

/* -------------------------------------------------------------------- the guide -- */

const GUIDE: AreaLayoutOptions = { guide: true };

/** The outline an area drew: a rect named `<name>-outline` at the area's size. */
function outlineOf(draft: NodeDraft, name: string): RectDraft {
  const found = childrenOf(draft).find((child) => child.name === `${name}-outline`);
  expect(found?.kind).toBe('rect');
  return found as RectDraft;
}

function labelOf(draft: NodeDraft, name: string): TextDraft | undefined {
  return childrenOf(draft).find((child) => child.name === `${name}-label`) as TextDraft | undefined;
}

/** An outer column with a title, a filling inner row of two, and a float. */
function nested(): AreaDescription {
  return area({
    name: 'outer',
    width: 300,
    height: 200,
    padding: 10,
    gap: 8,
    children: [
      words('Title'),
      {
        item: area({
          name: 'inner',
          flow: 'row',
          gap: 4,
          children: [piece(40, 30, 'a'), area({ name: 'deep', children: [piece(20, 20, 'b')] })],
        }),
        height: 'fill',
      },
      { item: piece(12, 12, 'seal'), float: { anchor: 'top-right' } },
    ],
  });
}

describe('guide outline', () => {
  it('off, the draft is the one laid out without options', () => {
    expect(areaIn(ROOM, nested(), {})).toEqual(areaIn(ROOM, nested()));
    expect(areaIn(ROOM, nested(), { guide: false })).toEqual(areaIn(ROOM, nested()));
    expect(areaIn(ROOM, list(FACTS), {})).toEqual(areaIn(ROOM, list(FACTS)));
  });

  it('never changes a measured size, an anchor or an overflow', () => {
    const cases: AreaDescription[] = [
      nested(),
      list(FACTS),
      area({ name: 'tight', height: 20, children: [piece(10, 50, 'tall')] }),
      area({ name: 'hug', children: [words('One'), words('Two')] }),
      area({
        name: 'grid',
        flow: 'grid',
        columns: 3,
        children: [repeat([1, 2, 3, 4], (n) => words(`${n}`, 100))],
      }),
    ];
    for (const description of cases) {
      const plain = areaIn(ROOM, description);
      const guided = areaIn(ROOM, description, GUIDE);
      const { draft: _plainDraft, ...plainMeasure } = plain;
      const { draft: _guidedDraft, ...guidedMeasure } = guided;
      expect(guidedMeasure).toEqual(plainMeasure);
    }
  });

  it('outlines every area at its final box, at each level of nesting', () => {
    const laid = areaIn(ROOM, nested(), GUIDE);
    const outer = outlineOf(laid.draft, 'outer');
    expect(outer.size).toEqual({ w: 300, h: 200 });
    expect({ x: outer.transform.x, y: outer.transform.y }).toEqual({ x: 0, y: 0 });
    expect(outer.fill).toBeUndefined();
    expect(outer.stroke).toEqual({
      paint: { kind: 'solid', color: { r: 255, g: 0, b: 170, a: 1 } },
      width: 2,
      align: 'inside',
    });

    const innerGroup = childrenOf(laid.draft).find((child) => child.name === 'inner')!;
    const plainInner = childrenOf(areaIn(ROOM, nested()).draft).find((c) => c.name === 'inner')!;
    // Placed where the plain layout put it, and outlined at the size it was given there.
    expect(innerGroup.transform).toEqual(plainInner.transform);
    const inner = outlineOf(innerGroup, 'inner');
    expect(inner.size.w).toBe(40 + 4 + 20); // it hugs across: the outer column aligns at the start
    expect(inner.size.h).toBeGreaterThan(30);

    const deepGroup = childrenOf(innerGroup).find((child) => child.name === 'deep')!;
    expect(outlineOf(deepGroup, 'deep').size).toEqual({ w: 20, h: 20 });
  });

  it('draws last in the area’s group, over the flow and the floats', () => {
    const laid = areaIn(ROOM, nested(), GUIDE);
    const names = childrenOf(laid.draft).map((child) => child.name);
    expect(names.slice(-2)).toEqual(['outer-outline', 'outer-label']);
    expect(names.indexOf('seal')).toBe(names.length - 3);
  });

  it('labels the area with its name, in the first face its own drafts use', () => {
    const laid = areaIn(ROOM, nested(), GUIDE);
    const label = labelOf(laid.draft, 'outer')!;
    expect(label.kind).toBe('text');
    const run = label.runs[0]!;
    expect(run.kind === 'text' ? [run.text, run.font, run.weight, run.size] : run).toEqual([
      'outer',
      FACE,
      700,
      GUIDE_OUTLINE.labelSize,
    ]);
    expect({ x: label.transform.x, y: label.transform.y }).toEqual({ x: 4, y: 4 });
    expect(label.box.w).toBe(300 - 8);
    // An area with no words of its own has the outline alone.
    const innerGroup = childrenOf(laid.draft).find((child) => child.name === 'inner')!;
    expect(labelOf(innerGroup, 'inner')).toBeUndefined();
  });

  it('labels a repeated card <area>.<index>, and an unnamed area “area”', () => {
    const cards = (name: string | undefined): AreaDescription =>
      area({
        ...(name === undefined ? {} : { name }),
        children: [repeat(['A', 'B'], (letter) => area({ children: [words(letter)] }))],
      });
    const named = areaIn(ROOM, cards('facts'), GUIDE);
    const [first, second] = childrenOf(named.draft);
    expect(labelOf(first!, 'facts.0')?.runs[0]).toMatchObject({ text: 'facts.0' });
    expect(labelOf(second!, 'facts.1')?.runs[0]).toMatchObject({ text: 'facts.1' });
    const unnamed = areaIn(ROOM, cards(undefined), GUIDE);
    expect(labelOf(unnamed.draft, 'area')?.runs[0]).toMatchObject({ text: 'area' });
  });

  it('a wider box takes a wider stroke, floored at 2', () => {
    expect(GUIDE_OUTLINE.width(1080, 1920)).toBe(9);
    expect(GUIDE_OUTLINE.width(10, 10)).toBe(2);
    const laid = areaIn(
      { width: 1080, height: 1920 },
      area({ name: 'page', width: 'fill', height: 'fill', collapse: 'never', children: [] }),
      GUIDE,
    );
    expect(outlineOf(laid.draft, 'page').stroke?.width).toBe(9);
  });

  it('a collapsed area draws no outline', () => {
    const laid = areaIn(
      ROOM,
      area({ name: 'outer', children: [list([]), piece(10, 10, 'x')] }),
      GUIDE,
    );
    const names = childrenOf(laid.draft).map((child) => child.name);
    expect(names).toEqual(['x', 'outer-outline']);
    expect(areaIn(ROOM, list([]), GUIDE).draft).toEqual(emptyDraft('facts'));
  });

  it('a guided frame is a valid scene with unique ids', () => {
    const { scene, frame: built } = sceneOf([areaIn(ROOM, nested(), GUIDE).draft]);
    const all = ids(built.children);
    expect(new Set(all).size).toBe(all.length);
    const parsed = parseScene(scene);
    expect(parsed.ok ? [] : parsed.error).toEqual([]);
  });
});

/* ------------------------------------------------------------------- the helpers -- */

/** The empty group an area with nothing in it answers at the top. */
function emptyDraft(name: string): NodeDraft {
  return areaIn(ROOM, area({ name, children: [] })).draft;
}

function sceneOf(children: readonly NodeDraft[]): { scene: unknown; frame: Frame } {
  const built = frame({ format: 'grid', size: { w: 400, h: 400 }, children });
  return {
    scene: { version: 1, fonts: [FACE], artworks: [{ id: 'slide-1', frames: [built] }] },
    frame: built,
  };
}

function ids(nodes: readonly SceneNode[]): string[] {
  return nodes.flatMap((node) => [node.id, ...(node.kind === 'group' ? ids(node.children) : [])]);
}
