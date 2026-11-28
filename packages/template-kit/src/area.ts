import type { GroupDraft, NodeDraft, RectDraft } from '@tyto/core/template';
import { group, rect, text } from '@tyto/core/template';

import type { Anchor, Block, Padding } from './blocks.js';
import { columnOrder } from './order.js';
import { type Area, type ParameterSchema, type ValuesOf, parameterValues } from './parameters.js';

import type { Color, Paint, TextSpan } from '@tyto/core';

/**
 * The layout area (TYTO-912, ADR 0232): one piece that groups children, sets the gaps, the
 * order and the flow between them, sizes each one fixed, by its content or by the room left,
 * floats some above the flow, and nests in itself.
 *
 * ## Why a description and not a block
 *
 * Every other arrangement of the kit receives its children already built, so a child is
 * measured before its parent knows how much room it gets. An area holds its children unbuilt
 * and becomes a {@link Block} only when {@link areaIn} offers it room: it measures the children
 * whose size does not depend on the room, splits what is left among the ones that fill, and only
 * then builds each child with its final room. A nested area repeats this inside the room it was
 * given. That is also the shape of a node in the editor ADR 0224 anticipates: parameters a panel
 * can read, and inputs wired to other nodes.
 *
 * ## The seams left for the cards after this one
 *
 * The draft is a group of the flow's children followed by the floats; the box the area draws
 * (TYTO-913, {@link AreaBox}) goes first, under both. `flow` is the one place a grid or a wrapping row enters
 * (TYTO-914), and {@link repeat} puts a child per brief item among the children (TYTO-915). Laid
 * out with `{ guide: true }`, each area draws its outline and its name last, over everything.
 */

/* ----------------------------------------------------------------- the helpers -- */

/** A block's anchor, or its box's own edges when it has none (ADR 0230 decision 2). */
export function anchorOf(item: Block): Anchor {
  return item.anchor ?? { capTop: 0, baseline: item.height };
}

/**
 * Where a block's first line sits on its baseline (TYTO-914): its anchor's `firstBaseline`, its
 * only baseline when the anchor gives no first one, or its foot when it has no words — as CSS
 * synthesises a baseline from a box's bottom edge.
 */
export function firstBaselineOf(item: Block): number {
  const anchor = anchorOf(item);
  return anchor.firstBaseline ?? anchor.baseline;
}

/**
 * The anchor of an arrangement: its first child's capitals and its last child's baseline, each
 * moved by where the arrangement put it. Absent when no child has words, so a block of shapes
 * reads exactly as it did before anchors existed.
 */
function anchorAcross(
  items: readonly Block[],
  offsets: readonly number[],
): { readonly anchor?: Anchor } {
  const first = items[0];
  const last = items[items.length - 1];
  if (first === undefined || last === undefined) return {};
  if (!items.some((item) => item.anchor !== undefined)) return {};
  return {
    anchor: {
      capTop: offsets[0]! + anchorOf(first).capTop,
      baseline: offsets[items.length - 1]! + anchorOf(last).baseline,
      firstBaseline: offsets[0]! + firstBaselineOf(first),
    },
  };
}

/**
 * The same draft, moved.
 *
 * Returns `NodeDraft` rather than the caller's narrower type: a block holds the union
 * anyway, and preserving the member would cost a cast for a precision nothing here uses.
 */
export function shifted(draft: NodeDraft, dx: number, dy: number): NodeDraft {
  const transform = {
    ...draft.transform,
    x: draft.transform.x + dx,
    y: draft.transform.y + dy,
  };
  switch (draft.kind) {
    case 'group':
      return { ...draft, transform };
    case 'rect':
      return { ...draft, transform };
    case 'text':
      return { ...draft, transform };
    case 'image':
      return { ...draft, transform };
    case 'vector':
      return { ...draft, transform };
  }
}

/** Where a child of `size` starts in `room` on the cross axis; `stretch` places at the start. */
export function offsetFor(
  align: 'start' | 'center' | 'end' | 'stretch',
  room: number,
  size: number,
): number {
  switch (align) {
    case 'start':
    case 'stretch':
      return 0;
    case 'center':
      return (room - size) / 2;
    case 'end':
      return room - size;
  }
}

export function groupOf(children: readonly NodeDraft[], name: string | undefined): GroupDraft {
  return group({ children, ...(name === undefined ? {} : { name }) });
}

/** How far a size runs past a bounded room; 0 for an unbounded one. */
export function overrun(size: number, room: number): number {
  return Number.isFinite(room) ? Math.max(0, size - room) : 0;
}

/* ------------------------------------------------------------------ the schema -- */

const SIZE_MODES = ['auto', 'hug', 'fill', 'fixed'] as const;

/**
 * The area's own numbers and words (ADR 0224 decision 2, ADR 0232). Its size is here so a node
 * panel can show it; a child's size in its parent is the child's own (an area's) or its slot's.
 */
