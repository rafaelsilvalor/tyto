import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { FontFace, Scene } from '@tyto/core';
import { createFaceCache, parseScene } from '@tyto/core';
import { exportHtml } from '@tyto/export-html';
import { bundledFontsDirectory } from '@tyto/fonts';
import { PNG } from 'pngjs';
import { afterAll, describe, expect, it } from 'vitest';

import { createPlaywrightRasterizer } from './playwright.js';

/**
 * A run's box on a face the browser lays out by its typographic metrics (ADR 0235, TYTO-907).
 *
 * ADR 0231 placed the band from the face's hhea ascent. Chromium builds the inline box from
 * OS/2 typo instead when the face sets USE_TYPO_METRICS, and on such a face the band came out
 * 12 px low. The two faces here are the same glyphs: IBM Plex Mono Bold as bundled (bit off,
 * hhea 1025 / 275) and Tyto Fixture Typo, a renamed subset of it with the bit on (typo 780 /
 * 220; `__fixtures__/fonts/LICENSE.md`). So a band that hugs the capitals on both is placed by
 * the metrics the browser used, not by the glyphs.
 *
 * The metrics are written by core's own `Face`, from the fonts' bytes, as `compile` writes them:
 * a change to which metrics core reads moves the band here.
 *
 * The page is dark blue, so a white mark that leaves the red band is counted, not lost on white.
 */

const HERE = dirname(fileURLToPath(import.meta.url));
const TYPO_FAMILY = 'Tyto Fixture Typo';
const TYPO_BYTES = new Uint8Array(
  readFileSync(join(HERE, '__fixtures__', 'fonts', 'TytoFixtureTypo-Bold.ttf')),
);
const HHEA_FAMILY = 'IBM Plex Mono';
/** The file Tyto Fixture Typo was made from, which `@tyto/fonts` ships but does not serve. */
const HHEA_BYTES = new Uint8Array(
  readFileSync(join(bundledFontsDirectory(), 'ibm-plex-mono', 'IBMPlexMono-Bold.ttf')),
);
const BYTES = new Map([
  [TYPO_FAMILY, TYPO_BYTES],
  [HHEA_FAMILY, HHEA_BYTES],
]);
const uriOf = (bytes: Uint8Array): string =>
  `data:font/ttf;base64,${Buffer.from(bytes).toString('base64')}`;

const faces = createFaceCache({ outlines: (face: FontFace) => BYTES.get(face.family) });

const CHANNEL = process.env['TYTO_RASTER_CHANNEL'];
const rasterizer = createPlaywrightRasterizer(CHANNEL === undefined ? {} : { channel: CHANNEL });

afterAll(async () => {
  await rasterizer.close();
});

const SIZE = 60;
const WEIGHT = 700;
/** concursos-abertos-ec's sign-off padding. */
const ROOMY = { x: 17, over: 16, under: 15 };
/** Less room than a circumflex or a cedilla takes, so the band has to grow to them. */
const TIGHT = { x: 17, over: 2, under: 2 };
const WIDTH = 640;
const HEIGHT = 240;

interface Measured {
  readonly band: { top: number; bottom: number; left: number; right: number };
  readonly ink: { top: number; bottom: number };
  /** White pixels anywhere outside the band: a mark the band does not cover. */
  readonly inkOutside: number;
}

