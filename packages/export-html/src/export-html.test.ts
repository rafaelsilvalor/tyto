import type { Diagnostic, Scene } from '@tyto/core';
import { GAP_ASSET_URI, parseScene, sceneSchema } from '@tyto/core';
import { describe, expect, it } from 'vitest';

import { exportHtml } from './export-html.js';
import type { HtmlFontFace, HtmlResources } from './html.js';
import boxedFixture from './__fixtures__/boxed.json';
import formulaFixture from './__fixtures__/formula.json';
import mappingFixture from './__fixtures__/mapping.json';
import paragraphsFixture from './__fixtures__/paragraphs.json';
import promoFixture from './__fixtures__/promo.json';
import twoIconsFixture from './__fixtures__/two-icons.json';

/**
 * The acceptance criteria are two: a committed snapshot per fixture, and markup that is
 * well formed and loads offline. The first is one test per fixture; the second is a real
 * check rather than a promise, because "no unclosed tags" is the kind of claim a string
 * builder breaks silently and a snapshot review would not catch.
 *
 * The fixtures are `Scene` JSON rather than the `.brief` files `docs/conventions.md`
 * names for an exporter. A brief becomes a scene through `resolve`, `compile` and a
 * template, and the first template lands in E4.4 — so a `.brief` fixture here would be
 * testing three stages that do not exist yet. The scenes are parsed by `parseScene` in
 * the first test, which is what keeps them honest IR and not hand-waved shapes.
 */

/**
 * Bytes, stubbed so the snapshots stay readable and the test stays deterministic.
 *
 * The hash is what a real resolver keys on — `docs/ir-schema.md` says an asset carries a
 * content hash so the same brief produces the same bytes — so echoing it is a stand-in
 * that would change if the fixture's asset changed.
 */
const fontUri = (face: HtmlFontFace): string =>
  `data:font/woff2;base64,${face.font.family}-${String(face.weight)}-${face.style}`;

const resources: HtmlResources = {
  asset: (ref) => `data:image/jpeg;base64,${ref.hash}`,
  font: fontUri,
};

/** Fonts and nothing else, for the tests about an asset that did not resolve. */
const fontsOnly: HtmlResources = { font: fontUri };

function sceneOf(fixture: unknown): Scene {
  const parsed = parseScene(fixture);
  if (!parsed.ok) throw new Error(parsed.error.map((item) => item.message).join('; '));
  return parsed.value;
}

function problemsOf(scene: Scene, options = { resources }): readonly Diagnostic[] {
  const result = exportHtml(scene, options);
  return result.ok ? result.diagnostics : result.error;
}

function htmlOf(scene: Scene): readonly string[] {
  const result = exportHtml(scene, { resources });
  if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));
  return result.value.map((frame) => frame.html);
}

function shadow(spread: number): unknown {
  return { kind: 'shadow', x: 0, y: 4, blur: 12, spread, color: { r: 0, g: 0, b: 0, a: 0.5 } };
}

/** A copy of a fixture with one node's effects replaced, found by id wherever it nests. */
function withEffects(fixture: unknown, id: string, effects: readonly unknown[]): unknown {
  // A JSON round trip, because this package's types carry neither the DOM nor Node, and
  // `structuredClone` is declared by both and by nothing else.
  const copy: unknown = JSON.parse(JSON.stringify(fixture));
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (typeof value !== 'object' || value === null) return;
    const record = value as Record<string, unknown>;
    if (record['id'] === id) record['effects'] = effects;
    Object.values(record).forEach(visit);
  };
  visit(copy);
  return copy;
}

const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);

/**
 * Every element opened is closed, in order.
 *
 * Deliberately not a regex over the whole document: the point is the nesting, and the
 * stack is the only thing that sees a `</div>` that closed a `<span>`. Attribute values
 * are skipped through rather than parsed, because a mask carries a whole SVG document
 * inside one of them.
 */