export const AREA_PARAMETERS = {
  flow: {
    kind: 'choice',
    default: 'column',
    choices: ['column', 'row', 'grid'],
    description:
      'The direction the children follow: down a column, along a row, or into the cells of a ' +
      'grid, row by row (TYTO-914).',
  },
  gap: {
    kind: 'length',
    default: 0,
    description:
      'Space between neighbours, in px, and between the columns of a grid; a child may state ' +
      'its own gap above (or before) it.',
  },
  crossGap: {
    kind: 'length',
    default: 0,
    description:
      'Space between the lines of a wrapping row and between the rows of a grid, in px; ' +
      '`area()` sets it to `gap` when only `gap` is given (TYTO-914).',
  },
  wrap: {
    kind: 'choice',
    default: 'nowrap',
    choices: ['nowrap', 'wrap'],
    description:
      'Whether a row breaks: a child that would run past the line goes to the next line, the ' +
      'lines `crossGap` apart. A `fill` width acts as hug in a wrapping row, since no line has a ' +
      'room left to share. A column does not wrap (TYTO-914).',
  },
  columns: {
    kind: 'ratio',
    default: 0,
    min: 0,
    description:
      "A grid's number of columns; 0 takes as many `columnMin` wide as fit, or one (TYTO-914).",
  },
  columnMin: {
    kind: 'length',
    default: 0,
    min: 0,
    description:
      "The narrowest a grid's column gets, in px, when `columns` is 0: the grid takes as many " +
      'as fit and widens them to fill its width.',
  },
  measureFrom: {
    kind: 'choice',
    default: 'box',
    choices: ['box', 'capitals'],
    description:
      "Where a gap in a column runs from: one box's foot to the next one's top, or one block's " +
      "last baseline to the next one's first capitals (ADR 0230 decision 2). A row reads boxes.",
  },
  justify: {
    kind: 'choice',
    default: 'start',
    choices: ['start', 'center', 'end', 'space-between'],
    description: 'Where the children sit along the flow when the area is larger than they are.',
  },
  align: {
    kind: 'choice',
    default: 'start',
    choices: ['start', 'center', 'end', 'stretch', 'baseline'],
    description:
      'Where a child sits across the flow; stretch gives a child with no size of its own the ' +
      "area's whole width (in a column) or height (in a row, or its line's); baseline puts the " +
      "first lines' baselines of a row, a line or a grid row on one line, and is start in a " +
      'column (TYTO-914).',
  },
  paddingTop: { kind: 'length', default: 0, description: 'Room inside the area, above, in px.' },
  paddingRight: { kind: 'length', default: 0, description: 'Room inside, on the right, in px.' },
  paddingBottom: { kind: 'length', default: 0, description: 'Room inside, below, in px.' },
  paddingLeft: { kind: 'length', default: 0, description: 'Room inside, on the left, in px.' },
  widthMode: {
    kind: 'choice',
    default: 'auto',
    choices: SIZE_MODES,
    description:
      'How wide the area is: by its content (hug), the room it is offered (fill), `width` ' +
      '(fixed), or auto: hug, or fill when its parent stretches it.',
  },
  width: { kind: 'length', default: 0, min: 0, description: 'The width when fixed, in px.' },
  widthWeight: {
    kind: 'ratio',
    default: 1,
    min: 0,
    description: "The area's share of the room left in a row, against its neighbours that fill.",
  },
  heightMode: {
    kind: 'choice',
    default: 'auto',
    choices: SIZE_MODES,
    description: 'How tall the area is, as `widthMode` says it for the width.',
  },
  height: { kind: 'length', default: 0, min: 0, description: 'The height when fixed, in px.' },
  heightWeight: {
    kind: 'ratio',
    default: 1,
    min: 0,
    description: "The area's share of the room left in a column, against its neighbours.",
  },
  minWidth: {
    kind: 'length',
    default: 0,
    min: 0,
    description: 'The narrowest it gets; 0 is none.',
  },
  maxWidth: {
    kind: 'length',
    default: Infinity,
    min: 0,
    description: 'The widest it gets, in px.',
  },
  minHeight: {
    kind: 'length',
    default: 0,
    min: 0,
    description: 'The shortest it gets; 0 is none.',
  },
  maxHeight: {
    kind: 'length',
    default: Infinity,
    min: 0,
    description: 'The tallest it gets, in px.',
  },
  collapse: {
    kind: 'choice',
    default: 'when-empty',
    choices: ['when-empty', 'never'],
    description:
      'Whether an area with no child in its flow takes no room and no gap in its parent.',
  },
  radiusTopLeft: {
    kind: 'length',
    default: 0,
    min: 0,
    description: "The box's top-left corner, in px (TYTO-913).",
  },
  radiusTopRight: {
    kind: 'length',
    default: 0,
    min: 0,
    description: "The box's top-right corner, in px.",
  },
  radiusBottomRight: {
    kind: 'length',
    default: 0,
    min: 0,
    description: "The box's bottom-right corner, in px.",
  },
  radiusBottomLeft: {
    kind: 'length',
    default: 0,
    min: 0,
    description: "The box's bottom-left corner, in px.",
  },
  strokeWidth: {
    kind: 'length',
    default: 1,
    min: 0,
    description: "The box's outline width, in px, when the box has a stroke paint.",
  },
  strokeAlign: {
    kind: 'choice',
    default: 'inside',
    choices: ['inside', 'center', 'outside'],
    description: "Where the outline runs on the box's edge; inside keeps it within the area.",
  },
  shadowX: { kind: 'length', default: 0, description: "The shadow's offset to the right, in px." },
  shadowY: { kind: 'length', default: 4, description: "The shadow's offset down, in px." },
  shadowBlur: {
    kind: 'length',
    default: 8,
    min: 0,
    description: "The shadow's blur, a standard deviation in px.",
  },
  shadowSpread: {
    kind: 'length',
    default: 0,
    description: 'How much wider than the box the shadow is on every side, in px.',
  },
} as const satisfies ParameterSchema;

export type AreaParameters = ValuesOf<typeof AREA_PARAMETERS>;

/* ------------------------------------------------------------------- the types -- */

/**
 * A size: a number of px, `'hug'` (the content's), `'fill'` (the room left, weight 1),
 * `{ fill: weight }`, or `'auto'` (hug, or fill when the parent stretches it).
 */
export type AreaSize = number | 'auto' | 'hug' | 'fill' | { readonly fill: number };

/** A point of the parent's box a floating child is held to. */
export type FloatAnchor =
  | 'top-left'
  | 'top'
  | 'top-right'
  | 'left'
  | 'center'
  | 'right'
  | 'bottom-left'
  | 'bottom'
  | 'bottom-right';

/** A child out of the flow: held to a point of its parent's box, moved by `x` and `y`. */
export interface Float {
  readonly anchor: FloatAnchor;
  readonly x?: number;
  readonly y?: number;
}

/**
 * A child built from the room it is given: any kit piece that takes an area, wrapped as
 * `(room) => capTextIn(room, …)`. Answering `undefined` makes it absent: no room, no gap.
 */
export type Leaf = (room: Area) => Block | undefined;

export type AreaItem = AreaDescription | Leaf | Block;

/**
 * A child with what its parent needs to know about it. Today's `StackItem` (`{ item, gapAbove }`)
 * is one. An absent `item` is an optional child the brief left out.
 */
export interface AreaSlot {
  readonly item: AreaItem | undefined | null | false;
  /** The name `order` reads; an area child's own name otherwise. */
  readonly name?: string;
  readonly width?: AreaSize;
  readonly height?: AreaSize;
  /** The least room along the flow; 0 is none. */
  readonly min?: number;
  /** The most room along the flow. */
  readonly max?: number;
  /** This child's gap above (or before) it, instead of the area's. */
  readonly gapAbove?: number;
  /** Out of the flow, held to a point of the area's box and drawn above the flow. */
  readonly float?: Float;
  /** The columns this child takes in a grid; more than the grid has is cut to them. */
  readonly span?: number;
}

/** One child {@link repeat} made: an item, a slot around one, or nothing. */
export type RepeatedChild = AreaItem | AreaSlot | undefined | null | false;

/**
 * A child per item of a list (TYTO-915): what {@link repeat} returns, written among an area's
 * children. Plain data, like the area: the children are made when it is written.
 */
export interface AreaRepeat {
  readonly kind: 'repeat';
  readonly children: readonly RepeatedChild[];
}

/**
 * A child as written: an item, a slot around one, nothing (an absent optional child), or a
 * {@link repeat} that stands for a child per item.
 */
export type AreaChild = RepeatedChild | AreaRepeat;

/**
 * The paints of the box an area draws behind its children (TYTO-913): its fill, its outline's
 * paint and its shadow's colour. Geometry in, colour out: the numbers — the corners, the
 * outline's width and side, the shadow's offset, blur and spread — are the area's parameters,
 * and the paints are the template's, so they stay out of the schema (ADR 0224 decision 2 has no
 * paint kind).
 *
 * The box is drawn only when at least one paint is given. Radius, stroke and shadow numbers
 * with no paint draw nothing and emit no diagnostic: a default is not a request for a box. The
 * stroke numbers take effect with `stroke`, the shadow numbers with `shadow`.
 */
