import { type TemplateManifest, defineTemplate, formatCatalogue, parseManifest } from '@tyto/core';
import { font, frame, runsOf, solid, text } from '@tyto/core/template';
import { describe, expect, it } from 'vitest';

import { highlightsFromValues, richTextOfPlain } from './highlight.js';
import { compileTemplate } from './testing.js';

import type { HighlightSpec } from './highlight.js';
import type { RichText, Scene } from '@tyto/core';

/**
 * A brief names its own colours (ADR 0233), run end to end as a template's repository would:
 * the brief's text through `parseBrief`, `resolve` and `compile`, a template that reads its
 * highlights with `highlightsFromValues`, and the HTML the exporter writes.
 */

function manifestOf(source: string): TemplateManifest {
  const parsed = parseManifest(source, 'manifest.yaml');
  if (!parsed.ok) throw new Error(parsed.error.map((item) => item.message).join('; '));
  return parsed.value;
}

const MANIFEST = manifestOf(`name: cartaz
version: 1.0.0
formats: [grid]
slots:
  titulo: { type: rich-text, required: true }
  nota: { type: rich-text }
`);

const PURPLE = '#5900a7';

/** The template's own names: one colour family, `cor`, and one size family, `tam`. */
const SPEC: HighlightSpec = {
  marks: {
    cor: { like: 'bold', values: { destaque: { color: PURPLE } } },
    tam: { values: { grande: { size: 60 } } },
  },
};

const BASE = { font: font('Inter'), size: 40, weight: 400, color: '#222222' } as const;

/**
 * The title read with the house's highlights and the note, a frontmatter scalar, with the
 * title's: two `highlightsFromValues` per call, as a template with a place has.
 */
const cartaz = defineTemplate(MANIFEST, (context) => {
  const body = highlightsFromValues(context, SPEC);
  const title = highlightsFromValues(context, SPEC, 'title');
  const titulo = context.slots.titulo?.value;
  const nota = context.slots.nota?.value;
  const plain = (value: RichText) =>
    value.map((inline) => (inline.kind === 'text' ? inline.value : '')).join('');
  const runs = [
    ...(titulo?.kind === 'rich-text' ? runsOf(titulo.text, BASE, body.options) : []),
    ...(nota?.kind === 'rich-text'
      ? runsOf(richTextOfPlain(plain(nota.text)), BASE, title.options)
      : []),
  ];
  return frame({
    format: context.format,
    size: context.size,
    background: solid('#ffffff'),
    idPrefix: context.idPrefix,
    children:
      runs.length === 0
        ? []
        : [
            text({
              id: `${context.idPrefix}.titulo`,
              box: { w: context.size.w },
              transform: { x: 0, y: 0 },
              runs: runs as [(typeof runs)[number], ...typeof runs],
            }),
          ],
  });
});

const FORMATS = formatCatalogue({ grid: { w: 1080, h: 1350 } });

function briefOf(frontmatter: string, title: string): string {
  return `---\ntemplate: cartaz\nformats: [grid]\n${frontmatter}---\n\n::titulo\n  ${title}\n`;
}

async function compiled(brief: string) {
  const result = await compileTemplate({ brief, template: cartaz, formats: FORMATS });
  if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));
  return result;
}