function unclosedTags(html: string): string[] {
  const stack: string[] = [];
  const problems: string[] = [];
  const tags = html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|[^>"])*)>/gu);

  for (const tag of tags) {
    const [, slash, name = '', rest = ''] = tag;
    if (name.toLowerCase() === '!doctype') continue;
    if (slash === '/') {
      const open = stack.pop();
      if (open !== name) problems.push(`</${name}> closes <${open ?? 'nothing'}>`);
      continue;
    }
    if (rest.trimEnd().endsWith('/') || VOID_ELEMENTS.has(name.toLowerCase())) continue;
    stack.push(name);
  }

  return [...problems, ...stack.map((name) => `<${name}> is never closed`)];
}

describe('a scene becomes one self-contained document per frame', () => {
  it('renders the promo fixture to its committed snapshot', async () => {
    const [feed, story] = htmlOf(sceneOf(promoFixture));

    await expect(feed).toMatchFileSnapshot('./__snapshots__/promo.feed.html');
    await expect(story).toMatchFileSnapshot('./__snapshots__/promo.story.html');
  });

  it('renders the paragraphs fixture to its committed snapshot (ADR 0205)', async () => {
    const [feed] = htmlOf(sceneOf(paragraphsFixture));

    await expect(feed).toMatchFileSnapshot('./__snapshots__/paragraphs.feed.html');
  });

  it('renders the boxed fixture to its committed snapshot (ADR 0231)', async () => {
    const [midLine, broken, noMetrics] = htmlOf(sceneOf(boxedFixture));

    await expect(midLine).toMatchFileSnapshot('./__snapshots__/boxed.mid-line.html');
    await expect(broken).toMatchFileSnapshot('./__snapshots__/boxed.break.html');
    await expect(noMetrics).toMatchFileSnapshot('./__snapshots__/boxed.no-metrics.html');
  });

  it('places the band from the metrics: 4.4 px into the glyph box, 70.6 px tall (ADR 0231)', () => {
    const [midLine = ''] = htmlOf(sceneOf(boxedFixture));
    // Source Sans 3 at 60 px: ascent 60, cap height 39.6, so the band starts 60 - 39.6 - 16
    // below the glyph box's top and is 16 + 39.6 + 15 tall; the glyph box reaches 20 px below
    // the baseline, past `under`, so neither side is padded.
    expect(midLine).toContain('padding: 0px 17px 0px');
    expect(midLine).toContain('background-size: 100% 70.6px');
    expect(midLine).toContain('background-position: 0 4.4px');
  });

  /** The boxed fixture with every measured box's run reaching `ink` above and below. */
  function boxedWithInk(ink: { ascent: number; descent: number }): Scene {
    const copy: unknown = JSON.parse(JSON.stringify(boxedFixture));
    const visit = (value: unknown): void => {
      if (Array.isArray(value)) value.forEach(visit);
      else if (typeof value === 'object' && value !== null) {
        const record = value as Record<string, unknown>;
        if (typeof record['capHeight'] === 'number') record['ink'] = ink;
        else Object.values(record).forEach(visit);
      }
    };
    visit(copy);
    return sceneOf(copy);
  }

  it('grows the band to a mark that reaches past its padding, on that side only (ADR 0235)', () => {
    // Source Sans 3 at 60 px: a mark 60 px over the baseline is past cap height + over (55.6),
    // and one 18 px under it past `under` (15). The band reaches both inks: 60 + 18 tall,
    // from the glyph box's top (ascent 60), and still inside it below (descent 20).
    const [grown = ''] = htmlOf(boxedWithInk({ ascent: 1, descent: 0.3 }));
    expect(grown).toContain('padding: 0px 17px 0px');
    expect(grown).toContain('background-size: 100% 78px');
    expect(grown).toContain('background-position: 0 0px');

    // Ink inside the padding moves nothing: the band is TYTO-900's, to the hundredth.
    const [kept = ''] = htmlOf(boxedWithInk({ ascent: 0.7, descent: 0.1 }));
    expect(kept).toContain('background-size: 100% 70.6px');
    expect(kept).toContain('background-position: 0 4.4px');
  });

  it('writes a box only around a run that carries one (ADR 0231)', () => {
    const boxed = htmlOf(sceneOf(boxedFixture)).join('');
    expect(boxed.match(/box-decoration-break: clone/gu)).toHaveLength(3);
    expect(boxed.match(/rx%3D/gu)).toHaveLength(1);
    for (const fixture of [promoFixture, paragraphsFixture, formulaFixture, mappingFixture]) {
      expect(htmlOf(sceneOf(fixture)).join('')).not.toContain('box-decoration-break');
    }
  });

  it('reports a box whose face metrics are missing, and only that one (ADR 0231)', () => {
    const approximated = problemsOf(sceneOf(boxedFixture)).filter(
      (problem) => problem.code === 'W_EXPORT_APPROXIMATED',
    );
    expect(approximated).toHaveLength(1);
    expect(approximated[0]?.message).toContain('no-metrics');
  });

  it('renders the formula fixture to its committed snapshot (ADR 0206)', async () => {
    const [feed = ''] = htmlOf(sceneOf(formulaFixture));

    await expect(feed).toMatchFileSnapshot('./__snapshots__/formula.feed.html');
    // The fraction is an inline-block exactly its box, lowered by its descent, and the rule
    // is drawn where the IR put it: nothing here is measured by the exporter.
    expect(feed).toContain(
      'display: inline-block; width: 125.312px; height: 72.2px; vertical-align: -30.68px',
    );
    expect(feed).toContain('<rect x="0" y="-11.2" width="125.312" height="2.4"/>');
  });

  it('draws a formula nobody laid out as its linear reading', () => {
    const scene = JSON.parse(JSON.stringify(formulaFixture)) as {
      artworks: { frames: { children: { runs: { kind: string; layout?: unknown }[] }[] }[] }[];
    };
    for (const run of scene.artworks[0]?.frames[0]?.children[0]?.runs ?? []) delete run.layout;
    const [feed = ''] = htmlOf(sceneOf(scene));

    expect(feed).toContain('>1/(40·10^(−3))</span>');
  });

  it('renders the mapping fixture to its committed snapshot', async () => {
    const [feed] = htmlOf(sceneOf(mappingFixture));

    await expect(feed).toMatchFileSnapshot('./__snapshots__/mapping.feed.html');
  });

  it('closes every tag it opens, in both fixtures', () => {
    const documents = [...htmlOf(sceneOf(promoFixture)), ...htmlOf(sceneOf(mappingFixture))];

    expect(documents.flatMap(unclosedTags)).toEqual([]);
    expect(documents).toHaveLength(3);
  });

  it('makes no request to anything outside the document', () => {
    const documents = [...htmlOf(sceneOf(promoFixture)), ...htmlOf(sceneOf(mappingFixture))];

    for (const html of documents) {
      // Every `url(` and every `src=` in the output has to be self-contained. `data:` is
      // the only scheme that is, and a bare path would be a file the rasterizer cannot
      // reach from a `data:`-less temporary directory.
      const references = [...html.matchAll(/(?:url\("|src=")([^"]*)"/gu)].map(
        (match) => match[1] ?? '',
      );
      expect(references.filter((reference) => !reference.startsWith('data:'))).toEqual([]);
    }
  });

  it('gives one frame per artwork per format, tagged with both', () => {
    const result = exportHtml(sceneOf(promoFixture), { resources });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.map((item) => `${item.artwork.id}:${item.frame.format}`)).toEqual([
      'slide-1:feed',
      'slide-1:story',
    ]);
  });
});

describe('a node carries its own transform, and the browser composes the rest', () => {
  it('writes the node matrix, not the accumulated one', () => {
    // `copy` sits at y 660 and `badge` at the origin; if the exporter had used
    // `VisitContext.transform`, the group's 660 would appear twice — once on the group
    // and once inside it.
    const [feed = ''] = htmlOf(sceneOf(promoFixture));

    expect(feed).toContain('transform: matrix(1, 0, 0, 1, 0, 660)');
    expect(feed.match(/matrix\(1, 0, 0, 1, 0, 660\)/gu)).toHaveLength(1);
  });

  it('escapes the dots in an id so the selector still matches', () => {
    const scene = sceneOf({
      ...(promoFixture as object),
      artworks: [
        {
          id: 'slide-1',
          frames: [
            {
              format: 'feed',
              size: { w: 10, h: 10 },
              children: [
                {
                  kind: 'rect',
                  id: 'slide-1.feed.badge',
                  size: { w: 4, h: 4 },
                  radius: [0, 0, 0, 0],
                  transform: { x: 1, y: 2 },
                },
              ],
            },
          ],
        },
      ],
    });

    expect(htmlOf(scene)[0]).toContain('#slide-1\\.feed\\.badge {');
  });
});

/**
 * A rect masked by a text, which `export-html` cannot express: a mask becomes an
 * isolated SVG document and that document cannot reach the page's `@font-face`.
 * Built twice over — once to assert the report, once to assert the node survives it.
 */
function textMaskFixture(): unknown {
  return {
    version: 1,
    fonts: [{ family: 'Inter', source: 'bundled' }],
    artworks: [
      {
        id: 'a',
        frames: [
          {
            format: 'feed',
            size: { w: 100, h: 100 },
            children: [
              {
                kind: 'rect',
                id: 'masked',
                size: { w: 50, h: 50 },
                radius: [0, 0, 0, 0],
                mask: { nodeId: 'letters', mode: 'alpha' },
              },
              {
                kind: 'text',
                id: 'letters',
                visible: false,
                box: { w: 50, h: 50 },
                align: 'left',
                valign: 'top',
                lineHeight: 1.2,
                overflow: 'clip',
                runs: [
                  {
                    kind: 'text',
                    text: 'A',
                    font: { family: 'Inter', source: 'bundled' },
                    size: 40,
                    weight: 400,
                    style: 'normal',
                    color: { kind: 'solid', color: { r: 255, g: 255, b: 255 } },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}

describe('what the exporter cannot do, it says', () => {
  it('draws the gap mark where an asset nobody resolved would have gone', () => {
    // Until ADR 0035 this refused the whole scene, because an `<img>` with no source is a
    // hole that looks like a design choice. Now the box is filled with the mark and the
    // error still rides along, so the export fails the build and shows why.
    // Fonts still resolve: `E_EXPORT_FONT_UNRESOLVED` stays fatal, and leaving it in would
    // have made this test pass for the wrong reason.
    const scene = sceneOf(promoFixture);
    const bare = exportHtml(scene, { resources: fontsOnly });

    expect(bare.ok).toBe(true);
    if (!bare.ok) return;

    const unresolved = bare.diagnostics.filter((item) => item.code === 'E_EXPORT_ASSET_UNRESOLVED');
    expect(unresolved.length).toBeGreaterThan(0);
    expect(unresolved[0]?.severity).toBe('error');
    expect(bare.value.map((frame) => frame.html).join('')).toContain(GAP_ASSET_URI);
  });

  it('puts nothing of the mark in an export where every asset resolved', () => {
    // The control: the mark is a failure signal, so a healthy scene carrying it would be
    // worse than one that never drew it at all.
    expect(htmlOf(sceneOf(promoFixture)).join('')).not.toContain('ff00aa');
  });

  it('refuses a font nobody resolved, because the output has to be the same every time', () => {
    const problems = problemsOf(sceneOf(promoFixture), {
      resources: { asset: (ref) => `data:image/jpeg;base64,${ref.hash}` },
    });

    expect(problems.map((item) => item.message)).toContain(
      "Font 'Inter 700 normal' was not resolved to embeddable bytes; text would render in whatever the viewer has, and the output must be deterministic.",
    );
  });

  it('draws a shadow spread through the SVG filter export-svg draws it with (ADR 0156)', () => {
    const result = exportHtml(sceneOf(mappingFixture), { resources });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics.map((item) => item.message).join(' ')).not.toContain('spread');
    const html = result.value[0]?.html ?? '';
    expect(html).toContain(
      '#spun { transform: matrix(0.7071, 0.7071, -0.7071, 0.7071, 230, -2.4264); filter: url(#tyto-spread-0);',
    );
    expect(html).toContain(
      '<feMorphology in="alpha" operator="dilate" radius="3" result="grown"/>',
    );
    expect(html).toContain('<feGaussianBlur in="moved" stdDeviation="12" result="blurred"/>');
    // linearRGB, the default, hands the shape back with its colour shifted (TYTO-501).
    expect(html).toContain('<filter id="tyto-spread-0" color-interpolation-filters="sRGB" ');
    expect(html).not.toContain('drop-shadow(');
  });

  it('erodes for a negative spread, which feMorphology has no radius for', () => {
    const html = htmlOf(sceneOf(withEffects(mappingFixture, 'spun', [shadow(-2)])))[0] ?? '';

    expect(html).toContain('<feMorphology in="alpha" operator="erode" radius="2" result="grown"/>');
  });

  it('keeps drop-shadow() for a shadow with no spread, and the filters in the IR order', () => {
    const effects = [{ kind: 'blur', radius: 2 }, shadow(0), shadow(5)];
    const html = htmlOf(sceneOf(withEffects(mappingFixture, 'spun', effects)))[0] ?? '';

    expect(html).toContain(
      'filter: blur(2px) drop-shadow(0px 4px 12px rgba(0, 0, 0, 0.5)) url(#tyto-spread-0);',
    );
    expect(html.match(/<filter /gu)).toHaveLength(1);
  });

  it('gives a group the frame to draw in, since its own box is 0×0', () => {
    // The region a filter defaults to is a margin around the element's box, and a group's
    // element has none: a default region would be empty and the group would vanish.
    const html = htmlOf(sceneOf(withEffects(mappingFixture, 'clipped', [shadow(3)])))[0] ?? '';

    // `clipped` sits at (20, 20) of a 400×400 frame, padded by 4 + 3 + 12 × 3 = 43,
    // three standard deviations of blur.
    expect(html).toContain(
      'filterUnits="userSpaceOnUse" x="-63" y="-63" width="486" height="486">',
    );
  });

  it('refuses a text used as a mask instead of dropping it silently', () => {
    const scene = sceneOf(textMaskFixture());

    const problems = problemsOf(scene);

    expect(problems.map((item) => item.code)).toEqual(['E_EXPORT_UNSUPPORTED']);
    expect(problems[0]?.message).toContain('a text node inside a mask');
  });

  it('leaves the masked node visible when the mask cannot be drawn', () => {
    // What makes `E_EXPORT_UNSUPPORTED` non-fatal (ADR 0035): the mask is dropped rather
    // than pointed at an empty document, which would have hidden `masked` entirely — the
    // hole nothing in the artwork names. Perturbed to prove it: masking with a rect
    // instead of a text produces the declaration this asserts is absent.
    const scene = sceneOf(textMaskFixture());
    const [feed = ''] = htmlOf(scene);

    expect(problemsOf(scene).map((item) => item.code)).toEqual(['E_EXPORT_UNSUPPORTED']);
    expect(feed).toContain('id="masked"');
    expect(feed).not.toContain('mask-image');
  });
});

describe('the mask is a document of its own', () => {
  it('draws the mask node in the masked node’s coordinates', () => {
    const [feed = ''] = htmlOf(sceneOf(mappingFixture));
    const uri = /mask-image: url\("data:image\/svg\+xml,([^"]*)"\)/u.exec(feed)?.[1] ?? '';
    const markup = uri.replaceAll('%23', '#').replaceAll('%22', '"').replaceAll('%25', '%');

    // `portrait` and `fade` share the transform x20 y130, so inside the portrait's own
    // box the fade sits at the origin: no transform survives the subtraction.
    expect(markup).toContain('viewBox="0 0 160 120"');
    expect(markup).not.toContain('transform=');
    expect(markup).toContain('<linearGradient');
    expect(feed).toContain('mask-mode: alpha');
  });

  it('keeps a mask that is hidden, because being hidden is why it exists', () => {
    const [feed = ''] = htmlOf(sceneOf(mappingFixture));

    // `fade` is `visible: false` and still produces a mask; the element itself is the
    // thing that must not paint.
    expect(feed).toContain('#fade { transform: matrix(1, 0, 0, 1, 20, 130); display: none;');
    expect(feed).toContain('mask-image:');
  });

  it('hides a hidden text, whose flex box used to show it again', () => {
    // A guide layer hides every node outside it (ADR 0221); a text's `display: flex` came
    // after the `display: none` and won, so a hidden title was drawn in every layer.
    const [frame = ''] = htmlOf(sceneOf(textMaskFixture()));
    const rule = /#letters \{([^}]*)\}/u.exec(frame)?.[1] ?? '';

    expect(rule).toContain('display: none');
    expect(rule).not.toContain('display: flex');
  });
});

describe('the SVG renderer inside this exporter', () => {
  /**
   * A rect whose stroke is not a colour drops to inline SVG to keep the paint, and a mask
   * is inline SVG by definition. Both can carry an image, and both used to write the
   * pattern in bounding-box units — where the image's viewport is the unit *square*, so
   * `preserveAspectRatio` fits the picture to a square that is then stretched to the box.
   * Chrome rendered the same defect in `export-svg` as 972151 of 2073600 differing pixels.
   */
  it('gives an image paint the node’s real box, so cover does not distort it', () => {
    const scene = sceneOf({
      version: 1,
      assets: [{ id: 'p', source: 'file', path: 'p.png', hash: 'h1' }],
      artworks: [
        {
          id: 'a',
          frames: [
            {
              format: 'feed',
              size: { w: 400, h: 200 },
              children: [
                {
                  kind: 'rect',
                  id: 'wide',
                  size: { w: 400, h: 200 },
                  radius: [0, 0, 0, 0],
                  fill: {
                    kind: 'image',
                    asset: { id: 'p', source: 'file', path: 'p.png', hash: 'h1' },
                    fit: 'cover',
                  },
                  stroke: {
                    paint: {
                      kind: 'linear-gradient',
                      angle: 90,
                      stops: [
                        { offset: 0, color: { r: 255, g: 255, b: 255 } },
                        { offset: 1, color: { r: 0, g: 0, b: 0 } },
                      ],
                    },
                    width: 4,
                    align: 'center',
                  },
                },
              ],
            },
          ],
        },
      ],
    });

    const html = htmlOf(scene)[0] ?? '';

    // The inline SVG is body markup, not an attribute, so its quotes are literal here;
    // only a mask travels through HTML escaping.
    expect(html).toContain('patternUnits="userSpaceOnUse"');
    expect(html).not.toContain('objectBoundingBox');
    expect(html).toContain('<pattern id="p0" width="400" height="200"');
  });
});

describe('inline SVG markup outside the subset (ADR 0068)', () => {
  // Shape only, on purpose: `parseScene` refuses this scene, and the point here is what an
  // exporter does with one that reached it some other way.
  const twoIcons = (): Scene => sceneSchema.parse(twoIconsFixture);

  it('draws neither styled icon, and says so for each of them', () => {
    const result = exportHtml(twoIcons(), { resources });
    if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));

    expect(result.diagnostics.map((item) => [item.code, item.message.split("'")[1]])).toEqual([
      ['E_EXPORT_UNSUPPORTED', 'seta'],
      ['E_EXPORT_UNSUPPORTED', 'white'],
    ]);
    expect(result.diagnostics[0]?.message).toContain('Presentation Attributes');
  });

  it('lets no class rule out of one icon to repaint the other', async () => {
    const [feed = ''] = htmlOf(twoIcons());

    // The collision from TYTO-168: both files declare `.cls-1`, and inlined together the
    // first rule wins for both. Nothing of either file's stylesheet may reach the output —
    // the same guarantee through both exporters — and the same two icons with their fill
    // on the path each keep their own colour.
    expect(feed).not.toContain('cls-1');
    expect(feed).toContain('fill="#4D4D4D"');
    expect(feed).toContain('fill="#F4F4F4"');
    await expect(feed).toMatchFileSnapshot('./__snapshots__/two-icons.feed.html');
  });

  it('refuses the same markup when it is the shape of a mask', () => {
    const [icon] = twoIcons().artworks[0]?.frames[0]?.children ?? [];
    const scene = sceneSchema.parse({
      version: 1,
      artworks: [
        {
          id: 'a',
          frames: [
            {
              format: 'feed',
              size: { w: 10, h: 10 },
              children: [
                {
                  kind: 'rect',
                  id: 'box',
                  size: { w: 10, h: 10 },
                  radius: [0, 0, 0, 0],
                  fill: { kind: 'solid', color: { r: 0, g: 0, b: 0 } },
                  mask: { nodeId: 'seta', mode: 'alpha' },
                },
                { ...icon, visible: false },
              ],
            },
          ],
        },
      ],
    });
    const result = exportHtml(scene, { resources });
    if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));

    expect(result.diagnostics.map((item) => item.code)).toContain('E_EXPORT_UNSUPPORTED');
    expect(result.value[0]?.html).not.toContain('cls-1');
  });
});

/** One tracked line in a 1080 box: the signature TYTO-491 measured 2.5 px left of centre. */
function trackedScene(align: string, letterSpacing: number): Scene {
  return sceneOf({
    version: 1,
    fonts: [{ family: 'Source Sans 3', source: 'bundled' }],
    assets: [],
    artworks: [
      {
        id: 'tracked',
        frames: [
          {
            format: 'feed',
            size: { w: 1080, h: 120 },
            children: [
              {
                kind: 'text',
                id: 'signature',
                transform: { x: 0, y: 30 },
                box: { w: 1080 },
                align,
                valign: 'top',
                lineHeight: 1.2,
                letterSpacing,
                overflow: 'clip',
                runs: [
                  {
                    kind: 'text',
                    text: '@estrategia.educacao',
                    font: { family: 'Source Sans 3', source: 'bundled' },
                    size: 24.4,
                    weight: 400,
                    style: 'normal',
                    color: { kind: 'solid', color: { r: 0, g: 0, b: 0 } },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });
}

describe('a tracked line is aligned by its ink (TYTO-491)', () => {
  // The pixels are measured in raster's `tracked.json` suite; these pin the markup.
  it('gives a centred line back the spacing after its last glyph', () => {
    const [html = ''] = htmlOf(trackedScene('center', 4.9));
    expect(html).toContain('<div style="margin-right: -4.9px"><span');
  });

  it('does the same for a right-aligned line, and the opposite for negative tracking', () => {
    expect(htmlOf(trackedScene('right', 4.9))[0]).toContain('<div style="margin-right: -4.9px">');
    expect(htmlOf(trackedScene('center', -0.5))[0]).toContain('<div style="margin-right: 0.5px">');
  });

  it('leaves a left, a justified and an untracked line exactly as they were', () => {
    for (const html of [
      htmlOf(trackedScene('left', 4.9))[0],
      htmlOf(trackedScene('justify', 4.9))[0],
      htmlOf(trackedScene('center', 0))[0],
    ]) {
      expect(html).toContain('class="tyto-node"><div><span');
      expect(html).not.toContain('margin-right');
    }
  });
});