export interface AreaBox {
  readonly fill?: Paint;
  readonly stroke?: Paint;
  readonly shadow?: Color;
}

/** Four corners in CSS order: top-left, top-right, bottom-right, bottom-left. */
export type Radius = number | readonly [number, number, number, number];

/** An area not yet laid out: what {@link area} returns and {@link areaIn} lays out. */
export interface AreaDescription {
  readonly kind: 'area';
  readonly name?: string;
  readonly parameters: AreaParameters;
  /** The paints of the box drawn behind the children; absent, no box. */
  readonly box?: AreaBox;
  /** The brief's order (`context.order`); absent keeps the children in source order. */
  readonly order?: readonly { readonly name: string }[] | undefined;
  readonly children: readonly AreaChild[];
}

export interface AreaOptions extends Partial<
  Omit<
    AreaParameters,
    | 'width'
    | 'height'
    | 'widthMode'
    | 'heightMode'
    | 'widthWeight'
    | 'heightWeight'
    | 'paddingTop'
    | 'paddingRight'
    | 'paddingBottom'
    | 'paddingLeft'
    | 'wrap'
    | 'radiusTopLeft'
    | 'radiusTopRight'
    | 'radiusBottomRight'
    | 'radiusBottomLeft'
  >
> {
  readonly name?: string;
  readonly width?: AreaSize;
  readonly height?: AreaSize;
  readonly padding?: Padding;
  /** A row that breaks onto the next line (`'wrap'`); `true` is `'wrap'`. */
  readonly wrap?: boolean | AreaParameters['wrap'];
  /** The box's corners: one radius for all four, or `[tl, tr, br, bl]` like CSS. */
  readonly radius?: Radius;
  readonly box?: AreaBox;
  readonly order?: readonly { readonly name: string }[] | undefined;
  readonly children: readonly AreaChild[];
}

/* ------------------------------------------------------------- the description -- */

type SizeMode = (typeof SIZE_MODES)[number];

interface SizeValues {
  readonly mode?: SizeMode;
  readonly length?: number;
  readonly weight?: number;
}

function sizeValues(size: AreaSize | undefined): SizeValues {
  if (size === undefined) return {};
  if (typeof size === 'number') return { mode: 'fixed', length: size };
  if (typeof size === 'string') return { mode: size };
  return { mode: 'fill', weight: size.fill };
}

function paddingValues(padding: Padding | undefined): Partial<AreaParameters> {
  if (padding === undefined) return {};
  const [top, right, bottom, left] =
    typeof padding === 'number' ? [padding, padding, padding, padding] : padding;
  return { paddingTop: top, paddingRight: right, paddingBottom: bottom, paddingLeft: left };
}

function radiusValues(radius: Radius | undefined): Partial<AreaParameters> {
  if (radius === undefined) return {};
  const [topLeft, topRight, bottomRight, bottomLeft] =
    typeof radius === 'number' ? [radius, radius, radius, radius] : radius;
  return {
    radiusTopLeft: topLeft,
    radiusTopRight: topRight,
    radiusBottomRight: bottomRight,
    radiusBottomLeft: bottomLeft,
  };
}

/** An area, described: nothing is measured or drawn until {@link areaIn} offers it room. */
export function area(options: AreaOptions): AreaDescription {
  const { name, width, height, padding, radius, wrap, box, order, children, ...scalars } = options;
  const across = sizeValues(width);
  const down = sizeValues(height);
  const given: Partial<AreaParameters> = {
    ...scalars,
    ...(scalars.crossGap === undefined && scalars.gap !== undefined
      ? { crossGap: scalars.gap }
      : {}),
    ...(wrap === undefined
      ? {}
      : { wrap: wrap === true ? 'wrap' : wrap === false ? 'nowrap' : wrap }),
    ...paddingValues(padding),
    ...radiusValues(radius),
    ...(across.mode === undefined ? {} : { widthMode: across.mode }),
    ...(across.length === undefined ? {} : { width: across.length }),
    ...(across.weight === undefined ? {} : { widthWeight: across.weight }),
    ...(down.mode === undefined ? {} : { heightMode: down.mode }),
    ...(down.length === undefined ? {} : { height: down.length }),
    ...(down.weight === undefined ? {} : { heightWeight: down.weight }),
  };
  return {
    kind: 'area',
    ...(name === undefined ? {} : { name }),
    parameters: parameterValues(AREA_PARAMETERS, given),
    ...(box === undefined ? {} : { box }),
    ...(order === undefined ? {} : { order }),
    children,
  };
}

/**
 * A child per item, in the items' order (TYTO-915): the node system's "for each". Written among
 * an area's children, `repeat(facts, (fact, index) => …)` stands for one child per fact, each a
 * child like any other — sized, gapped, and absent when `make` answers nothing — so an empty
 * list leaves an area with nothing in its flow, which collapses (ADR 0232 decision 6).
 *
 * In an area with a name, the child made from item `index` is named `<area>.<index>`: the name
 * `order` reads, and the name a child area with none of its own takes, so a guide labels it. In
 * an area with no name, the children keep the positional names every unnamed child has. Items
 * come in the order the template passes them, which for a brief's list is the brief's order.
 */
export function repeat<Item>(
  items: readonly Item[],
  make: (item: Item, index: number) => RepeatedChild,
): AreaRepeat {
  return { kind: 'repeat', children: items.map((item, index) => make(item, index)) };
}

/**
 * The guide's outline (TYTO-915): a stroke inside the area's edge and its name, in the colour
 * and the width `compile` draws around each slot's node in a guide (ADR 0220's note). It mirrors
 * `outlineWidth` and `areaNodes` in `packages/core/src/brief/guide.ts` and `GAP_COLOR` in
 * `packages/core/src/scene/gap.ts`, written again here because the kit imports values only
 * from `@tyto/core/template`; the card that lets a template know it compiles the guide unifies
 * the two.
 */
export const GUIDE_OUTLINE = {
  color: { r: 255, g: 0, b: 170, a: 1 },
  labelSize: 20,
  /** The stroke's width for a box of this size, floored so a small one still shows. */
  width: (width: number, height: number): number =>
    Math.max(2, Math.round(Math.min(width, height) / 120)),
} as const;

/** How {@link areaIn} lays an area out, beyond its room. */
export interface AreaLayoutOptions {
  /**
   * Draw each area's outline and name, at every level of nesting (TYTO-915). Off, the drafts
   * are what they were. Nothing in the template's context says it compiles a guide yet, so a
   * template cannot turn this on from a real guide compile until the core says so.
   */
  readonly guide?: boolean;
}

/* ------------------------------------------------------------------ the layout -- */

/** How one axis of a child is sized once its parent has decided. */
type Resolved =
  | { readonly mode: 'hug' }
  | { readonly mode: 'fill'; readonly weight: number }
  | { readonly mode: 'fixed'; readonly size: number };

