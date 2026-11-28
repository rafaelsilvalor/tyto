import type { BriefAst, Directive, RichText } from './ast.js';
import { type DirectiveResolver, stampExpansion } from './directives.js';
import { type Diagnostic, diagnostic } from '../diagnostics/diagnostic.js';
import { didYouMean } from '../diagnostics/suggest.js';
import type { AssetResolver } from '../ports/asset-resolver.js';
import { type Diagnostics, type Result, err, fromPartial } from '../result/result.js';
import { externalArtVariant } from './external-art-files.js';
import { externalArtPlaceholder, isExternalArtPlaceholder } from '../scene/external-art.js';
import type { AssetRef } from '../scene/primitives.js';
import { type SourceRange, sourceRange } from '../source/range.js';
import type { TemplateConfigurations, TemplateSelection } from '../template/configurations.js';
import { type BriefDefaults, measured } from '../template/configured-brief.js';
import {
  type SuppliedValue,
  type SuppliedValues,
  checkValue,
} from '../template/declared-values.js';
import {
  BLOCK_NAME,
  CLOSES_SLIDES,
  type Slot,
  type TemplateManifest,
  listsOccurrences,
} from '../template/manifest.js';
import type { TemplateRegistry } from '../template/registry.js';

/**
 * `BriefAst` × manifest → `ResolvedBrief` (`docs/architecture.md`, `docs/brief-language.md`).
 *
 * The parser knows the language and nothing about templates; the compiler knows a template
 * and nothing about the brief that fed it. This is the stage that holds both, and every
 * question it can answer is a question neither of its neighbours can: whether `::titulo`
 * names a real slot, whether `{destaque}` is allowed on it, whether the file
 * `imagem: ./prof-ana.png` points at exists.
 *
 * It reports everything it finds in one pass. An author fixing a brief wants the list, not
 * the first line of it — the two exceptions are a missing or unknown template, where there
 * is no manifest to ask anything else against.
 *
 * **And it hands back what it did resolve.** A slot the manifest refuses is one slot: the
 * value never enters `slots`, the diagnostic rides along on the ok branch, and the other
 * nineteen directives are still there to be compiled (ADR 0025). The two exceptions above
 * are exactly the fatal ones. `E_MISSING_REQUIRED_SLOT` was a third until ADR 0035 — an
 * artwork with a hole where the manifest promised content looks finished — and what makes
 * it non-fatal now is that the hole is drawn: the names go out in `missingRequiredSlots`
 * and `compile` stamps every frame built from them.
 */

export interface ResolvedAdjustment {
  readonly name: string;
  readonly value?: string;
  readonly range: SourceRange;
}

/** Typed by the slot's declared type, so `compile` never re-reads the manifest to branch. */
export type SlotValue =
  | { readonly kind: 'rich-text'; readonly text: RichText }
  | { readonly kind: 'image'; readonly asset: AssetRef }
  | { readonly kind: 'enum'; readonly value: string };

export interface ResolvedSlot {
  readonly name: string;
  readonly value: SlotValue;
  readonly adjustments: readonly ResolvedAdjustment[];
  /** Where the brief set it. Absent when the value came from the manifest's `default`. */
  readonly range?: SourceRange;
  /**
   * The slide's body in the order it was written, text and pictures interleaved (ADR 0160,
   * amended 2026-10-31). Only on the repeatable slot's value, and only when the manifest
   * declares a `multiple` slot: everywhere else it is absent, so a template written before
   * it reads what it always read.
   */
  readonly blocks?: readonly SlideBlock[];
  /**
   * The slots declared `per` this one that its occurrence was given, by name (ADR 0207): the
   * `::paragrafo` written inside this `::bloco`. Present only when there is one, so a slot
   * with nothing inside it is the object it was before, and a template written before nesting
   * reads what it always read. A slide's own slots are not here but flat in
   * `ResolvedArtwork.slots`, as ADR 0160 put them; this is the second level and below.
   */
  readonly slots?: Readonly<Record<string, ResolvedSlot>>;
  /**
   * Every value a `multiple` list slot was given inside this one parent, in brief order, this
   * first one included (ADR 0207, note of 2026-11-16): the two `::bloco` of one slide, each with
   * its own body and its own nested `slots`. The slot itself stays the first, so it reads as a
   * single value too. Present only on a `multiple` slot that is not ADR 0160's pictures among
   * a slide's lines, so a template whose manifest declares no `multiple` reads what it always
   * read. The entries carry no `occurrences` of their own.
   */
  readonly occurrences?: readonly ResolvedSlot[];
}

/**
 * One piece of a slide's body: a run of lines, or a value of a `multiple` slot written
 * among them. `value` of the repeatable slot is the first run alone.
 */
export type SlideBlock =
  | { readonly kind: 'text'; readonly text: RichText; readonly range: SourceRange }
  | { readonly kind: 'slot'; readonly slot: ResolvedSlot };

/**
 * A shared block placed on one slide by an empty directive there (ADR 0227): `slot` is the
 * shared value drawn, `range` the anchor's line, which decides where among the slide's own
 * blocks it is drawn.
 */
export interface ResolvedAnchor {
  readonly slot: ResolvedSlot;
  readonly range: SourceRange;
}

/** One occurrence of the repeatable slot; each becomes an `Artwork` in `compile`. */
export interface ResolvedArtwork {
  readonly index: number;
  readonly slot: ResolvedSlot;
  /**
   * The slots declared `per` the repeatable one that this occurrence was given, by name
   * (ADR 0160): the `::imagem` written after this `::lamina`. Each keeps its own range, so
   * where it sat among the slide's lines is still known.
   */
  readonly slots: Readonly<Record<string, ResolvedSlot>>;
  /** The required `per` slots this occurrence left unset; `compile` stamps only its frames. */
  readonly missingRequiredSlots: readonly string[];
  /**
   * The shared blocks this slide places among its own (ADR 0227), in the order written. Present
   * only when there is one, so a slide without anchors is the object it was.
   */
  readonly anchors?: readonly ResolvedAnchor[];
}

/** An empty directive inside a slide, before the shared block it places is known. */
interface PendingAnchor {
  readonly slot: string;
  /** The `{nome}` it names; absent, it places the next shared block of `slot` not yet placed. */
  readonly label?: string;
  readonly range: SourceRange;
}

/** An occurrence while the brief is still being read: its own slots arrive after it. */
interface OpenArtwork {
  readonly index: number;
  readonly slot: ResolvedSlot;
  readonly slots: Record<string, ResolvedSlot>;
  readonly missingRequiredSlots: string[];
}

/**
 * An occurrence a later directive may still belong to (ADR 0207): the slide, or a `per` slot
 * inside it. `children` is where a slot declared `per` this one goes; for the slide it is the
 * artwork's own `slots`.
 */
interface OpenOccurrence {
  readonly name: string;
  readonly slot: ResolvedSlot;
  readonly children: Record<string, ResolvedSlot>;
  readonly artwork: OpenArtwork;
}

export interface ResolvedBrief {
  readonly template: string;
  readonly formats: readonly string[];
  /** Every non-repeating slot that has a value, by name. */
  readonly slots: Readonly<Record<string, ResolvedSlot>>;
  readonly artworks: readonly ResolvedArtwork[];
  /** Deduplicated, in the order the brief referenced them — what `Scene.assets` wants. */
  readonly assets: readonly AssetRef[];
  /**
   * The required slots the brief left unset, in manifest order.
   *
   * The same thing `E_MISSING_REQUIRED_SLOT` reports, carried as *value* rather than only
   * as a diagnostic, because `compile` has to draw something for it (ADR 0035) and a stage
   * reads its predecessor's value, not its predecessor's problems. Empty is the normal
   * case and means the artwork is whole.
   */
  readonly missingRequiredSlots: readonly string[];
  /**
   * Each external slot's own file per format, by slot and then format (ADR 0222): the
   * `grafico.story.png` beside a cited `grafico.png`, which `compile` draws in that format in
   * place of the cited file. Present only when one was found, so a brief without one resolves
   * to the object it did.
   */
  readonly externalArt?: Readonly<Record<string, Readonly<Record<string, AssetRef>>>>;
  /**
   * The configuration a plugin file gave the name the brief wrote (ADR 0151): an alias's, or
   * the entry's `default` for the template's own name. Absent when no file configures it.
   */
  readonly configuration?: string;
  /**
   * The values the template is given (ADR 0153): the configuration's, with the ones the brief's
   * frontmatter sets over them (ADR 0226). Checked by `compile`, which warns at each one's range.
   * Absent when neither sets any.
   */
  readonly values?: SuppliedValues;
  /**
   * The colours the brief names under `colors:` (ADR 0233), name to hex, each entry checked:
   * a name a mark can write and a hex colour. `compile` hands them to the template as
   * `context.colors`. Absent when the brief names none, so such a brief resolves to the
   * object it did.
   */
  readonly colors?: Readonly<Record<string, string>>;
  /**
   * The brand that configuration draws (ADR 0155), whose kit `compile` hands the template in
   * place of the manifest's. Absent when it names none.
   */
  readonly brand?: string;
}

