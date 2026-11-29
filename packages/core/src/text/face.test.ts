import { describe, expect, it } from 'vitest';

import { inlineBoxMetrics } from './face.js';

/**
 * Which vertical metrics a face's inline box is built from (ADR 0235). The pixels are measured
 * in `packages/raster` (`a run on a filled box`, the typographic-metrics face); this pins the
 * choice itself, with the numbers of the two faces that set it apart.
 */
describe("a face's inline box metrics (ADR 0235)", () => {
  /** IBM Plex Mono's tables: hhea 1025 / -275, typo 780 / -220. */
  const plex = (useTypoMetrics: boolean) => ({
    ascent: 1025,
    descent: -275,
    'OS/2': { fsSelection: { useTypoMetrics }, typoAscender: 780, typoDescender: -220 },
  });

  it('reads OS/2 typo when the face sets USE_TYPO_METRICS', () => {
    expect(inlineBoxMetrics(plex(true))).toEqual({ ascent: 780, descent: 220 });
  });

  it('reads hhea when the face does not', () => {
    expect(inlineBoxMetrics(plex(false))).toEqual({ ascent: 1025, descent: 275 });
  });

  it('reads hhea when the face has no OS/2 table, or one without typo numbers', () => {
    expect(inlineBoxMetrics({ ascent: 953, descent: -277 })).toEqual({ ascent: 953, descent: 277 });
    expect(
      inlineBoxMetrics({
        ascent: 953,
        descent: -277,
        'OS/2': { fsSelection: { useTypoMetrics: true } },
      }),
    ).toEqual({ ascent: 953, descent: 277 });
  });
});