const HUG: Resolved = { mode: 'hug' };

type Laid = Block & { readonly overflow: number };

interface Entry {
  readonly item: AreaItem;
  readonly slot: Omit<AreaSlot, 'item'>;
  /** The slot's name, the area's own, or one no order can name: the child keeps its place. */
  readonly name: string;
}

function isArea(item: AreaItem): item is AreaDescription {
  return typeof item !== 'function' && 'kind' in item && item.kind === 'area';
}

function isRepeat(child: AreaChild): child is AreaRepeat {
  return typeof child === 'object' && child !== null && 'kind' in child && child.kind === 'repeat';
}

/** A written child as an entry; `positional` is its name when nothing names it. */
function entryOf(child: RepeatedChild, positional: string): Entry[] {
  if (child === undefined || child === null || child === false) return [];
  const slotted = typeof child !== 'function' && 'item' in child;
  const item = slotted ? child.item : child;
  if (item === undefined || item === null || item === false) return [];
  const slot: Omit<AreaSlot, 'item'> = slotted ? child : {};
  const own = isArea(item) ? item.name : undefined;
  return [{ item, slot, name: slot.name ?? own ?? positional }];
}

/** A child {@link repeat} made in the area named `owner`: `<area>.<index>`, and its area too. */
function repeatedEntryOf(child: RepeatedChild, owner: string, index: number): Entry[] {
  const name = `${owner}.${index}`;
  return entryOf(child, name).map((entry) => ({
    item:
      isArea(entry.item) && entry.item.name === undefined ? { ...entry.item, name } : entry.item,
    slot: entry.slot,
    name,
  }));
}

/** An area's children as entries, each repeat spread into a child per item. */
function entriesOf(description: AreaDescription): Entry[] {
  const owner = description.name;
  return description.children.flatMap((child, index) => {
    if (!isRepeat(child)) return entryOf(child, `\u0000child ${index}`);
    return child.children.flatMap((made, at) =>
      owner === undefined
        ? entryOf(made, `\u0000child ${index}.${at}`)
        : repeatedEntryOf(made, owner, at),
    );
  });
}

/** An area's own size on one axis, as its parameters state it. */
function ownSize(parameters: AreaParameters, axis: 'width' | 'height'): AreaSize {
  const mode = axis === 'width' ? parameters.widthMode : parameters.heightMode;
  switch (mode) {
    case 'fixed':
      return axis === 'width' ? parameters.width : parameters.height;
    case 'fill':
      return { fill: axis === 'width' ? parameters.widthWeight : parameters.heightWeight };
    default:
      return mode;
  }
}

/** A size floored by `min` (0 is no floor) and capped by `max`. */
function bounded(size: number, min: number, max: number): number {
  if (size > max) return max;
  if (min > 0 && size < min) return min;
  return size;
}

/** The room a resolved axis has: its fixed size, or the room when it fills a bounded one. */
function definite(resolved: Resolved, room: number): number | undefined {
  if (resolved.mode === 'fixed') return resolved.size;
  if (resolved.mode === 'fill' && Number.isFinite(room)) return room;
  return undefined;
}

/** Room offered to a child on one axis, by how that axis was resolved. */
function roomFor(resolved: Resolved, bound: number, share?: number): number {
  if (resolved.mode === 'fixed') return resolved.size;
  if (resolved.mode === 'fill') return share ?? bound;
  return bound;
}

function build(
  item: AreaItem,
  room: Area,
  width: Resolved,
  height: Resolved,
  guide: boolean,
): Block | undefined {
  if (typeof item === 'function') return item(room) ?? undefined;
  if (isArea(item)) return layOut(item, room, width, height, guide);
  return item;
}

interface Placed {
  readonly offsets: readonly number[];
  readonly content: number;
}

/**
 * Where each child starts along the flow, and how long the flow is. In box mode it is the
 * arithmetic `stackIn` and `rowIn` always did, a sum added at a time, so their bytes stay.
 */
function place(
  sizes: readonly number[],
  anchors: readonly Anchor[],
  gaps: readonly number[],
  gap: number,
  capitals: boolean,
): Placed {
  const offsets: number[] = [];
  let at = 0;
  for (let index = 0; index < sizes.length; index += 1) {
    if (index > 0) {
      at = capitals
        ? offsets[index - 1]! + anchors[index - 1]!.baseline + gaps[index]! - anchors[index]!.capTop
        : at + (sizes[index - 1]! + gaps[index]!);
    }
    offsets.push(at);
  }
  const last = sizes[sizes.length - 1];
  const content = last === undefined ? 0 : capitals ? at + last : at + (last + gap) - gap;
  return { offsets, content };
}

/** Shares of `free` by weight, each within its bounds, freezing the ones a bound holds. */
function shares(
  free: number,
  fills: readonly { readonly weight: number; readonly min: number; readonly max: number }[],
): number[] {
  const result: (number | undefined)[] = fills.map(() => undefined);
  let left = free;
  for (;;) {
    const open = fills.map((_, index) => index).filter((index) => result[index] === undefined);
    if (open.length === 0) break;
    const total = open.reduce((sum, index) => sum + fills[index]!.weight, 0);
    const raw = (index: number): number =>
      total > 0 ? Math.max(0, (left * fills[index]!.weight) / total) : 0;
    const held = open.filter((index) => {
      const fill = fills[index]!;
      return bounded(raw(index), fill.min, fill.max) !== raw(index);
    });
    if (held.length === 0) {
      for (const index of open) result[index] = raw(index);
      break;
    }
    for (const index of held) {
      const fill = fills[index]!;
      result[index] = bounded(raw(index), fill.min, fill.max);
      left -= result[index]!;
    }
  }
  return result.map((share) => share ?? 0);
}

const FRACTIONS: Readonly<Record<FloatAnchor, readonly [number, number]>> = {
  'top-left': [0, 0],
  top: [0.5, 0],
  'top-right': [1, 0],
  left: [0, 0.5],
  center: [0.5, 0.5],
  right: [1, 0.5],
  'bottom-left': [0, 1],
  bottom: [0.5, 1],
  'bottom-right': [1, 1],
};

interface Child {
  readonly entry: Entry;
  readonly main: Resolved;
  readonly cross: Resolved;
  readonly min: number;
  readonly max: number;
  block?: Block | undefined;
  /** Its room along the flow, once known. */
  size?: number;
  absent?: boolean;
}

/** The area, its room and its own size on each axis, as every flow reads them. */
interface Setting {
  readonly parameters: AreaParameters;
  readonly room: Area;
  readonly resolvedWidth: Resolved;
  readonly resolvedHeight: Resolved;
  /** Whether each area laid out inside draws its guide outline. */
  readonly guide: boolean;
}

/** What a flow leaves its area to finish: its size, its children placed, and its overflow. */
interface Flowed {
  readonly width: number;
  readonly height: number;
  /** The children present in the flow, in the order they were placed. */
  readonly blocks: readonly Block[];
  /** Each child's draft, moved to its place in the area. */
  readonly drafts: readonly NodeDraft[];
  /** How far down each child was moved, which the area's anchor reads. */
  readonly tops: readonly number[];
  readonly overflow: number;
}