export interface ResolveOptions {
  readonly registry: TemplateRegistry;
  readonly assets: AssetResolver;
  /** `--template` on the CLI, for a brief whose frontmatter names none. */
  readonly template?: string;
  /**
   * `--formats` on the CLI, or the Export dialog's ticks: the formats this run wants.
   *
   * Not `template`'s rule, on purpose (ADR 0107). A template is one choice, so a flag can
   * only stand in for a brief that made none. A brief's `formats` is a set, and a run may
   * want part of it: with a list in the frontmatter, these narrow it — the brief's formats
   * that are also named here, in the brief's order. A format named here that the template
   * renders but the brief does not list is `E_FORMAT_NOT_IN_BRIEF`, so a run never widens
   * what the brief asked for. With no list in the frontmatter these are used as they are.
   * Each entry is checked against the manifest the way the frontmatter's are, so a format
   * the template does not render is `E_UNKNOWN_FORMAT` whichever of the two named it.
   */
  readonly formats?: readonly string[];
  /**
   * The slots the chosen template actually renders, when the caller knows them.
   *
   * A manifest says which slots may be set; only the template body says which are drawn,
   * and reading a template body is `compile`'s job, not this stage's. A caller that has
   * already parsed one passes the set and gets `W_UNUSED_SLOT` for a slot the brief filled
   * in for nothing; a caller that has not passes nothing and the warning stays silent
   * rather than being guessed at.
   */
  readonly renderedSlots?: readonly string[];
  /**
   * What answers a `::namespace/name` directive: the plugins' directives, when the caller
   * activated any. Absent, every namespaced directive is `E_UNKNOWN_DIRECTIVE`.
   */
  readonly directives?: DirectiveResolver;
  /**
   * The plugin files' configurations and aliases (TYTO-439). A name the brief writes is
   * looked up here first, so an alias renders its template with its configuration's values.
   * Absent, every name is a template's own.
   */
  readonly configurations?: TemplateConfigurations;
  /**
   * The run compiles a guide (ADR 0220): an external slot's art is what the designer is about
   * to paint, so why its cited file did not resolve is not asked. A guide is written for a
   * `.psd` no installed plugin decodes yet, the guide itself included (ADR 0223, note of
   * 2026-11-21); the slot still says `W_EXTERNAL_ART_MISSING`, which `tyto guide` hides.
   */
  readonly guide?: boolean;
}

/**
 * Reserved frontmatter keys: metadata about the brief, not slots of the template. `colors`
 * is the brief's own colours (ADR 0233), read by {@link briefColors}.
 */
const RESERVED = new Set(['template', 'formats', 'colors']);

/** What a mark's value may be (`MarkValue` in the brief grammar): `{cor:<name>}`. */
const COLOR_NAME = /^[a-zA-Z0-9_-]+$/u;

/**
 * The brief's `colors:` map (ADR 0233), each entry checked on its own: a name `{cor:<name>}`
 * can write and a hex colour. A refused entry is `W_BRIEF_COLOR_INVALID` at the key and the
 * others stand; a value that is no map at all is one warning. `undefined` when the brief
 * writes no `colors`, or none of its entries stands.
 */
function briefColors(
  written: unknown,
  range: SourceRange,
  report: (problem: Diagnostic) => void,
): Readonly<Record<string, string>> | undefined {
  if (written === undefined) return undefined;
  const refuse = (name: string, problem: string) => {
    report(diagnostic('W_BRIEF_COLOR_INVALID', { name, problem }, { range }));
  };
  if (written === null || typeof written !== 'object' || Array.isArray(written)) {
    refuse('colors', "is not a map of names to colours, as in colors: { vermelho: '#e30613' }");
    return undefined;
  }
  const colors: Record<string, string> = {};
  for (const [name, value] of Object.entries(written)) {
    if (!COLOR_NAME.test(name)) {
      refuse(name, 'is not a name a mark can write: letters, digits, - and _ only');
      continue;
    }
    const checked = checkValue({ type: 'color', default: '#000000' }, value);
    if ('problem' in checked) {
      refuse(name, checked.problem);
      continue;
    }
    colors[name] = checked.value as string;
  }
  return Object.keys(colors).length === 0 ? undefined : colors;
}

function plainText(text: RichText): string {
  return text
    .map((inline) => {
      switch (inline.kind) {
        case 'text':
          return inline.value;
        case 'break':
          return '\n';
        default:
          return plainText(inline.children);
      }
    })
    .join('');
}

function unknownSlot(
  name: string,
  manifest: TemplateManifest,
  range: SourceRange | undefined,
): Diagnostic {
  const declared = Object.keys(manifest.slots);
  const suggestion = didYouMean(name, declared);
  return diagnostic(
    'E_UNKNOWN_SLOT',
    { slot: name, template: manifest.name, declared: declared.join(', ') },
    {
      ...(range === undefined ? {} : { range }),
      ...(suggestion === undefined ? {} : { hint: `Did you mean '${suggestion}'?` }),
    },
  );
}

function isPlaceholderValue(slot: ResolvedSlot): boolean {
  return slot.value.kind === 'image' && isExternalArtPlaceholder(slot.value.asset);
}

/** A run of lines as a block, or nothing when the run is empty. */
function textBlocks(text: RichText): SlideBlock[] {
  const first = text[0];
  const last = text[text.length - 1];
  if (first === undefined || last === undefined) return [];
  return [{ kind: 'text', text, range: sourceRange(first.range.start, last.range.end) }];
}

/**
 * A `multiple` slot's first line is its value and the rest is the slide's body. The parser
 * joins the directive's lines with a `Break` and puts none before the first, so the first
 * top-level break is where the path ends, whether it was written on the directive's line or
 * on the first indented one.
 */
function firstLine(text: RichText): { readonly line: RichText; readonly rest: RichText } {
  const at = text.findIndex((inline) => inline.kind === 'break');
  return at === -1
    ? { line: text, rest: [] }
    : { line: text.slice(0, at), rest: text.slice(at + 1) };
}

function badValue(slot: string, problem: string, range: SourceRange | undefined): Diagnostic {
  return diagnostic('E_BAD_SLOT_VALUE', { slot, problem }, range === undefined ? {} : { range });
}

/**
 * Inline markup a frontmatter scalar cannot express, and the shortest way to name it.
 *
 * A frontmatter value is YAML, so it reaches a rich-text slot as one run of plain text:
 * `titulo: Direito **Constitucional**` renders the asterisks, where the same words after
 * `::titulo` come out bold. Accepting the scalar stays — `docs/brief-language.md` calls the
 * frontmatter "metadata and scalar slots" and a one-line title is why — so the answer is to
 * say so rather than to refuse it or to parse it (TYTO-59).
 *
 * Deliberately conservative, and it has to be: `core` may not import `brief-lang`, so this
 * is a second and cruder reader of the same syntax. A warning that fired on `2 * 3` would
 * be worse than no warning at all, so a lone `*` is not italic — italic takes two, a mark
 * takes its closer, and nothing here guesses.
 */
const FRONTMATTER_MARKUP: readonly (readonly [RegExp, string])[] = [
  [/\*\*/u, '**'],
  [/\*[^*]*\*/u, '*'],
  [/\{[a-zA-Z_][a-zA-Z0-9_-]*:[^}]*\}[\s\S]*\{\/\}/u, '{key:value}…{/}'],
  [/\\$/u, '\\'],
];