/** `weight/hex/text` per run of the scene's one text node. */
function shapeOf(scene: Scene): string[] {
  const node = scene.artworks[0]?.frames[0]?.children[0];
  if (node?.kind !== 'text') return [];
  return node.runs.map((run) => {
    if (run.kind === 'break') return '⏎';
    const { r, g, b } = run.color.kind === 'solid' ? run.color.color : { r: -1, g: -1, b: -1 };
    const hex = [r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('');
    return `${run.weight}/#${hex}/${run.text}`;
  });
}

const codes = (diagnostics: readonly { readonly code: string }[]) =>
  diagnostics.map((item) => item.code);

describe('a brief that names its own colours (ADR 0233)', () => {
  it('draws {cor:<name>} in the colour the brief names, at the highlight’s weight', async () => {
    const result = await compiled(
      briefOf("colors:\n  vermelho: '#e30613'\n", 'a {cor:vermelho}b{/} {cor:destaque}c{/}'),
    );

    expect(shapeOf(result.value.scene)).toEqual([
      '400/#222222/a ',
      '700/#e30613/b',
      '400/#222222/ ',
      '700/#5900a7/c',
    ]);
    expect(result.value.frames[0]?.html.toLowerCase()).toMatch(/#e30613|rgb\(227,\s*6,\s*19\)/u);
    expect(codes(result.diagnostics)).toEqual([]);
  });

  it('leaves the template’s own names first: colors cannot repaint destaque', async () => {
    const result = await compiled(
      briefOf("colors: { destaque: '#000000' }\n", '{cor:destaque}c{/}'),
    );

    expect(shapeOf(result.value.scene)).toEqual(['700/#5900a7/c']);
  });

  it('adds no colour to a family whose names set none', async () => {
    const result = await compiled(briefOf("colors: { roxo: '#7700aa' }\n", '{tam:roxo}x{/}'));

    expect(shapeOf(result.value.scene)).toEqual(['400/#222222/x']);
    expect(codes(result.diagnostics)).toEqual([]);
  });

  it('reports a colour nobody names once, at the mark, and draws it as before', async () => {
    const title = 'a {cor:roxo}b{/} {cor:roxo}c{/}';
    const brief = briefOf("nota: 'x {cor:roxo}y{/}'\n", title);
    const result = await compiled(brief);

    // The mark written in the directive, not the same name in the note's plain text above it.
    const start = brief.indexOf('{cor:roxo}', brief.indexOf('::titulo'));
    const end = brief.indexOf('{/}', start) + '{/}'.length;
    expect(shapeOf(result.value.scene)).toEqual(['400/#222222/a b c', '400/#222222/x y']);
    const unknown = result.diagnostics.filter((item) => item.code === 'W_TEMPLATE_MARK_UNKNOWN');
    expect(unknown).toEqual([
      {
        severity: 'warning',
        code: 'W_TEMPLATE_MARK_UNKNOWN',
        message:
          "Artwork 'artwork-1' in format 'grid': mark 'cor:roxo' names a colour neither template 'cartaz' nor the brief's colors defines; the text keeps the colour around it.",
        range: { start, end },
      },
    ]);
  });

  it('points at the key of a frontmatter slot whose text the template reads marks in', async () => {
    const brief = briefOf("nota: 'x {cor:verde}y{/}'\n", 'a');
    const result = await compiled(brief);

    const unknown = result.diagnostics.find((item) => item.code === 'W_TEMPLATE_MARK_UNKNOWN');
    const key = brief.indexOf('nota:');
    expect(unknown?.range?.start).toBe(key);
  });

  it('warns about each entry it refuses and keeps the others', async () => {
    const brief = briefOf(
      "colors:\n  vermelho: '#e30613'\n  azul: blue\n  sem-aspas: #0055ff\n  'a b': '#000000'\n",
      '{cor:vermelho}a{/}',
    );
    const result = await compiled(brief);

    expect(shapeOf(result.value.scene)).toEqual(['700/#e30613/a']);
    const refused = result.diagnostics.filter((item) => item.code === 'W_BRIEF_COLOR_INVALID');
    expect(refused.map((item) => item.message)).toEqual([
      "Colour 'azul' in the brief's colors is not a hex colour such as '#5900a7'; it is ignored.",
      "Colour 'sem-aspas' in the brief's colors is empty: a hex colour is written in quotes, as in '#5900a7', since YAML reads an unquoted # as a comment; it is ignored.",
      "Colour 'a b' in the brief's colors is not a name a mark can write: letters, digits, - and _ only; it is ignored.",
    ]);
    expect(refused.every((item) => item.range?.start === brief.indexOf('colors:'))).toBe(true);
  });

  it('warns once about a colors that is no map, and is no unknown slot', async () => {
    const result = await compiled(briefOf("colors: '#e30613'\n", 'a'));

    expect(codes(result.diagnostics)).toEqual(['W_BRIEF_COLOR_INVALID']);
  });

  it('draws a brief without colours exactly as one whose colours go unused', async () => {
    const without = await compiled(briefOf('', 'a {cor:destaque}b{/} **c**'));
    const unused = await compiled(
      briefOf("colors: { vermelho: '#e30613' }\n", 'a {cor:destaque}b{/} **c**'),
    );

    expect(JSON.stringify(unused.value.scene)).toBe(JSON.stringify(without.value.scene));
    expect(unused.value.frames.map((item) => item.html)).toEqual(
      without.value.frames.map((item) => item.html),
    );
  });
});