/**
 * Lay out an area in `room`, its own size on each axis already resolved by its parent (or by
 * {@link areaIn} from its parameters). `undefined` when it collapses.
 */
function layOut(
  description: AreaDescription,
  room: Area,
  resolvedWidth: Resolved,
  resolvedHeight: Resolved,
  guide: boolean,
): Laid | undefined {
  const parameters = description.parameters;
  const entries = entriesOf(description);
  const flowing = columnOrder(
    entries.filter((entry) => entry.slot.float === undefined),
    description.order,
  );
  const floating = entries.filter((entry) => entry.slot.float !== undefined);
  const setting: Setting = { parameters, room, resolvedWidth, resolvedHeight, guide };
  const lined =
    parameters.flow === 'grid' || (parameters.flow === 'row' && parameters.wrap === 'wrap');
  const flowed = lined ? linesOf(setting, flowing) : flowOf(setting, flowing);
  if (flowed.blocks.length === 0 && parameters.collapse === 'when-empty') return undefined;

  const { width, height } = flowed;
  const drafts = [...flowed.drafts];
  const box = boxOf(description, width, height);
  if (box !== undefined) drafts.unshift(box);
  for (const entry of floating) {
    const item = build(entry.item, { width, height }, HUG, HUG, guide);
    if (item === undefined) continue;
    const float = entry.slot.float!;
    const [across, down] = FRACTIONS[float.anchor];
    const dx = (across === 0 ? 0 : across * (width - item.width)) + (float.x ?? 0);
    const dy = (down === 0 ? 0 : down * (height - item.height)) + (float.y ?? 0);
    drafts.push(shifted(item.draft, dx, dy));
  }
  // Last, at the final box, once the size is settled: the outline never moves the layout.
  if (guide) drafts.push(...guideOutline(description.name, width, height, drafts));

  return {
    width,
    height,
    draft: groupOf(drafts, description.name),
    ...anchorAcross(flowed.blocks, flowed.tops),
    overflow: flowed.overflow,
  };
}

/**
 * A column or a row that does not wrap (TYTO-912): two passes along one axis, each child placed
 * by the gaps, `justify` along the flow and `align` across it.
 */
function flowOf(setting: Setting, flowing: readonly Entry[]): Flowed {
  const { parameters, room, resolvedWidth, resolvedHeight } = setting;
  const column = parameters.flow === 'column';
  const capitals = column && parameters.measureFrom === 'capitals';
  const [mainStart, mainEnd, crossStart, crossEnd] = column
    ? [
        parameters.paddingTop,
        parameters.paddingBottom,
        parameters.paddingLeft,
        parameters.paddingRight,
      ]
    : [
        parameters.paddingLeft,
        parameters.paddingRight,
        parameters.paddingTop,
        parameters.paddingBottom,
      ];
  const mainAxis = column ? 'height' : 'width';
  const crossAxis = column ? 'width' : 'height';
  const mainOf = (item: { readonly width: number; readonly height: number }): number =>
    item[mainAxis];
  const crossOf = (item: { readonly width: number; readonly height: number }): number =>
    item[crossAxis];
  const mainRoom = room[mainAxis];
  const crossRoom = room[crossAxis];
  const ownMainDefinite = definite(column ? resolvedHeight : resolvedWidth, mainRoom);
  const ownCrossDefinite = definite(column ? resolvedWidth : resolvedHeight, crossRoom);
  const innerMain =
    ownMainDefinite === undefined ? Infinity : ownMainDefinite - mainStart - mainEnd;
  const crossBound = (ownCrossDefinite ?? crossRoom) - crossStart - crossEnd;
  const [ownMin, ownMax] = column
    ? [parameters.minHeight, parameters.maxHeight]
    : [parameters.minWidth, parameters.maxWidth];
  const [ownCrossMin, ownCrossMax] = column
    ? [parameters.minWidth, parameters.maxWidth]
    : [parameters.minHeight, parameters.maxHeight];

  const resolve = (entry: Entry, axis: 'width' | 'height', isMain: boolean): Resolved => {
    const written =
      entry.slot[axis] ?? (isArea(entry.item) ? ownSize(entry.item.parameters, axis) : 'auto');
    const size: AreaSize =
      written === 'auto' ? (!isMain && parameters.align === 'stretch' ? 'fill' : 'hug') : written;
    if (typeof size === 'number') return { mode: 'fixed', size };
    if (size === 'hug') return HUG;
    const weight = size === 'fill' ? 1 : size.fill;
    // A fill with no definite room to share is measured by its content (ADR 0232).
    if (isMain ? innerMain === Infinity : !Number.isFinite(crossBound)) return HUG;
    return { mode: 'fill', weight };
  };
  const boundsOf = (entry: Entry): [number, number] => {
    const item = entry.item;
    const own = isArea(item)
      ? column
        ? [item.parameters.minHeight, item.parameters.maxHeight]
        : [item.parameters.minWidth, item.parameters.maxWidth]
      : [0, Infinity];
    return [entry.slot.min ?? own[0]!, entry.slot.max ?? own[1]!];
  };

  const children: Child[] = flowing.map((entry) => {
    const [min, max] = boundsOf(entry);
    return {
      entry,
      main: resolve(entry, mainAxis, true),
      cross: resolve(entry, crossAxis, false),
      min,
      max,
    };
  });
  const roomOf = (child: Child, main: number): Area => {
    const across = roomFor(child.cross, crossBound);
    return column ? { width: across, height: main } : { width: main, height: across };
  };
  const resolvedOf = (child: Child, main: Resolved): [Resolved, Resolved] =>
    column ? [child.cross, main] : [main, child.cross];

  // Pass one: the children whose room along the flow does not depend on the room left.
  for (const child of children) {
    if (child.main.mode === 'fill') continue;
    const mainRoomOf = child.main.mode === 'fixed' ? child.main.size : Infinity;
    child.block = build(
      child.entry.item,
      roomOf(child, mainRoomOf),
      ...resolvedOf(child, child.main),
      setting.guide,
    );
    if (child.block === undefined) {
      child.absent = true;
      continue;
    }
    if (child.main.mode === 'fixed') {
      child.size = child.main.size;
      continue;
    }
    const measured = mainOf(child.block);
    child.size = bounded(measured, child.min, child.max);
    const item = child.entry.item;
    if (child.size !== measured && (typeof item === 'function' || isArea(item))) {
      // A child held by its bounds is built again at the size it was held to; a ready block
      // keeps its size and sits at the start of the room it is given.
      const fixed: Resolved = { mode: 'fixed', size: child.size };
      child.block = build(
        item,
        roomOf(child, child.size),
        ...resolvedOf(child, fixed),
        setting.guide,
      );
    }
  }

  const gapsOf = (present: readonly Child[]): number[] =>
    present.map((child, index) =>
      index === 0 ? 0 : (child.entry.slot.gapAbove ?? parameters.gap),
    );

  // Pass two: the room left, shared among the children that fill it, by weight.
  for (;;) {
    const present = children.filter((child) => child.absent !== true);
    const filling = present.filter((child) => child.main.mode === 'fill');
    if (filling.length === 0) break;
    const empty = place(
      present.map((child) => (child.main.mode === 'fill' ? 0 : child.size!)),
      present.map((child) =>
        child.main.mode === 'fill' || child.block === undefined
          ? { capTop: 0, baseline: 0 }
          : boxAnchor(child.block, mainOf),
      ),
      gapsOf(present),
      parameters.gap,
      capitals,
    );
    const split = shares(
      innerMain - empty.content,
      filling.map((child) => ({
        weight: child.main.mode === 'fill' ? child.main.weight : 0,
        min: child.min,
        max: child.max,
      })),
    );
    let dropped = false;
    for (const [index, child] of filling.entries()) {
      const share = split[index]!;
      const fixed: Resolved = { mode: 'fixed', size: share };
      child.block = build(
        child.entry.item,
        roomOf(child, share),
        ...resolvedOf(child, fixed),
        setting.guide,
      );
      child.size = share;
      if (child.block === undefined) {
        child.absent = true;
        dropped = true;
      }
    }
    if (!dropped) break;
  }

  const present = children.filter((child) => child.absent !== true);
  const blocks = present.map((child) => child.block!);
  const sizes = present.map((child) => child.size!);
  const placed = place(
    sizes,
    blocks.map((item) => boxAnchor(item, mainOf)),
    gapsOf(present),
    parameters.gap,
    capitals,
  );

  // Along the flow: the content, the room the area holds, and where `justify` puts the content.
  const contentOuter = placed.content + mainStart + mainEnd;
  const ownMain = bounded(ownMainDefinite ?? contentOuter, ownMin, ownMax);
  const offsets = justified(
    placed.offsets,
    parameters.justify,
    ownMainDefinite === undefined ? 0 : Math.max(0, innerMain - placed.content),
  );

  // Across it: the area's own size, or its widest child's. A row aligned by the baseline is as
  // tall as its children once each first baseline sits on the deepest one.
  const baseline = !column && parameters.align === 'baseline';
  const lowered = baseline ? onBaseline(blocks) : [];
  const widest = baseline
    ? blocks.reduce((most, item, index) => Math.max(most, lowered[index]! + item.height), 0)
    : blocks.reduce((most, item) => Math.max(most, crossOf(item)), 0);
  const ownCross = bounded(
    ownCrossDefinite ?? widest + crossStart + crossEnd,
    ownCrossMin,
    ownCrossMax,
  );
  const innerCross =
    ownCrossDefinite !== undefined || ownCross !== widest + crossStart + crossEnd
      ? ownCross - crossStart - crossEnd
      : widest;

  const drafts: NodeDraft[] = [];
  const tops: number[] = [];
  for (const [index, item] of blocks.entries()) {
    const along = mainStart + offsets[index]!;
    const across =
      crossStart +
      (baseline
        ? lowered[index]!
        : offsetFor(crossAlign(parameters.align), innerCross, crossOf(item)));
    const [dx, dy] = column ? [across, along] : [along, across];
    drafts.push(shifted(item.draft, dx, dy));
    tops.push(dy);
  }

  const [width, height] = column ? [ownCross, ownMain] : [ownMain, ownCross];
  const limit = ownMainDefinite === undefined ? mainRoom : ownMain;
  return {
    width,
    height,
    blocks,
    drafts,
    tops,
    overflow: Math.max(overrun(contentOuter, limit), overrun(ownMain, mainRoom)),
  };
}