function markupIn(plain: string): string | undefined {
  return FRONTMATTER_MARKUP.find(([pattern]) => pattern.test(plain))?.[1];
}

/**
 * `plain` with every `**…**` and `{key:value}…{/}` that template-kit's `richTextOfPlain`
 * would draw replaced by its inner text, for a slot whose manifest says `frontmatterMarks`
 * (TYTO-622). What is left is what that template still shows as written, so `markupIn` on it
 * warns about exactly that: an italic, a trailing `\`, a `**` that closes nothing.
 *
 * A second copy of the kit's subset, and it has to be: `core` may not import the kit. The
 * rules are the kit's, kept the same: plain inner text, not empty, no line break, and no `{`
 * inside a mark.
 */
function withoutReadMarks(plain: string): string {
  let rest = '';
  let at = 0;
  while (at < plain.length) {
    if (plain.startsWith('**', at)) {
      const close = plain.indexOf('**', at + 2);
      const inner = close < 0 ? '' : plain.slice(at + 2, close);
      if (inner !== '' && !inner.includes('\n')) {
        rest += inner;
        at = close + 2;
        continue;
      }
    }
    const opening = /^\{([\p{L}\d-]+):([^{}\n]+)\}/u.exec(plain.slice(at));
    if (opening !== null) {
      const contentStart = at + opening[0].length;
      const close = plain.indexOf('{/}', contentStart);
      const inner = close < 0 ? '' : plain.slice(contentStart, close);
      if (inner !== '' && !inner.includes('\n') && !inner.includes('{')) {
        rest += inner;
        at = close + 3;
        continue;
      }
    }
    rest += plain[at];
    at += 1;
  }
  return rest;
}

/** What the brief said a slot is, before the manifest has had its say. */
interface Candidate {
  readonly name: string;
  readonly text: RichText;
  readonly adjustments: readonly ResolvedAdjustment[];
  readonly range: SourceRange;
  /**
   * Where the name was written, which is not always where the value was.
   *
   * A wrong slot name is a problem with the name: `::rodape` followed by three lines of
   * body is one misspelled word, and `range` would underline all four lines. A frontmatter
   * key is its own name, so there the two spans are the same one.
   */
  readonly nameRange: SourceRange;
}

function candidateOf(directive: Directive): Candidate {
  return {
    name: directive.name,
    text: directive.body,
    adjustments: directive.adjustments.map((adjustment) => ({
      name: adjustment.name,
      ...(adjustment.value === undefined ? {} : { value: adjustment.value }),
      range: adjustment.range,
    })),
    range: directive.range,
    nameRange: directive.nameRange,
  };
}

/** A frontmatter scalar reaches a rich-text slot as one run of text spanning its key. */
function scalarCandidate(name: string, value: string, range: SourceRange): Candidate {
  return {
    name,
    text: [{ kind: 'text', value, range }],
    adjustments: [],
    range,
    nameRange: range,
  };
}

/** A shared block's name (ADR 0227): one a person types again in each slide's anchor. */
const BLOCK_LABEL = /^[\p{L}\p{N}_-]+$/u;

class Resolver {
  private readonly problems: Diagnostic[] = [];
  private readonly slots = new Map<string, ResolvedSlot>();
  private readonly artworks: OpenArtwork[] = [];
  private readonly assets = new Map<string, AssetRef>();
  private readonly missingRequired: string[] = [];
  /** Each occurrence's body in order, by index; kept only when a slot is `multiple`. */
  private readonly blocks = new Map<number, SlideBlock[]>();
  private readonly placesAmongLines: boolean;
  /**
   * The occurrences still open, outermost first: the last slide, then the `per` slot written
   * last inside it, and so on (ADR 0207). A directive belongs to the nearest one of its
   * parent; reaching it closes everything opened inside it since.
   */
  private open: OpenOccurrence[] = [];
  /** Every occurrence below the slide, by slot name, for `required` at depth. */
  private readonly nested = new Map<string, OpenOccurrence[]>();
  /**
   * A `multiple` list slot's values inside one parent, keyed by the first of them — the one
   * the parent holds under the slot's name (ADR 0207, note of 2026-11-16).
   */
  private readonly siblings = new Map<ResolvedSlot, ResolvedSlot[]>();
  /**
   * Where `::comum` closed the slides (ADR 0225): after it a `shared` slot is shared and drawn
   * below every slide's own blocks, and a slide or a slide's own slot has no slide to open or
   * join. Undefined while the slides are open.
   */
  private closedAt: SourceRange | undefined;
  /** Each slide's anchors as written, by slide index (ADR 0227); placed in `finish`. */
  private readonly pendingAnchors = new Map<number, PendingAnchor[]>();
  /** Each slide's anchors once placed, by slide index. */
  private readonly anchors = new Map<number, ResolvedAnchor[]>();
  /** Each external slot's own file per format (ADR 0222), for `ResolvedBrief.externalArt`. */
  private readonly externalArt = new Map<string, Readonly<Record<string, AssetRef>>>();
  /**
   * The formats this run renders, which an external slot's copies are looked for in. Set once
   * they are known, before the first slot is taken.
   */
  formats: readonly string[] = [];

  constructor(
    private readonly manifest: TemplateManifest,
    private readonly options: ResolveOptions,
  ) {
    this.placesAmongLines = Object.entries(manifest.slots).some(
      ([name, slot]) => slot.multiple === true && !listsOccurrences(manifest, name),
    );
  }

  report(problem: Diagnostic): void {
    this.problems.push(problem);
  }

  get diagnostics(): readonly Diagnostic[] {
    return this.problems;
  }

  /**
   * Turns one thing the brief said into a slot value, or into the reason it is not one.
   *
   * Both halves of a brief land here: a `::directive` and a frontmatter key differ in
   * where they came from and in nothing else by the time the manifest is asked.
   */
  async take(candidate: Candidate, fromFrontmatter: boolean): Promise<void> {
    const slot = this.manifest.slots[candidate.name];
    if (slot === undefined) {
      this.report(unknownSlot(candidate.name, this.manifest, candidate.nameRange));
      return;
    }

    // Shared or a slide's own (ADR 0225): before the first slide, in the frontmatter or after
    // `::comum` there is no slide to own it, so the value is the brief's, like a slot without
    // `per`. Anywhere else it is the slide's own, as a `per` slot always was.
    const shared =
      slot.shared === true &&
      (fromFrontmatter || this.artworks.length === 0 || this.closedAt !== undefined);

    if (this.closedAt !== undefined && !shared && (slot.repeat || slot.per !== undefined)) {
      this.report(
        badValue(
          candidate.name,
          slot.repeat
            ? `is written after '::${CLOSES_SLIDES}', which closes the slides; a new '${candidate.name}' goes above it`
            : `belongs to a '${slot.per}', and '::${CLOSES_SLIDES}' above it closes the slides`,
          candidate.range,
        ),
      );
      return;
    }

    if (slot.per !== undefined && fromFrontmatter && !shared) {
      this.report(
        badValue(
          candidate.name,
          `belongs to each '${slot.per}' and is written as a ::directive after it, not in the frontmatter`,
          candidate.range,
        ),
      );
      return;
    }

    if (slot.repeat && fromFrontmatter) {
      this.report(
        badValue(
          candidate.name,
          'a repeatable slot is set with a ::directive, not in the frontmatter',
          candidate.range,
        ),
      );
      return;
    }

    if (
      slot.multiple === true &&
      slot.per !== undefined &&
      !listsOccurrences(this.manifest, candidate.name)
    ) {
      await this.takeAmongLines(candidate, slot, slot.per);
      return;
    }

    // An empty directive of a shared slot inside a slide places a shared block there (ADR 0227).
    if (
      slot.shared === true &&
      !shared &&
      !fromFrontmatter &&
      slot.type === 'rich-text' &&
      plainText(candidate.text).trim() === ''
    ) {
      this.anchor(candidate);
      return;
    }

    const adjustments = this.checkAdjustments(candidate, slot);
    const value = await this.valueOf(candidate, slot, fromFrontmatter);
    if (value === undefined) return;

    const resolved: ResolvedSlot = {
      name: candidate.name,
      value,
      adjustments,
      range: candidate.range,
    };

    if (slot.repeat) {
      const index = this.artworks.length;
      const artwork: OpenArtwork = { index, slot: resolved, slots: {}, missingRequiredSlots: [] };
      this.artworks.push(artwork);
      this.open = [{ name: candidate.name, slot: resolved, children: artwork.slots, artwork }];
      if (this.placesAmongLines && value.kind === 'rich-text') {
        this.blocks.set(index, textBlocks(value.text));
      }
      return;
    }

    if (slot.per !== undefined && !shared) {
      this.takeForOccurrence(resolved, slot.per);
      return;
    }

    const first = this.slots.get(candidate.name);
    // Several shared blocks of one kind (ADR 0227) are a list, as a slide's own are.
    const listed = slot.shared === true && slot.multiple === true;
    if (first !== undefined && listed) {
      this.addSibling(first, resolved, 'the shared blocks');
      return;
    }
    if (first !== undefined) {
      this.report(
        badValue(
          candidate.name,
          'is set more than once, and only a repeatable slot may be',
          candidate.range,
        ),
      );
      return;
    }
    this.slots.set(candidate.name, resolved);
    if (listed) this.siblings.set(resolved, [resolved]);
  }

