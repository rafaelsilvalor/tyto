/**
 * Breaking a short text into lines by counting its characters (TYTO-906).
 *
 * `balance` and `fitText` choose a size and break by measured width, so they answer nothing
 * when nothing can measure. A template that sets a title in capitals at a fixed size wants
 * something simpler and steadier: lines of at most so many characters, broken where a reader
 * would break them, the same in a test, in CI and in the app, because no face is involved.
 * concursos-abertos kept that wrap of its own (TYTO-892, `wrapAt`); this is it, moved.
 *
 * ## What is chosen, in order
 *
 * 1. **The number of lines**: as few as greedy filling makes — each piece on the line before
 *    it while the line stays within the limit.
 * 2. **With that many lines, the breaks**: the shortest longest line, then the least ragged
 *    (how far every line falls short of the longest, squared). So a short last word never
 *    stands alone under a full line (`FRANCISCO / MACEDO (PI)`, not `FRANCISCO MACEDO / (PI)`).
 *
 * Every set of breaks is tried while there are at most {@link CHARACTER_WRAP_ENUMERATION_CAP}
 * pieces, which is 2^(n−1) sets; above the cap the greedy breaks stand. A piece longer than the
 * limit stands on a line of its own rather than being cut.
 *
 * What a piece is stays the caller's: `glueWords` takes the caller's vocabulary (which words
 * travel with the next one, which with the one before) as functions, and the kit holds no word
 * list (TYTO-889, TYTO-890). Characters are counted as `String.prototype.length` counts them,
 * in UTF-16 units, as the template counted them. Nothing here creates a node.
 */

/** Above this many pieces, the breaks are greedy rather than searched: 2^(n−1) sets. */
export const CHARACTER_WRAP_ENUMERATION_CAP = 16;

/** Which words may not stand at a line's edge: the caller's vocabulary, as functions. */
export interface GlueVocabulary {
  /** A word that never ends a line: it travels with the word after it (`de`, `e`, `a`). */
  readonly travelsWithNext: (word: string) => boolean;
  /** A word that never starts a line: it travels with the word before it (a dash). */
  readonly travelsWithPrevious: (word: string) => boolean;
}

/** The lines a character wrap chose. */
export interface CharacterWrap {
  /** The index of the first piece of each line; the first is always 0. */
  readonly starts: readonly number[];
  /** Each line's pieces, joined by a space. A text with no pieces is one empty line. */
  readonly lines: readonly string[];
}

/**
 * A text's words, split at the spaces a line may break at. A no-break space is not one: the
 * kit's `keepTogetherText` writes it between a currency sign and its amount (TYTO-593), and the
 * two halves stay one word.
 */
export function wordsAtBreakableSpaces(text: string): string[] {
  return text.split(/[^\S\u00a0]+/).filter((word) => word !== '');
}

/**
 * The words in the pieces a line may break between. A word that travels with the next one is
 * carried forward until a word that does not; a word that travels with the previous one joins
 * the piece before it, unless something is already waiting to be carried, and never pulls the
 * next word with it. Words left waiting at the end join the last piece.
 */
export function glueWords(words: readonly string[], vocabulary: GlueVocabulary): string[][] {
  const pieces: string[][] = [];
  let pending: string[] = [];
  for (const word of words) {
    const last = pieces[pieces.length - 1];
    const backward = vocabulary.travelsWithPrevious(word);
    if (backward && pending.length === 0 && last !== undefined) {
      last.push(word);
      continue;
    }
    pending.push(word);
    if (!vocabulary.travelsWithNext(word) || backward) {
      pieces.push(pending);
      pending = [];
    }
  }
  if (pending.length > 0) {
    const last = pieces[pieces.length - 1];
    if (last === undefined) pieces.push(pending);
    else last.push(...pending);
  }
  return pieces;
}

/**
 * `pieces` in lines of at most `limit` characters, spaces counted: as few lines as greedy
 * filling makes, with the breaks that leave the longest line shortest and then the least
 * ragged. A line over the limit is admitted only when it has no space in it, which is a piece
 * that is longer than the limit on its own.
 */
export function wrapByCharacters(
  pieces: readonly string[],
  limit: number,
  options: { readonly enumerationCap?: number } = {},
): CharacterWrap {
  if (pieces.length === 0) return { starts: [0], lines: [''] };
  const cap = options.enumerationCap ?? CHARACTER_WRAP_ENUMERATION_CAP;
  const greedy = greedyStarts(pieces, limit);
  if (pieces.length > cap) return chosen(pieces, greedy);

  let best = greedy;
  let bestScore = scoreOf(linesOf(pieces, greedy));
  // Bit `i` set: a line breaks after piece `i`.
  for (let breaks = 0; breaks < 2 ** (pieces.length - 1); breaks += 1) {
    const starts = [0];
    for (let index = 1; index < pieces.length; index += 1) {
      if (breaks & (2 ** (index - 1))) starts.push(index);
    }
    if (starts.length !== greedy.length) continue;
    const lines = linesOf(pieces, starts);
    if (lines.some((line) => line.length > limit && line.includes(' '))) continue;
    const score = scoreOf(lines);
    if (
      score.longest < bestScore.longest ||
      (score.longest === bestScore.longest && score.ragged < bestScore.ragged)
    ) {
      best = starts;
      bestScore = score;
    }
  }
  return chosen(pieces, best);
}

function chosen(pieces: readonly string[], starts: readonly number[]): CharacterWrap {
  return { starts, lines: linesOf(pieces, starts) };
}

/** Greedy filling: each piece on the line before it while the line stays within `limit`. */
function greedyStarts(pieces: readonly string[], limit: number): number[] {
  const starts: number[] = [];
  let length = 0;
  pieces.forEach((piece, index) => {
    if (index > 0 && length + 1 + piece.length <= limit) {
      length += 1 + piece.length;
    } else {
      starts.push(index);
      length = piece.length;
    }
  });
  return starts;
}

function linesOf(pieces: readonly string[], starts: readonly number[]): string[] {
  return starts.map((start, line) => pieces.slice(start, starts[line + 1]).join(' '));
}

/** The longest line, then how far the others fall short of it, squared. */
function scoreOf(lines: readonly string[]): { longest: number; ragged: number } {
  const longest = Math.max(...lines.map((line) => line.length));
  return {
    longest,
    ragged: lines.reduce((sum, line) => sum + (longest - line.length) ** 2, 0),
  };
}