async function measure(
  family: string,
  text: string,
  padding: typeof ROOMY,
): Promise<Measured & { capTop: number; baseline: number }> {
  const face = faces.get({ family, weight: WEIGHT, style: 'normal' });
  const { ascent, descent, capHeight } = face ?? {};
  if (ascent === undefined || descent === undefined || capHeight === undefined) {
    throw new Error(`${family} did not read as a face with a cap height.`);
  }
  const ink = face?.ink?.(text);
  const font = { family, source: 'bundled' };
  const scene = parseScene({
    version: 1,
    fonts: [font],
    assets: [],
    artworks: [
      {
        id: 'boxed-metrics',
        frames: [
          {
            format: 'probe',
            size: { w: WIDTH, h: HEIGHT },
            background: { kind: 'solid', color: { r: 0, g: 0, b: 128 } },
            children: [
              {
                kind: 'text',
                id: 'word',
                transform: { x: 40, y: 40 },
                box: { w: WIDTH - 80 },
                align: 'left',
                valign: 'top',
                lineHeight: 2.5,
                overflow: 'clip',
                runs: [
                  {
                    kind: 'text',
                    text,
                    font,
                    size: SIZE,
                    weight: WEIGHT,
                    style: 'normal',
                    color: { kind: 'solid', color: { r: 255, g: 255, b: 255 } },
                    box: {
                      paint: { kind: 'solid', color: { r: 200, g: 0, b: 0 } },
                      padding,
                      metrics: {
                        ascent,
                        descent,
                        capHeight,
                        ...(ink === undefined ? {} : { ink }),
                      },
                    },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });
  if (!scene.ok) throw new Error(scene.error.map((item) => item.message).join('; '));
  const html = htmlOf(scene.value);
  const png = PNG.sync.read(
    Buffer.from(await rasterizer.raster(html, { width: WIDTH, height: HEIGHT })),
  );
  const measured = measurePng(png);
  // The capitals' top and the baseline as the face places them in the band's own frame: the
  // ink of a word with flat capitals and no descender is exactly that.
  return { ...measured, capTop: measured.ink.top, baseline: measured.ink.bottom };
}

function htmlOf(scene: Scene): string {
  const exported = exportHtml(scene, {
    resources: {
      font: (query) => {
        const bytes = BYTES.get(query.font.family);
        return bytes === undefined ? undefined : uriOf(bytes);
      },
    },
  });
  if (!exported.ok) throw new Error(exported.error.map((item) => item.message).join('; '));
  const [frame] = exported.value;
  if (frame === undefined) throw new Error('The probe exported no frame.');
  return frame.html;
}

function measurePng(png: PNG): Measured {
  const at = (x: number, y: number): number => (y * png.width + x) * 4;
  const isBand = (x: number, y: number): boolean =>
    (png.data[at(x, y)] ?? 0) > 100 && (png.data[at(x, y) + 1] ?? 255) < 100;
  const isInk = (x: number, y: number): boolean => (png.data[at(x, y) + 1] ?? 0) > 128;
  const band = { top: png.height, bottom: -1, left: png.width, right: -1 };
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      if (!isBand(x, y)) continue;
      band.top = Math.min(band.top, y);
      band.bottom = Math.max(band.bottom, y);
      band.left = Math.min(band.left, x);
      band.right = Math.max(band.right, x);
    }
  }
  const ink = { top: png.height, bottom: -1 };
  let inkOutside = 0;
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      if (!isInk(x, y)) continue;
      const inside = y >= band.top && y <= band.bottom && x >= band.left && x <= band.right;
      if (!inside) inkOutside += 1;
      ink.top = Math.min(ink.top, y);
      ink.bottom = Math.max(ink.bottom, y);
    }
  }
  return { band, ink, inkOutside };
}

/** The numbers a passing run shows on CI, where `console` from a test is easy to lose. */
function report(label: string, found: Measured): void {
  process.stdout.write(
    `${label}: band rows ${String(found.band.top)}..${String(found.band.bottom)}, ` +
      `${String(found.ink.top - found.band.top)} px above the ink, ` +
      `${String(found.band.bottom - found.ink.bottom)} below, ` +
      `${String(found.inkOutside)} ink px outside the band\n`,
  );
}

/** A pixel row the band's edge or the capitals' top half covers lands either side. */
const EDGE = 1;

describe('a run on a filled box, on a face laid out by its typographic metrics (ADR 0235)', () => {
  for (const [label, family] of [
    ['hhea', HHEA_FAMILY],
    ['typographic metrics', TYPO_FAMILY],
  ] as const) {
    it(`stands over above the capitals and under below the baseline on a face laid out by ${label}`, async () => {
      const found = await measure(family, 'PALAVRA', ROOMY);
      report(`${label} PALAVRA`, found);
      expect(Math.abs(found.capTop - found.band.top - ROOMY.over)).toBeLessThanOrEqual(EDGE);
      expect(Math.abs(found.band.bottom - found.baseline - ROOMY.under)).toBeLessThanOrEqual(EDGE);
      expect(found.inkOutside).toBe(0);
    });
  }

  it('draws every mark of an accented word whole and inside the band, at the same height', async () => {
    const plain = await measure(TYPO_FAMILY, 'PALAVRA', ROOMY);
    for (const word of ['INSCRIÇÕES', 'ÂNGULO']) {
      const found = await measure(TYPO_FAMILY, word, ROOMY);
      report(`typographic metrics ${word}`, found);
      expect(found.inkOutside, `${word}: ink outside the band`).toBe(0);
      expect(found.ink.top, `${word}: mark above the band`).toBeGreaterThanOrEqual(found.band.top);
      expect(found.band.top, `${word}: band moved`).toBe(plain.band.top);
      expect(found.band.bottom, `${word}: band moved`).toBe(plain.band.bottom);
    }
  });

  it('grows the band to a mark its padding leaves no room for, on that side', async () => {
    for (const word of ['INSCRIÇÕES', 'ÂNGULO']) {
      const found = await measure(TYPO_FAMILY, word, TIGHT);
      report(`typographic metrics ${word}, tight`, found);
      expect(found.inkOutside, `${word}: ink outside the band`).toBe(0);
      expect(found.ink.top - found.band.top, `${word}: room over the mark`).toBeLessThanOrEqual(
        EDGE,
      );
    }
    const cedilla = await measure(TYPO_FAMILY, 'INSCRIÇÕES', TIGHT);
    expect(cedilla.band.bottom - cedilla.ink.bottom).toBeLessThanOrEqual(EDGE);
  });
});