  /**
   * An empty directive of a shared slot inside a slide (ADR 0227): kept as written, and placed
   * in `finish`, once every shared block is known — one written after `::comum` included. It
   * takes no adjustment but `{nome}`; a weight goes on the shared block it places.
   */
  private anchor(candidate: Candidate): void {
    const slide = this.artworks[this.artworks.length - 1];
    if (slide === undefined) return;
    let label: string | undefined;
    for (const adjustment of candidate.adjustments) {
      if (adjustment.name !== BLOCK_NAME) {
        this.badBlockName(
          candidate.name,
          `with no text places a shared block, and takes no '{${adjustment.name}}': it goes on the shared block`,
          adjustment.range,
        );
        continue;
      }
      if (this.validLabel(candidate.name, adjustment)) label = adjustment.value;
    }
    const pending = this.pendingAnchors.get(slide.index) ?? [];
    pending.push({
      slot: candidate.name,
      ...(label === undefined ? {} : { label }),
      range: candidate.range,
    });
    this.pendingAnchors.set(slide.index, pending);
    // An anchor is one of this slide's blocks: what follows still belongs to the slide.
    this.open = this.open.slice(0, 1);
  }

  /** `{nome: x}` with a name a person can write again in an anchor; reported otherwise. */
  private validLabel(slot: string, adjustment: ResolvedAdjustment): boolean {
    if (adjustment.value !== undefined && BLOCK_LABEL.test(adjustment.value)) return true;
    this.badBlockName(
      slot,
      `needs a name of letters, digits, '-' or '_' in '{${BLOCK_NAME}: …}', as in {${BLOCK_NAME}: vagas}`,
      adjustment.range,
    );
    return false;
  }

  private badBlockName(slot: string, problem: string, range: SourceRange): void {
    this.report(diagnostic('E_BAD_BLOCK_NAME', { slot, problem }, { range }));
  }

  /**
   * Every slide's anchors, matched to the shared blocks they place (ADR 0227): by name, or
   * without one the first shared block of that slot the slide has not placed yet. A name no
   * shared block carries, a slot with no shared block left, or a block placed twice on one
   * slide is reported at the anchor, and that anchor places nothing.
   */
  private placeAnchors(): void {
    const labelled = new Map<string, Map<string, ResolvedSlot>>();
    for (const [name, first] of this.slots) {
      if (this.manifest.slots[name]?.shared !== true) continue;
      const byLabel = new Map<string, ResolvedSlot>();
      for (const block of this.siblings.get(first) ?? [first]) {
        const label = block.adjustments.find((item) => item.name === BLOCK_NAME);
        if (label?.value === undefined) continue;
        if (byLabel.has(label.value)) {
          this.badBlockName(
            name,
            `names a second shared block '${label.value}'; each name is given once`,
            label.range,
          );
          continue;
        }
        byLabel.set(label.value, block);
      }
      labelled.set(name, byLabel);
    }

    for (const [index, pending] of this.pendingAnchors) {
      const placed: ResolvedAnchor[] = [];
      const used = new Set<ResolvedSlot>();
      for (const anchor of pending) {
        const first = this.slots.get(anchor.slot);
        const all = first === undefined ? [] : (this.siblings.get(first) ?? [first]);
        let target: ResolvedSlot | undefined;
        if (anchor.label !== undefined) {
          target = labelled.get(anchor.slot)?.get(anchor.label);
          if (target === undefined) {
            const names = [...(labelled.get(anchor.slot)?.keys() ?? [])];
            this.badBlockName(
              anchor.slot,
              `with no text places the shared block '${anchor.label}', and no shared '::${anchor.slot}' is named so` +
                (names.length === 0 ? '' : `; named: ${names.join(', ')}`),
              anchor.range,
            );
            continue;
          }
        } else {
          target = all.find((block) => !used.has(block));
          if (target === undefined) {
            this.badBlockName(
              anchor.slot,
              all.length === 0
                ? `with no text places a shared block, and no '::${anchor.slot}' is written outside the slides`
                : `with no text places the next shared block, and every shared '::${anchor.slot}' is already placed on this slide`,
              anchor.range,
            );
            continue;
          }
        }
        if (used.has(target)) {
          this.badBlockName(
            anchor.slot,
            'places a shared block a second time on this slide; each goes in one place',
            anchor.range,
          );
          continue;
        }
        used.add(target);
        placed.push({ slot: target, range: anchor.range });
      }
      if (placed.length > 0) this.anchors.set(index, placed);
    }
  }

  /**
   * `::comum`: closes the slides (ADR 0225). What is written after it is no slide's — a
   * `shared` slot is shared and drawn below every slide's own blocks — and a new slide or a
   * slide's own slot is refused there. It takes no text and no adjustments; when it carries
   * some they are refused at their own range and the line still closes the slides, because
   * that is what it was written for. Where there are no slides to close — a template with no
   * repeatable slot, before the first slide, or a second time — it is refused and closes
   * nothing, so the rest of the brief reads as written.
   */
  closeSlides(directive: Directive): void {
    const problem = (text: string, range: SourceRange): void => {
      this.report(diagnostic('E_BAD_COMUM', { problem: text }, { range }));
    };
    const repeatable = Object.entries(this.manifest.slots).find(([, slot]) => slot.repeat)?.[0];
    if (repeatable === undefined) {
      problem(
        `closes the slides, and template '${this.manifest.name}' has no repeatable slot`,
        directive.nameRange,
      );
      return;
    }
    if (this.closedAt !== undefined) {
      problem('is written a second time, and the slides close once', directive.nameRange);
      return;
    }
    if (this.artworks.length === 0) {
      problem(`closes the slides, and no '::${repeatable}' comes before it`, directive.nameRange);
      return;
    }
    const first = directive.body[0];
    const last = directive.body[directive.body.length - 1];
    if (first !== undefined && last !== undefined && plainText(directive.body).trim() !== '') {
      problem(
        'takes no text: what follows it is written as the directives it is',
        sourceRange(first.range.start, last.range.end),
      );
    }
    for (const adjustment of directive.adjustments) {
      problem(`takes no adjustments, and '{${adjustment.name}}' is one`, adjustment.range);
    }
    this.closedAt = directive.range;
    this.open = [];
  }