/** `align` as `offsetFor` reads it: `'baseline'` is placed by {@link onBaseline}, or at the start. */
function crossAlign(align: AreaParameters['align']): 'start' | 'center' | 'end' | 'stretch' {
  return align === 'baseline' ? 'start' : align;
}

/** How far down each block goes so that every first baseline sits on the deepest one. */
function onBaseline(blocks: readonly Block[]): number[] {
  const baselines = blocks.map(firstBaselineOf);
  const deepest = baselines.reduce((most, each) => Math.max(most, each), -Infinity);
  return baselines.map((each) => deepest - each);
}

/** Below this, a child that reaches a line's end exactly is not past it (sums of decimals). */
const EDGE = 1e-9;

/** A child of a grid or a wrapping row, as it is placed on its line. */
interface Cell {
  readonly entry: Entry;
  block: Block;
  /** Its width on the line: the cell's in a grid, its own in a wrapping row. */
  readonly size: number;
  /** The columns it takes in a grid, cut to the grid's; 1 in a wrapping row. */
  readonly span: number;
  /** Where it starts on its line, from the line's start. */
  x: number;
  /** The room and the width it was built with, to build it again at its line's height. */
  readonly roomWidth: number;
  readonly width: Resolved;
  /** Built again at its line's height: its height is `'fill'`, or unset in a stretching area. */
  readonly stretches: boolean;
}

/**
 * A grid or a row that wraps (TYTO-914): children placed on lines across the area, line under
 * line `crossGap` apart, each line as tall as its tallest child.
 *
 * - A grid has `columns` columns, or as many `columnMin` wide as fit, sharing its width (its
 *   own, else the room's) less the gaps; a child takes `span` columns and starts the next row
 *   when they no longer fit on this one. With no width to divide, columns are `columnMin` wide,
 *   or as wide as the widest child that takes one.
 * - A wrapping row breaks before a child that would run past its width (its own, else the
 *   room's); a child that reaches the end exactly stays. `justify` places each line; a `fill`
 *   width is hug, since no line has room left to share.
 * - Across each line, `align` places a child within the line's height, `'baseline'` puts the
 *   first baselines on one line, and a child whose height is `'fill'` — or unset, when the area
 *   stretches — is built again at the line's height. Children read their boxes, not capitals.
 */