  /**
   * A `per` slot's value goes to the nearest open occurrence of the slot it names (ADR 0160,
   * ADR 0207): for a slide's own slot, the slide written last before it; for one that names
   * another `per` slot, the `::bloco` written last inside that slide. Reaching the parent
   * closes what was opened inside it since, so `::lamina` / `::bloco` / `::nota` /
   * `::paragrafo` has no `bloco` open for the paragraph when `nota` belongs to the slide.
   *
   * Checked after the value, on purpose: a missing file is reported at this line whether or
   * not the line also has no parent to belong to, so one pass names both problems.
   */
  private takeForOccurrence(resolved: ResolvedSlot, owner: string): void {
    const parent = this.openParent(resolved, owner);
    if (parent === undefined) return;
    const which =
      this.open.length === 1 ? `${owner} ${parent.artwork.index + 1}` : `this '${owner}'`;
    const first = parent.children[resolved.name];
    if (first !== undefined && listsOccurrences(this.manifest, resolved.name)) {
      if (!this.addSibling(first, resolved, which)) return;
    } else if (first !== undefined) {
      this.report(
        badValue(
          resolved.name,
          `is set more than once for ${which}, and each '${owner}' takes one`,
          resolved.range,
        ),
      );
      return;
    }
    if (first === undefined) {
      parent.children[resolved.name] = resolved;
      if (listsOccurrences(this.manifest, resolved.name)) this.siblings.set(resolved, [resolved]);
    }
    const occurrence: OpenOccurrence = {
      name: resolved.name,
      slot: resolved,
      children: {},
      artwork: parent.artwork,
    };
    this.open.push(occurrence);
    const all = this.nested.get(resolved.name) ?? [];
    all.push(occurrence);
    this.nested.set(resolved.name, all);
  }

  /**
   * One more value of a `multiple` list slot inside the parent that holds `first`, unless the
   * manifest's `max` is reached: then it is refused at its own line, as a slot set twice is.
   */
  private addSibling(first: ResolvedSlot, resolved: ResolvedSlot, which: string): boolean {
    const list = this.siblings.get(first) ?? [first];
    const max = this.manifest.slots[resolved.name]?.max;
    if (max !== undefined && list.length >= max) {
      this.report(
        badValue(
          resolved.name,
          `appears more than ${max} times in ${which}, and the manifest allows ${max}`,
          resolved.range,
        ),
      );
      return false;
    }
    list.push(resolved);
    this.siblings.set(first, list);
    return true;
  }

  /** The nearest open occurrence of `owner`, with everything opened inside it closed. */
  private openParent(resolved: ResolvedSlot, owner: string): OpenOccurrence | undefined {
    for (let index = this.open.length - 1; index >= 0; index -= 1) {
      const occurrence = this.open[index];
      if (occurrence?.name !== owner) continue;
      this.open.length = index + 1;
      return occurrence;
    }
    const problem =
      this.manifest.slots[owner]?.repeat === true
        ? `belongs to a '${owner}' and is written after one, and no '${owner}' comes before it`
        : `belongs to a '${owner}' and is written inside one, and no '${owner}' is open above it`;
    this.report(badValue(resolved.name, problem, resolved.range));
    return undefined;
  }

  private ownerOf(resolved: ResolvedSlot, owner: string): OpenArtwork | undefined {
    const occurrence = this.artworks[this.artworks.length - 1];
    if (occurrence === undefined) {
      this.report(
        badValue(
          resolved.name,
          `belongs to a '${owner}' and is written after one, and no '${owner}' comes before it`,
          resolved.range,
        ),
      );
    }
    return occurrence;
  }

  /**
   * A `multiple` slot's value, placed among its slide's lines (ADR 0160, amended 2026-10-31).
   *
   * Its first line is the value and is reported at that line; the lines under it continue the
   * slide's body, and stay the slide's even when the picture is refused, because the text was
   * written for the slide and not for the picture. The first one also fills the slot under its
   * name, so `required` and a template that reads one picture see what they saw before.
   */
  private async takeAmongLines(candidate: Candidate, slot: Slot, owner: string): Promise<void> {
    const { line, rest } = firstLine(candidate.text);
    const lastOfLine = line[line.length - 1];
    const head: Candidate = {
      ...candidate,
      text: line,
      range: sourceRange(candidate.range.start, lastOfLine?.range.end ?? candidate.range.end),
    };
    const adjustments = this.checkAdjustments(head, slot);
    const value = await this.valueOf(head, slot, false);

    const resolved: ResolvedSlot | undefined =
      value === undefined ? undefined : { name: head.name, value, adjustments, range: head.range };
    const occurrence =
      resolved === undefined
        ? this.artworks[this.artworks.length - 1]
        : this.ownerOf(resolved, owner);
    if (occurrence === undefined) return;
    // A picture among the slide's lines is the slide's own: it closes any block open inside it.
    this.open.length = Math.min(this.open.length, 1);

    const blocks = this.blocks.get(occurrence.index) ?? [];
    if (resolved !== undefined) {
      if (!(resolved.name in occurrence.slots)) occurrence.slots[resolved.name] = resolved;
      blocks.push({ kind: 'slot', slot: resolved });
    }
    blocks.push(...textBlocks(rest));
    this.blocks.set(occurrence.index, blocks);
  }

  private checkAdjustments(candidate: Candidate, slot: Slot): readonly ResolvedAdjustment[] {
    const kept: ResolvedAdjustment[] = [];

    for (const adjustment of candidate.adjustments) {
      // Reserved on every slot (ADR 0227): it names a shared block, and only a shared slot has one.
      if (adjustment.name === BLOCK_NAME) {
        if (slot.shared !== true) {
          this.badBlockName(
            candidate.name,
            `is not shared by the slides, so '{${BLOCK_NAME}}' has nothing to name`,
            adjustment.range,
          );
          continue;
        }
        if (this.validLabel(candidate.name, adjustment)) kept.push(adjustment);
        continue;
      }
      const declared = this.manifest.adjustments[adjustment.name];
      if (declared === undefined || !declared.applies.includes(candidate.name)) {
        const usable = Object.entries(this.manifest.adjustments)
          .filter(([, entry]) => entry.applies.includes(candidate.name))
          .map(([name]) => name);
        this.report(
          diagnostic(
            'E_BAD_ADJUSTMENT',
            {
              adjustment: adjustment.name,
              slot: candidate.name,
              declared: usable.length === 0 ? 'none' : usable.join(', '),
            },
            { range: adjustment.range },
          ),
        );
        continue;
      }

      if (declared.type === 'enum') {
        const value = adjustment.value ?? declared.default;
        if (value === undefined) {
          this.report(
            badValue(
              candidate.name,
              `adjustment '${adjustment.name}' needs a value, as in {${adjustment.name}: ${declared.values?.[0] ?? 'x'}}`,
              adjustment.range,
            ),
          );
          continue;
        }
        if (declared.values !== undefined && !declared.values.includes(value)) {
          this.report(
            badValue(
              candidate.name,
              `adjustment '${adjustment.name}' does not accept '${value}'; it accepts ${declared.values.join(', ')}`,
              adjustment.range,
            ),
          );
          continue;
        }
      } else if (adjustment.value !== undefined) {
        this.report(
          badValue(
            candidate.name,
            `adjustment '${adjustment.name}' is a flag and takes no value`,
            adjustment.range,
          ),
        );
        continue;
      }

      kept.push(adjustment);
    }

    // `slot` is read for its side of the contract only; the manifest already checked that
    // every `applies` entry names a declared slot, so nothing here re-derives that.
    void slot;
    return kept;
  }

  private async valueOf(
    candidate: Candidate,
    slot: Slot,
    fromFrontmatter: boolean,
  ): Promise<SlotValue | undefined> {
    const plain = plainText(candidate.text).trim();

    switch (slot.type) {
      case 'rich-text': {
        // What the template draws, and so what `min` and `max` count: a directive's text
        // arrives with its marks already read, and a frontmatter value whose template reads
        // its marks is counted the same way. Counting the `{cor:azul}` and `{/}` too refused a
        // two-mark title that fit as a directive, and the template drew its default in its
        // place, with no colour at all (TYTO-634).
        const drawn =
          fromFrontmatter && slot.frontmatterMarks === true ? withoutReadMarks(plain) : plain;
        const markup = fromFrontmatter ? markupIn(drawn) : undefined;
        if (markup !== undefined) {
          this.report(
            diagnostic(
              'W_MARKUP_IN_FRONTMATTER',
              { slot: candidate.name, markup },
              { range: candidate.range },
            ),
          );
        }

        // Both ends, and both errors. `min` and `max` are one documented pair counting
        // characters here and occurrences on a repeatable slot, and the repeatable branch
        // in `finish()` already reports both ends with `E_BAD_SLOT_VALUE`. Leaving this
        // one end unenforced was a rule the manifest accepted and nothing applied
        // (TYTO-67); making it a warning instead would have given one pair three
        // behaviours across two slot kinds.
        // On a `multiple` slot the pair counts occurrences per parent instead (ADR 0207).
        const countsCharacters = !slot.repeat && slot.multiple !== true;
        if (countsCharacters && slot.min !== undefined && drawn.length < slot.min) {
          this.report(
            badValue(
              candidate.name,
              `is ${drawn.length} characters and the manifest needs ${slot.min}`,
              candidate.range,
            ),
          );
          return undefined;
        }

        if (countsCharacters && slot.max !== undefined && drawn.length > slot.max) {
          this.report(
            badValue(
              candidate.name,
              `is ${drawn.length} characters and the manifest allows ${slot.max}`,
              candidate.range,
            ),
          );
          return undefined;
        }
        return { kind: 'rich-text', text: candidate.text };
      }

      case 'enum': {
        if (slot.values !== undefined && !slot.values.includes(plain)) {
          this.report(
            badValue(
              candidate.name,
              `'${plain}' is not one of ${slot.values.join(', ')}`,
              candidate.range,
            ),
          );
          return undefined;
        }
        return { kind: 'enum', value: plain };
      }

      case 'image': {
        const asset = await this.options.assets.resolve(plain);
        if (slot.external !== undefined) {
          return this.externalArtValue(candidate.name, plain, asset, candidate.range);
        }
        if (asset === undefined) {
          const explained = this.options.assets.explain?.(plain);
          this.report(
            explained === undefined
              ? diagnostic(
                  'E_ASSET_NOT_FOUND',
                  { path: plain, searched: searchedIn(this.options.assets) },
                  { range: candidate.range },
                )
              : candidate.range === undefined
                ? explained
                : { ...explained, range: candidate.range },
          );
          return undefined;
        }
        this.assets.set(asset.id, asset);
        return { kind: 'image', asset };
      }

      default:
        return undefined;
    }
  }

  /**
   * A configuration's editor rules, tighter than the manifest's (TYTO-440). Past one is a
   * warning and the value stays: the manifest's `max` is the limit the template was drawn
   * for, and it already refused anything past that.
   */
  checkConfiguredLimits(brief: BriefDefaults, configuration: string): void {
    for (const [name, limit] of Object.entries(brief.editor)) {
      const slot = this.manifest.slots[name];
      if (slot === undefined) continue;
      let count: number;
      let range: SourceRange | undefined;
      if (slot.repeat) {
        const occurrences = this.artworks.filter((artwork) => artwork.slot.name === name);
        count = occurrences.length;
        range = occurrences[limit.max]?.slot.range;
      } else {
        const resolved = this.slots.get(name);
        if (resolved?.value.kind !== 'rich-text') continue;
        count = plainText(resolved.value.text).trim().length;
        range = resolved.range;
      }
      if (count <= limit.max) continue;
      this.report(
        diagnostic(
          'W_SLOT_OVER_CONFIGURED_LIMIT',
          {
            slot: name,
            measured: measured(slot, count),
            template: this.manifest.name,
            configuration,
            max: limit.max,
          },
          range === undefined ? {} : { range },
        ),
      );
    }
  }

  /** A configuration's slot defaults, for the slots the brief left unset: the brief wins. */
  fillDefaults(brief: BriefDefaults): void {
    for (const [name, value] of Object.entries(brief.slots)) {
      if (this.slots.has(name) || this.manifest.slots[name] === undefined) continue;
      if (value.kind === 'image') this.assets.set(value.asset.id, value.asset);
      this.slots.set(name, { name, value, adjustments: [] });
    }
  }

  /**
   * An external slot's value: the cited file, with each format's own copy looked for beside
   * it (ADR 0222). Only external slots are probed, one more question to the asset port per
   * rendered format, so a brief's other pictures cost what they did.
   *
   * Art painted elsewhere arrives later by design (ADR 0220): when the cited file is not
   * there the slot takes a placeholder the template places as usual, and `compile` draws it
   * as a box in every format that has no copy of its own. A warning says so only when such a
   * format remains; one copy per format is a whole set of art.
   */
  private async externalArtValue(
    name: string,
    reference: string,
    cited: AssetRef | undefined,
    range: SourceRange | undefined,
  ): Promise<SlotValue> {
    // The cited file first, so `assets` keeps the order the brief referenced them in.
    if (cited !== undefined) this.assets.set(cited.id, cited);
    const copies: Record<string, AssetRef> = {};
    // Asked after the cited file resolved: the port that split a `#` off says where (ADR 0223).
    const layer = this.options.assets.layerOf?.(reference);
    for (const format of this.formats) {
      const variant = externalArtVariant(reference, format, layer);
      if (variant === undefined) continue;
      const copy = await this.options.assets.resolve(variant);
      if (copy !== undefined) copies[format] = copy;
      else this.reportExplained(variant, range);
    }
    const found = Object.values(copies);
    if (found.length > 0) this.externalArt.set(name, copies);
    else this.externalArt.delete(name);
    for (const copy of found) this.assets.set(copy.id, copy);

    if (cited !== undefined) return { kind: 'image', asset: cited };
    const bare = this.formats.filter((format) => copies[format] === undefined);
    // A file that is there and cannot be drawn (no decoder, a decode that failed, a folder not
    // trusted) says so as a plain slot does (ADR 0223), and the box still stands in for it.
    // Only while a format would draw it: one copy per format is a whole set of art.
    if (bare.length > 0 && !this.reportExplained(reference, range)) {
      const where = `'${reference}' was not found in ${searchedIn(this.options.assets)}`;
      this.reportExternalArtMissing(
        name,
        bare.length === this.formats.length ? where : `${where} for ${listed(bare)}`,
        range,
      );
    }
    return { kind: 'image', asset: externalArtPlaceholder(name) };
  }

  /**
   * Reports why an external slot's `reference` resolved to nothing, when the asset port knows
   * better than "not there"; `false` when it does not, or in a guide, where the art is empty.
   */
  private reportExplained(reference: string, range: SourceRange | undefined): boolean {
    if (this.options.guide === true) return false;
    const explained = this.options.assets.explain?.(reference);
    if (explained === undefined) return false;
    this.report(range === undefined ? explained : { ...explained, range });
    return true;
  }

  private reportExternalArtMissing(
    slot: string,
    reason: string,
    range: SourceRange | undefined,
  ): void {
    this.report(
      diagnostic(
        'W_EXTERNAL_ART_MISSING',
        { slot, template: this.manifest.name, reason },
        range === undefined ? {} : { range },
      ),
    );
  }