function linesOf(setting: Setting, flowing: readonly Entry[]): Flowed {
  const { parameters, room, resolvedWidth, resolvedHeight } = setting;
  const grid = parameters.flow === 'grid';
  const { gap, paddingTop, paddingRight, paddingBottom, paddingLeft } = parameters;
  const ownWidth = definite(resolvedWidth, room.width);
  const ownHeight = definite(resolvedHeight, room.height);
  const lineWidth = (ownWidth ?? room.width) - paddingLeft - paddingRight;

  // A grid's columns, and how far a span cut to them runs past the grid.
  const count = grid ? columnsOf(parameters, lineWidth, flowing.length) : 1;
  const columnWidth = !grid
    ? 0
    : Number.isFinite(lineWidth)
      ? (lineWidth - (count - 1) * gap) / count
      : parameters.columnMin > 0
        ? parameters.columnMin
        : flowing.reduce((most, entry) => {
            if ((entry.slot.span ?? 1) > 1) return most;
            const natural = build(
              entry.item,
              { width: Infinity, height: Infinity },
              HUG,
              HUG,
              setting.guide,
            );
            return Math.max(most, natural?.width ?? 0);
          }, 0);
  let cutSpan = 0;

  const cells: Cell[] = [];
  for (const entry of flowing) {
    const { resolved: height, stretches } = heightIn(entry, parameters.align);
    const roomHeight = height.mode === 'fixed' ? height.size : Infinity;
    const written = writtenSize(entry, 'width');
    let span = 1;
    let width: Resolved;
    let roomWidth: number;
    if (grid) {
      const asked = Math.max(1, Math.floor(entry.slot.span ?? 1));
      span = Math.min(asked, count);
      cutSpan = Math.max(cutSpan, (asked - span) * (columnWidth + gap));
      const cellWidth = span * columnWidth + (span - 1) * gap;
      width =
        typeof written === 'number'
          ? { mode: 'fixed', size: written }
          : written === 'hug'
            ? HUG
            : { mode: 'fixed', size: cellWidth };
      roomWidth = width.mode === 'fixed' ? width.size : cellWidth;
    } else {
      width = typeof written === 'number' ? { mode: 'fixed', size: written } : HUG;
      roomWidth = width.mode === 'fixed' ? width.size : Infinity;
    }
    let block = build(
      entry.item,
      { width: roomWidth, height: roomHeight },
      width,
      height,
      setting.guide,
    );
    if (block === undefined) continue;
    let size = grid ? span * columnWidth + (span - 1) * gap : block.width;
    if (!grid && width.mode === 'hug') {
      const [min, max] = widthBounds(entry);
      size = bounded(block.width, min, max);
      if (size !== block.width && (typeof entry.item === 'function' || isArea(entry.item))) {
        // Held by its bounds, as in a row that does not wrap: built again at that width.
        width = { mode: 'fixed', size };
        roomWidth = size;
        block =
          build(entry.item, { width: size, height: roomHeight }, width, height, setting.guide) ??
          block;
      }
    }
    cells.push({ entry, block, size, span, x: 0, roomWidth, width, stretches });
  }

  const lines = grid ? gridRows(cells, count, columnWidth + gap) : wrapped(cells, lineWidth, gap);

  // Along each line: a wrapping row's lines are placed by the gaps and `justify`.
  let widest = count * columnWidth + (count - 1) * gap;
  let across = 0;
  if (!grid) {
    const placedLines = lines.map((line) =>
      place(
        line.map((cell) => cell.size),
        line.map(() => ({ capTop: 0, baseline: 0 })),
        line.map((cell, index) => (index === 0 ? 0 : (cell.entry.slot.gapAbove ?? gap))),
        gap,
        false,
      ),
    );
    widest = placedLines.reduce((most, each) => Math.max(most, each.content), 0);
    const measure = ownWidth === undefined ? widest : lineWidth;
    for (const [index, line] of lines.entries()) {
      const { offsets, content } = placedLines[index]!;
      across = Math.max(across, overrun(content, lineWidth));
      const moved = justified(offsets, parameters.justify, Math.max(0, measure - content));
      for (const [at, cell] of line.entries()) cell.x = moved[at]!;
    }
  }

  // Across each line: its height, each child's place in it, and the children that fill it.
  const baseline = parameters.align === 'baseline';
  const blocks: Block[] = [];
  const drafts: NodeDraft[] = [];
  const tops: number[] = [];
  let down = 0;
  for (const [index, line] of lines.entries()) {
    if (index > 0) down += parameters.crossGap;
    const lowered = baseline ? onBaseline(line.map((cell) => cell.block)) : [];
    const tall = line.reduce(
      (most, cell, at) => Math.max(most, (baseline ? lowered[at]! : 0) + cell.block.height),
      0,
    );
    for (const [at, cell] of line.entries()) {
      let offset = baseline
        ? lowered[at]!
        : offsetFor(crossAlign(parameters.align), tall, cell.block.height);
      const item = cell.entry.item;
      if (cell.stretches && (typeof item === 'function' || isArea(item))) {
        const fixed: Resolved = { mode: 'fixed', size: tall };
        const again = build(
          item,
          { width: cell.roomWidth, height: tall },
          cell.width,
          fixed,
          setting.guide,
        );
        if (again !== undefined) {
          cell.block = again;
          offset = 0;
        }
      }
      const dx = paddingLeft + cell.x;
      const dy = paddingTop + down + offset;
      blocks.push(cell.block);
      drafts.push(shifted(cell.block.draft, dx, dy));
      tops.push(dy);
    }
    down += tall;
  }

  const contentOuter = down + paddingTop + paddingBottom;
  const width = bounded(
    ownWidth ?? widest + paddingLeft + paddingRight,
    parameters.minWidth,
    parameters.maxWidth,
  );
  const height = bounded(ownHeight ?? contentOuter, parameters.minHeight, parameters.maxHeight);
  const limit = ownHeight === undefined ? room.height : height;
  return {
    width,
    height,
    blocks,
    drafts,
    tops,
    overflow: Math.max(
      overrun(contentOuter, limit),
      overrun(height, room.height),
      across,
      cutSpan,
      overrun(width, room.width),
    ),
  };
}

/** A child's size on one axis as written: its slot's, a child area's own, or unset. */
function writtenSize(entry: Entry, axis: 'width' | 'height'): AreaSize {
  return entry.slot[axis] ?? (isArea(entry.item) ? ownSize(entry.item.parameters, axis) : 'auto');
}

/**
 * A child's height on a line: a number is fixed; anything else is measured by its content, and
 * `'fill'` — or unset, when the area stretches — is built again at the line's height.
 */
function heightIn(
  entry: Entry,
  align: AreaParameters['align'],
): { readonly resolved: Resolved; readonly stretches: boolean } {
  const size = writtenSize(entry, 'height');
  if (typeof size === 'number') return { resolved: { mode: 'fixed', size }, stretches: false };
  const stretches = size === 'auto' ? align === 'stretch' : size !== 'hug';
  return { resolved: HUG, stretches };
}

/** A grid's number of columns: `columns`, or as many `columnMin` wide as fit, at least one. */
function columnsOf(parameters: AreaParameters, width: number, children: number): number {
  if (parameters.columns >= 1) return Math.floor(parameters.columns);
  if (parameters.columnMin <= 0) return 1;
  if (!Number.isFinite(width)) return Math.max(1, children);
  return Math.max(
    1,
    Math.floor((width + parameters.gap) / (parameters.columnMin + parameters.gap)),
  );
}

/** A grid's rows: each cell after the last, a new row when its span no longer fits. */
function gridRows(cells: readonly Cell[], count: number, step: number): Cell[][] {
  const rows: Cell[][] = [];
  let column = 0;
  for (const cell of cells) {
    const row = rows[rows.length - 1];
    if (row === undefined || column + cell.span > count) {
      rows.push([cell]);
      column = 0;
    } else row.push(cell);
    cell.x = column * step;
    column += cell.span;
  }
  return rows;
}