  /** Manifest defaults, the required slots nobody set, and the repeat count. */
  finish(fallbackRange: SourceRange | undefined): void {
    this.placeAnchors();
    for (const [name, slot] of Object.entries(this.manifest.slots)) {
      if (slot.per !== undefined) {
        this.finishPerOccurrence(name, slot);
        continue;
      }
      // An external slot nobody set is art not painted yet, not a hole (ADR 0220): it is
      // drawn as an outlined box, so it neither stamps the frame nor counts as missing.
      if (slot.external !== undefined && !this.slots.has(name)) {
        this.reportExternalArtMissing(name, 'the brief names no file', fallbackRange);
        this.slots.set(name, {
          name,
          value: { kind: 'image', asset: externalArtPlaceholder(name) },
          adjustments: [],
        });
        continue;
      }
      if (slot.default !== undefined && !this.slots.has(name) && !slot.repeat) {
        this.slots.set(name, {
          name,
          value: { kind: 'enum', value: slot.default },
          adjustments: [],
        });
        continue;
      }

      const set = slot.repeat ? this.artworks.length > 0 : this.slots.has(name);
      if (slot.required && !set) {
        this.missingRequired.push(name);
        this.report(
          diagnostic(
            'E_MISSING_REQUIRED_SLOT',
            { template: this.manifest.name, slot: name },
            fallbackRange === undefined ? {} : { range: fallbackRange },
          ),
        );
      }

      if (slot.repeat) {
        const count = this.artworks.length;
        if (slot.min !== undefined && count < slot.min) {
          // Too few occurrences has no occurrence to point at — zero of them is the
          // usual case — so it borrows the same fallback `E_MISSING_REQUIRED_SLOT`
          // uses. A span covering the frontmatter beats a diagnostic an editor cannot
          // place anywhere at all.
          this.report(
            badValue(
              name,
              `appears ${count} times and the manifest needs ${slot.min}`,
              fallbackRange,
            ),
          );
        }
        if (slot.max !== undefined && count > slot.max) {
          this.report(
            badValue(
              name,
              `appears ${count} times and the manifest allows ${slot.max}`,
              this.artworks[slot.max]?.slot.range,
            ),
          );
        }
      }
    }

    const rendered = this.options.renderedSlots;
    if (rendered !== undefined) {
      const perOccurrence = [
        ...this.artworks.flatMap((artwork) => Object.entries(artwork.slots)),
        ...[...this.nested.values()].flatMap((all) =>
          all.flatMap((occurrence) => Object.entries(occurrence.children)),
        ),
        ...[...this.siblings.values()].flatMap((list) =>
          list.slice(1).map((sibling): [string, ResolvedSlot] => [sibling.name, sibling]),
        ),
      ];
      for (const [name, resolved] of [...this.slots, ...perOccurrence]) {
        if (rendered.includes(name)) continue;
        // A placeholder nobody wrote is not a value the brief filled in for nothing.
        if (resolved.range === undefined && isPlaceholderValue(resolved)) continue;
        this.report(
          diagnostic(
            'W_UNUSED_SLOT',
            { slot: name, template: this.manifest.name },
            resolved.range === undefined ? {} : { range: resolved.range },
          ),
        );
      }
    }
  }

  /**
   * A required `per` slot is required on every occurrence, and the hole is that slide's: the
   * diagnostic points at its `::lamina` and only its frames are stamped (ADR 0035, ADR 0160).
   * With no occurrence at all there is no slide to be missing anything, and the repeatable
   * slot's own `min` or `required` says so.
   */
  private finishPerOccurrence(name: string, slot: Slot): void {
    if (!slot.required) return;
    // A shared value stands in on every slide that wrote none of its own (ADR 0225).
    if (slot.shared === true && this.slots.has(name)) return;
    if (slot.per !== undefined && this.manifest.slots[slot.per]?.repeat !== true) {
      this.finishNested(name, slot.per);
      return;
    }
    for (const occurrence of this.artworks) {
      if (name in occurrence.slots) continue;
      occurrence.missingRequiredSlots.push(name);
      this.report(
        diagnostic(
          'E_MISSING_REQUIRED_SLOT',
          { template: this.manifest.name, slot: name },
          occurrence.slot.range === undefined ? {} : { range: occurrence.slot.range },
        ),
      );
    }
  }

  /**
   * A required slot below the slide is required inside every occurrence of its parent, and is
   * reported at that parent's line; the slide holding it is the one whose frames carry the gap
   * stamp (ADR 0035, ADR 0207). With no parent written there is nothing to be missing it.
   */
  private finishNested(name: string, parentName: string): void {
    for (const parent of this.nested.get(parentName) ?? []) {
      if (name in parent.children) continue;
      if (!parent.artwork.missingRequiredSlots.includes(name)) {
        parent.artwork.missingRequiredSlots.push(name);
      }
      this.report(
        diagnostic(
          'E_MISSING_REQUIRED_SLOT',
          { template: this.manifest.name, slot: name },
          parent.slot.range === undefined ? {} : { range: parent.slot.range },
        ),
      );
    }
  }

  /**
   * `slot` with the slots declared `per` it attached, all the way down (ADR 0207), and, on the
   * first value of a `multiple` list slot, every value its parent was given beside it.
   */
  private withNested(slot: ResolvedSlot): ResolvedSlot {
    const own = this.ownNested(slot);
    const list = this.siblings.get(slot);
    if (list === undefined) return own;
    return {
      ...own,
      occurrences: list.map((sibling) => (sibling === slot ? own : this.ownNested(sibling))),
    };
  }

  private ownNested(slot: ResolvedSlot): ResolvedSlot {
    const children = this.childrenOf(slot);
    if (children === undefined) return slot;
    const slots: Record<string, ResolvedSlot> = {};
    for (const [name, child] of Object.entries(children)) slots[name] = this.withNested(child);
    return { ...slot, slots };
  }

  private childrenOf(slot: ResolvedSlot): Record<string, ResolvedSlot> | undefined {
    for (const all of this.nested.values()) {
      for (const occurrence of all) {
        if (occurrence.slot !== slot) continue;
        return Object.keys(occurrence.children).length === 0 ? undefined : occurrence.children;
      }
    }
    return undefined;
  }

  build(formats: readonly string[]): ResolvedBrief {
    return {
      template: this.manifest.name,
      formats,
      // `withNested` lists several shared blocks of one kind on the first (ADR 0227).
      slots: Object.fromEntries(
        [...this.slots].map(([name, slot]) => [name, this.withNested(slot)]),
      ),
      artworks: this.artworks.map((open) => {
        const slots: Record<string, ResolvedSlot> = {};
        for (const [name, slot] of Object.entries(open.slots)) slots[name] = this.withNested(slot);
        const anchors = this.anchors.get(open.index)?.map((anchor) => ({
          ...anchor,
          slot: this.withNested(anchor.slot),
        }));
        const artwork: ResolvedArtwork = {
          ...open,
          slots,
          ...(anchors === undefined ? {} : { anchors }),
        };
        const blocks = this.blocks.get(artwork.index);
        return blocks === undefined ? artwork : { ...artwork, slot: { ...artwork.slot, blocks } };
      }),
      assets: [...this.assets.values()],
      missingRequiredSlots: this.missingRequired,
      ...(this.externalArt.size === 0 ? {} : { externalArt: Object.fromEntries(this.externalArt) }),
    };
  }
}

/**
 * The formats a brief's frontmatter lists, as strings; `undefined` when it has no
 * `formats` key.
 *
 * YAML lets an author write `formats: story` for a list of one, so a scalar becomes a
 * list of one here. Exported because the desktop renderer offers the brief's formats in
 * its Export dialog, and reading the line twice two ways is how the two would drift.
 */
export function listedFormats(data: Readonly<Record<string, unknown>>): string[] | undefined {
  const written = data.formats;
  if (written === undefined || written === null) return undefined;
  return (Array.isArray(written) ? written : [written]).map((entry) => String(entry));
}

/** The formats a name may ask for, and how a refusal names them. */
interface Renderable {
  /** The name `E_UNKNOWN_FORMAT` says does not render a format: the one the brief wrote. */
  readonly name: string;
  readonly formats: readonly string[];
  /** Why the list is shorter than the manifest's, when a configuration restricts it. */
  readonly hint?: string;
}

/**
 * The manifest's formats, or the restriction of the configuration the name reaches (ADR 0155
 * decision 6). A restricted configuration is refused exactly as a template that does not
 * render the format, under the name the brief wrote, so the person reads the alias they typed.
 */
function renderable(
  manifest: TemplateManifest,
  name: string,
  selection: TemplateSelection | undefined,
): Renderable {
  const restriction = selection?.formats;
  if (restriction === undefined || selection?.configuration === undefined) {
    return { name: manifest.name, formats: manifest.formats };
  }
  return {
    name,
    formats: restriction,
    hint: `Configuration '${selection.configuration}' of template '${manifest.name}' restricts its formats to ${restriction.join(', ')}.`,
  };
}

/**
 * The formats to render: the frontmatter's, narrowed by the caller's when both list some;
 * else the caller's; else the configuration's (TYTO-440); else the manifest's own (ADR 0107),
 * each bounded by the configuration's restriction when it has one (ADR 0155).
 *
 * The range goes on a diagnostic only when the frontmatter is involved, because a
 * `--formats` flag has nowhere in the file for an editor to underline.
 */
function formatsOf(
  ast: BriefAst,
  allowed: Renderable,
  override: readonly string[] | undefined,
  configured: readonly string[] | undefined,
  report: (problem: Diagnostic) => void,
): readonly string[] {
  const written = listedFormats(ast.frontmatter.data);
  const requested = override !== undefined && override.length > 0 ? override : undefined;
  const range = ast.frontmatter.ranges.formats;
  const unknown = (format: string, at: SourceRange | undefined): void => {
    report(
      diagnostic(
        'E_UNKNOWN_FORMAT',
        { format, template: allowed.name, declared: allowed.formats.join(', ') },
        {
          ...(at === undefined ? {} : { range: at }),
          ...(allowed.hint === undefined ? {} : { hint: allowed.hint }),
        },
      ),
    );
  };
  const rendered = (formats: readonly string[], at: SourceRange | undefined): string[] =>
    formats.filter((format) => {
      if (allowed.formats.includes(format)) return true;
      unknown(format, at);
      return false;
    });

  if (written === undefined) {
    return requested === undefined
      ? (configured ?? allowed.formats)
      : rendered(requested, undefined);
  }

  const listed = rendered(written, range);
  if (requested === undefined) return listed;

  for (const format of rendered(requested, undefined)) {
    if (listed.includes(format)) continue;
    report(
      diagnostic(
        'E_FORMAT_NOT_IN_BRIEF',
        { format, listed: listed.length === 0 ? 'none' : listed.join(', ') },
        range === undefined ? {} : { range },
      ),
    );
  }
  return listed.filter((format) => requested.includes(format));
}

/**
 * A plugin directive, as the slot directives it stands for (ADR 0043).
 *
 * Every diagnostic the plugin raises without a position is given the directive's, so a
 * plugin that timed out or crashed is still underlined where the author wrote it. The
 * replacements are stamped the same way, and `resolve` checks them as it checks anything
 * typed: a slot the manifest lacks is `E_UNKNOWN_SLOT` on the plugin directive's name.
 */
async function expand(
  directive: Directive,
  namespace: string,
  options: ResolveOptions,
  resolver: Resolver,
): Promise<readonly Directive[]> {
  const expander = options.directives?.find(namespace, directive.name);
  if (expander === undefined) {
    resolver.report(
      diagnostic(
        'E_UNKNOWN_DIRECTIVE',
        { directive: `${namespace}/${directive.name}` },
        { range: directive.nameRange },
      ),
    );
    return [];
  }

  const answer = await expander(directive);
  const problems = answer.ok ? answer.diagnostics : answer.error;
  for (const problem of problems) {
    resolver.report(problem.range === undefined ? { ...problem, range: directive.range } : problem);
  }
  return answer.ok ? answer.value.map((expanded) => stampExpansion(expanded, directive)) : [];
}

export async function resolve(
  ast: BriefAst,
  options: ResolveOptions,
): Promise<Result<ResolvedBrief, Diagnostics>> {
  const named = ast.frontmatter.data.template;
  const name = typeof named === 'string' && named.trim() !== '' ? named.trim() : options.template;

  // The two questions that have to be answered before any other one is worth asking:
  // without a manifest there is nothing to check a slot against.
  if (name === undefined || name === '') {
    const range = ast.frontmatter.range ?? ast.range;
    return err([diagnostic('E_NO_TEMPLATE', {}, { range })]);
  }

  const selection = options.configurations?.select(name);
  const manifest = options.registry.get(selection?.template ?? name);
  if (manifest === undefined) {
    const available = [
      ...options.registry.list().map((entry) => entry.name),
      ...(options.configurations?.aliases().map((entry) => entry.alias) ?? []),
    ].sort((left, right) => left.localeCompare(right));
    const range = ast.frontmatter.ranges.template ?? ast.frontmatter.range ?? ast.range;
    // A fetched pack that holds the name and was not asked for it is the likelier story than
    // a typo (TYTO-615): the name is right, the plugin file is one entry short.
    const unoffered = options.registry.unoffered?.find((item) => item.name === name);
    const suggestion = didYouMean(name, available);
    const hint =
      unoffered?.origin !== undefined
        ? `The pack of plugin '${unoffered.origin}' holds '${name}', but no plugin file names it: ` +
          'add an entry for it with the same git and ref as that pack’s other entries.'
        : suggestion === undefined
          ? undefined
          : `Did you mean '${suggestion}'?`;
    return err([
      diagnostic(
        'E_UNKNOWN_TEMPLATE',
        { template: name, available: available.length === 0 ? 'none' : available.join(', ') },
        { range, ...(hint === undefined ? {} : { hint }) },
      ),
    ]);
  }

  const resolver = new Resolver(manifest, options);
  const briefSide = selection?.brief;
  const formats = formatsOf(
    ast,
    renderable(manifest, name, selection),
    options.formats,
    briefSide?.formats,
    (problem) => {
      resolver.report(problem);
    },
  );
  resolver.formats = formats;

  // A frontmatter key that is no slot but a value the template declares sets that value
  // (ADR 0226): `destaque: '#e30613'`. A slot of the same name wins, as it always has.
  const briefValues: Record<string, SuppliedValue> = {};
  for (const [key, value] of Object.entries(ast.frontmatter.data)) {
    if (RESERVED.has(key)) continue;
    const range = ast.frontmatter.ranges[key] ?? ast.frontmatter.range ?? ast.range;
    const declared = manifest.values?.[key];
    if (manifest.slots[key] === undefined && declared !== undefined) {
      if (declared.type === 'image') {
        resolver.report(
          diagnostic(
            'W_TEMPLATE_VALUE_INVALID',
            {
              template: manifest.name,
              name: key,
              problem:
                "is an image, which a brief's frontmatter does not set yet (a configuration does)",
            },
            { range },
          ),
        );
        continue;
      }
      briefValues[key] = { value, range };
      continue;
    }
    await resolver.take(scalarCandidate(key, String(value), range), true);
  }

  for (const directive of ast.directives) {
    if (directive.namespace !== undefined) {
      for (const replacement of await expand(directive, directive.namespace, options, resolver)) {
        await resolver.take(candidateOf(replacement), false);
      }
      continue;
    }
    if (directive.name === CLOSES_SLIDES) {
      resolver.closeSlides(directive);
      continue;
    }
    await resolver.take(candidateOf(directive), false);
  }

  if (briefSide !== undefined && selection?.configuration !== undefined) {
    // The limits read what the brief wrote, so they run before the defaults fill the rest.
    resolver.checkConfiguredLimits(briefSide, selection.configuration);
    resolver.fillDefaults(briefSide);
  }
  resolver.finish(ast.frontmatter.range ?? ast.range);

  const colorsRange = ast.frontmatter.ranges.colors ?? ast.frontmatter.range ?? ast.range;
  const colors = briefColors(ast.frontmatter.data.colors, colorsRange, (problem) => {
    resolver.report(problem);
  });

  const built = resolver.build(formats);
  // The brief's values over the configuration's, value by value (ADR 0226).
  const configured = selection?.configuration === undefined ? undefined : selection.values;
  const values =
    Object.keys(briefValues).length === 0 ? configured : { ...configured, ...briefValues };
  return fromPartial(
    {
      ...built,
      ...(selection?.configuration === undefined
        ? {}
        : {
            configuration: selection.configuration,
            ...(selection.brand === undefined ? {} : { brand: selection.brand }),
          }),
      ...(values === undefined ? {} : { values }),
      ...(colors === undefined ? {} : { colors }),
    },
    resolver.diagnostics,
  );
}

/** Formats as a warning names them: `format 'a'`, `formats 'a' and 'b'`. */
function listed(formats: readonly string[]): string {
  const quoted = formats.map((format) => `'${format}'`);
  if (quoted.length === 1) return `format ${quoted.join('')}`;
  return `formats ${quoted.slice(0, -1).join(', ')} and ${quoted[quoted.length - 1]}`;
}

/**
 * The folders a resolver looked in, as `E_ASSET_NOT_FOUND` prints them: `'a'`, `'a' or 'b'`,
 * `'a', 'b' or 'c'`.
 */
function searchedIn(assets: AssetResolver): string {
  const folders = (assets.searched ?? [assets.base]).map((folder) => `'${folder}'`);
  if (folders.length <= 1) return folders.join('');
  return `${folders.slice(0, -1).join(', ')} or ${folders[folders.length - 1]}`;
}