/** A wrapping row's lines: a new line before the child that would run past `width`. */
function wrapped(cells: readonly Cell[], width: number, gap: number): Cell[][] {
  const lines: Cell[][] = [];
  let reach = 0;
  for (const cell of cells) {
    const line = lines[lines.length - 1];
    const before = cell.entry.slot.gapAbove ?? gap;
    if (line === undefined || reach + before + cell.size > width + EDGE) {
      lines.push([cell]);
      reach = cell.size;
    } else {
      line.push(cell);
      reach += before + cell.size;
    }
  }
  return lines;
}

/** A child's least and most width in a row: its slot's, or a child area's own. */
function widthBounds(entry: Entry): [number, number] {
  const own = isArea(entry.item)
    ? [entry.item.parameters.minWidth, entry.item.parameters.maxWidth]
    : [0, Infinity];
  return [entry.slot.min ?? own[0]!, entry.slot.max ?? own[1]!];
}

/**
 * The corners as CSS draws them: when two corners on one side add up to more than that side,
 * every radius is scaled by one factor — the smallest side ÷ sum over the four sides — so the
 * shape keeps its proportions (CSS Backgrounds and Borders 3, "Overlapping Curves"). Clamped
 * here rather than left to each exporter, so the scene carries the radii that are drawn.
 */
export function clampedRadii(
  radii: readonly [number, number, number, number],
  width: number,
  height: number,
): [number, number, number, number] {
  const [topLeft, topRight, bottomRight, bottomLeft] = radii;
  const sides: readonly (readonly [number, number])[] = [
    [width, topLeft + topRight],
    [width, bottomLeft + bottomRight],
    [height, topLeft + bottomLeft],
    [height, topRight + bottomRight],
  ];
  const factor = sides.reduce(
    (least, [length, sum]) => (sum > length ? Math.min(least, length / sum) : least),
    1,
  );
  return factor < 1
    ? [topLeft * factor, topRight * factor, bottomRight * factor, bottomLeft * factor]
    : [topLeft, topRight, bottomRight, bottomLeft];
}

/**
 * The box an area draws at its final size, under its flow and its floats (ADR 0232 decision 5),
 * or nothing when the description gives no paint. It carries no id: `frame()` derives one from
 * its place in the area's group, as it does for the group itself, so two unnamed areas never
 * share one.
 */
function boxOf(description: AreaDescription, width: number, height: number): RectDraft | undefined {
  const box = description.box;
  if (box === undefined) return undefined;
  if (box.fill === undefined && box.stroke === undefined && box.shadow === undefined) {
    return undefined;
  }
  const parameters = description.parameters;
  return rect({
    name: `${description.name ?? 'area'}-box`,
    size: { w: width, h: height },
    radius: clampedRadii(
      [
        parameters.radiusTopLeft,
        parameters.radiusTopRight,
        parameters.radiusBottomRight,
        parameters.radiusBottomLeft,
      ],
      width,
      height,
    ),
    ...(box.fill === undefined ? {} : { fill: box.fill }),
    ...(box.stroke === undefined
      ? {}
      : {
          stroke: {
            paint: box.stroke,
            width: parameters.strokeWidth,
            align: parameters.strokeAlign,
          },
        }),
    ...(box.shadow === undefined
      ? {}
      : {
          effects: [
            {
              kind: 'shadow' as const,
              x: parameters.shadowX,
              y: parameters.shadowY,
              blur: parameters.shadowBlur,
              spread: parameters.shadowSpread,
              color: box.shadow,
            },
          ],
        }),
  });
}

/** A block's anchor along the flow: its words' in a column, its box's edges in a row. */
function boxAnchor(item: Block, mainOf: (item: Block) => number): Anchor {
  return item.anchor ?? { capTop: 0, baseline: mainOf(item) };
}

function justified(
  offsets: readonly number[],
  justify: AreaParameters['justify'],
  free: number,
): readonly number[] {
  if (justify === 'start' || free === 0) return offsets;
  if (justify === 'center') return offsets.map((offset) => offset + free / 2);
  if (justify === 'end') return offsets.map((offset) => offset + free);
  if (offsets.length < 2) return offsets;
  const step = free / (offsets.length - 1);
  return offsets.map((offset, index) => offset + step * index);
}

/** The first styled span in `drafts`, depth first, as the core guide picks its label's face. */
function firstSpan(drafts: readonly NodeDraft[]): TextSpan | undefined {
  for (const draft of drafts) {
    if (draft.kind === 'group') {
      const span = firstSpan(draft.children);
      if (span !== undefined) return span;
    }
    if (draft.kind === 'text') {
      const span = draft.runs.find((run): run is TextSpan => run.kind === 'text');
      if (span !== undefined) return span;
    }
  }
  return undefined;
}

/**
 * An area's outline and its name over its `drafts`, at its final `width` × `height`, as the
 * core guide outlines a slot's node (`areaNodes` in `packages/core/src/brief/guide.ts`). The
 * label draws in the first face the area's own drafts use; with none, the outline alone.
 */
function guideOutline(
  name: string | undefined,
  width: number,
  height: number,
  drafts: readonly NodeDraft[],
): NodeDraft[] {
  const label = name ?? 'area';
  const paint: Paint = { kind: 'solid', color: GUIDE_OUTLINE.color };
  const stroke = GUIDE_OUTLINE.width(width, height);
  const outline = rect({
    name: `${label}-outline`,
    size: { w: width, h: height },
    stroke: { paint, width: stroke, align: 'inside' },
  });
  const span = firstSpan(drafts);
  if (span === undefined) return [outline];
  const { decoration: _decoration, box: _box, ...plain } = span;
  return [
    outline,
    text({
      name: `${label}-label`,
      transform: { x: stroke * 2, y: stroke * 2 },
      box: { w: Math.max(0, width - stroke * 4) },
      runs: [{ ...plain, text: label, size: GUIDE_OUTLINE.labelSize, color: paint }],
      overflow: 'grow',
    }),
  ];
}

/**
 * An area laid out in `room`: a block as large as its sizes say, with how far its flow runs past
 * a bounded room (no child is shrunk to fit; that stays with `fittedColumn`). An area that
 * collapses answers an empty block. With `guide`, every area inside draws its outline and name.
 */
export function areaIn(
  room: Area,
  description: AreaDescription,
  options: AreaLayoutOptions = {},
): Laid {
  const resolvedOf = (axis: 'width' | 'height'): Resolved => {
    const size = ownSize(description.parameters, axis);
    if (typeof size === 'number') return { mode: 'fixed', size };
    if (size === 'auto' || size === 'hug') return HUG;
    return { mode: 'fill', weight: size === 'fill' ? 1 : size.fill };
  };
  const guide = options.guide === true;
  return (
    layOut(description, room, resolvedOf('width'), resolvedOf('height'), guide) ?? {
      width: 0,
      height: 0,
      draft: groupOf([], description.name),
      overflow: 0,
    }
  );
}
