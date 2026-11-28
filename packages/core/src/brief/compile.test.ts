import { describe, expect, it } from 'vitest';

import type { BriefAst, Directive, Frontmatter, RichText } from './ast.js';
import { compile, compileDeferred } from './compile.js';
import { type ResolvedBrief, resolve } from './resolve.js';
import { formatCatalogue } from '../config/formats.js';
import type { AssetResolver } from '../ports/asset-resolver.js';
import { GAP_COLOR } from '../scene/gap.js';
import type { AssetRef } from '../scene/primitives.js';
import type { Face, FaceCache } from '../text/face.js';
import type { Frame, Scene } from '../scene/scene.js';
import { sourceRange } from '../source/range.js';
import {
  type DeferredTemplate,
  type Template,
  type TemplateContext,
  defineTemplate,
} from '../template/define.js';
import { TemplateError } from '../template/errors.js';
import { type TemplateManifest, parseManifest } from '../template/manifest.js';
import { frame, group, image, text } from '../template/nodes.js';
import type { TemplateRegistry } from '../template/registry.js';
import { runsOf } from '../template/runs.js';
import { font, imagePaint, run, solid } from '../template/values.js';

/**
 * The acceptance criterion is a whole pipeline, so the test is one: a real manifest, a
 * brief that satisfies it, a `promo-curso` written in the SDK, and the assertion that
 * three slides in two formats come out as three artworks of two frames each that
 * `parseScene` accepts. Anything short of that would be testing `compile`'s arithmetic
 * rather than its output.
 */

const MANIFEST_SOURCE = `name: promo-curso
version: 1.0.0
formats: [feed, story]
slots:
  titulo: { type: rich-text, required: true }
  imagem: { type: image }
  cor: { type: enum, values: [azul, laranja], default: azul }
  slide: { type: rich-text, repeat: true, min: 1, max: 10 }
adjustments:
  destaque: { type: flag, applies: [slide] }
  tom: { type: enum, values: [claro, escuro], applies: [slide] }
`;

function manifestOf(source: string): TemplateManifest {
  const parsed = parseManifest(source, 'manifest.yaml');
  if (!parsed.ok) throw new Error(parsed.error.map((item) => item.message).join('; '));
  return parsed.value;
}

const MANIFEST = manifestOf(MANIFEST_SOURCE);

const PHOTO: AssetRef = { id: 'prof-ana', source: 'file', path: './ana.png', hash: 'sha256-1f' };

const assets: AssetResolver = {
  base: 'briefs/',
  resolve: (reference) => Promise.resolve(reference === './ana.png' ? PHOTO : undefined),
};

const registry: TemplateRegistry = {
  list: () => [MANIFEST],
  get: (name) => (name === MANIFEST.name ? MANIFEST : undefined),
  formatsOf: (name) => (name === MANIFEST.name ? MANIFEST.formats : undefined),
  directoryOf: () => 'templates/promo-curso',
  failures: [],
};

const inter = font('Inter');

/** The project's `formats.yaml`, which is where a size lives now (TYTO-56). */
const FORMATS = formatCatalogue({
  feed: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
});

/** The palette the manifest's `cor` enum names; only the template knows what a name is. */
const PALETTE: Readonly<Record<string, string>> = { azul: '#0c2340', laranja: '#ff5900' };

/**
 * `promo-curso`, written the way `docs/template-authoring.md` shows a `template.ts`.
 *
 * It is a fixture, not the shipped template — that is E4.4 — but it exercises everything
 * `compile` has to hand a template: both formats, the repeat slot resolved to this slide,
 * an adjustment, an image asset, and rich text that carries bold and a mark.
 */
const promoCurso: Template = defineTemplate(MANIFEST, (context) => {
  const cor = context.slots.cor?.value;
  const background = solid(PALETTE[cor?.kind === 'enum' ? cor.value : 'azul'] ?? '#000000');
  const foto = context.slots.imagem?.value;
  const slide = context.slots.slide?.value;
  const titulo = context.slots.titulo?.value;

  return frame({
    format: context.format,
    size: context.size,
    background,
    idPrefix: context.idPrefix,
    children: [
      ...(foto?.kind === 'image'
        ? [image({ asset: foto.asset, size: { w: context.size.w, h: 620 } })]
        : []),
      group({
        id: `${context.idPrefix}.copy`,
        transform: { y: 660 },
        children: [
          text({
            box: { w: 920 },
            runs: [
              run(`${context.artwork.index + 1}/${context.artwork.count}`, {
                font: inter,
                size: 32,
                color: '#ffffff',
              }),
            ],
          }),
          // Guarded, the way a template guards its own cover. A required slot the
          // brief left unset reaches a template as an absent slot, and a `text` node with
          // no runs is `E_SCENE_EMPTY_TEXT` — which is fatal, and would replace the gap
          // stamp with a scene that does not parse (ADR 0035).
          ...(titulo?.kind === 'rich-text'
            ? [
                text({
                  box: { w: 920 },
                  lineHeight: 1.05,
                  runs: runsOf(
                    titulo.text,
                    { font: inter, size: 96, color: '#ffffff' },
                    {
                      mark: (key, value) =>
                        key === 'cor' ? { color: PALETTE[value] ?? '#fff' } : {},
                    },
                  ) as [ReturnType<typeof run>, ...ReturnType<typeof run>[]],
                }),
              ]
            : []),
          text({
            box: { w: 920 },
            runs: runsOf(slide?.kind === 'rich-text' ? slide.text : [], {
              font: inter,
              size: context.adjustments.destaque === true ? 64 : 48,
              color: '#ffffff',
            }) as [ReturnType<typeof run>, ...ReturnType<typeof run>[]],
          }),
        ],
      }),
    ],
  });
});

function frontmatter(data: Readonly<Record<string, unknown>>): Frontmatter {
  return { data, ranges: {}, range: sourceRange(0, 40) };
}

const AT = sourceRange(0, 1);

function textOf(value: string): RichText {
  return [{ kind: 'text', value, range: AT }];
}

function directive(name: string, body: RichText, extra: Partial<Directive> = {}): Directive {
  return { name, adjustments: [], body, range: AT, nameRange: AT, ...extra };
}

const BRIEF: BriefAst = {
  frontmatter: frontmatter({ template: 'promo-curso', imagem: './ana.png', cor: 'laranja' }),
  directives: [
    directive('titulo', [
      { kind: 'text', value: 'Direito ', range: AT },
      { kind: 'bold', children: textOf('Constitucional'), range: AT },
      { kind: 'break', range: AT },
      { kind: 'mark', key: 'cor', value: 'azul', children: textOf('Turma nova'), range: AT },
    ]),
    directive('slide', textOf('O que cai na prova')),
    directive('slide', textOf('Como estudar'), {
      adjustments: [{ name: 'destaque', range: AT }],
    }),
    directive('slide', textOf('Garanta sua vaga')),
  ],
  range: sourceRange(0, 300),
};

async function resolved(ast: BriefAst = BRIEF): Promise<ResolvedBrief> {
  const result = await resolve(ast, { registry, assets });
  if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));
  return result.value;
}

async function compiled(template: Template = promoCurso): Promise<Scene> {
  const result = compile(await resolved(), template, { formats: FORMATS });
  if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));
  return result.value;
}

function framesOf(scene: Scene): readonly Frame[] {
  return scene.artworks.flatMap((artwork) => artwork.frames);
}

describe('three slides in two formats', () => {
  it('yields three artworks of two frames each, and parseScene accepts it', async () => {
    const scene = await compiled();

    expect(scene.artworks).toHaveLength(3);
    for (const artwork of scene.artworks) expect(artwork.frames).toHaveLength(2);
    expect(framesOf(scene).map((item) => item.format)).toEqual([
      'feed',
      'story',
      'feed',
      'story',
      'feed',
      'story',
    ]);
  });

  it('names each artwork after the repeatable slot and its position', async () => {
    expect((await compiled()).artworks.map((item) => item.id)).toEqual([
      'slide-1',
      'slide-2',
      'slide-3',
    ]);
  });

  it('gives each slide its own occurrence of the repeat slot, under the slot name', async () => {
    // The third text node of each frame is the slide; the template reads `slots.slide`
    // and gets this slide rather than the list.
    const scene = await compiled();
    const slideTexts = scene.artworks.map((artwork) => {
      const copy = artwork.frames[0]?.children[1];
      const node = copy?.kind === 'group' ? copy.children[2] : undefined;
      return node?.kind === 'text' && node.runs[0]?.kind === 'text' ? node.runs[0].text : '';
    });

    expect(slideTexts).toEqual(['O que cai na prova', 'Como estudar', 'Garanta sua vaga']);
  });

  it('hands the template the adjustments of this slide only', async () => {
    // `{destaque}` is on the second slide, and only its text is the larger size.
    const scene = await compiled();
    const sizes = scene.artworks.map((artwork) => {
      const copy = artwork.frames[0]?.children[1];
      const node = copy?.kind === 'group' ? copy.children[2] : undefined;
      return node?.kind === 'text' && node.runs[0]?.kind === 'text' ? node.runs[0].size : 0;
    });

    expect(sizes).toEqual([48, 64, 48]);
  });

  it('tells the template where it is, so a slide can number itself', async () => {
    const scene = await compiled();
    const counters = scene.artworks.map((artwork) => {
      const copy = artwork.frames[0]?.children[1];
      const node = copy?.kind === 'group' ? copy.children[0] : undefined;
      return node?.kind === 'text' && node.runs[0]?.kind === 'text' ? node.runs[0].text : '';
    });

    expect(counters).toEqual(['1/3', '2/3', '3/3']);
  });
});

describe('every artwork’s adjustments, seen from each one (ADR 0203)', () => {
  // A continuation chain: an answer, then two bare continuations. The third slide can only
  // tell it is still the answer by walking back past the second, so it needs all of them.
  const CHAIN: BriefAst = {
    ...BRIEF,
    directives: [
      directive('titulo', textOf('Questão')),
      directive('slide', textOf('A resposta'), {
        adjustments: [{ name: 'tom', value: 'escuro', range: AT }],
      }),
      directive('slide', textOf('continua'), { adjustments: [{ name: 'destaque', range: AT }] }),
      directive('slide', textOf('e continua')),
    ],
  };
  const EXPECTED = [
    { adjustments: { tom: 'escuro' } },
    { adjustments: { destaque: true } },
    {
      adjustments: {},
    },
  ];

  function recording(seen: TemplateContext[]): Template {
    return defineTemplate(MANIFEST, (context) => {
      seen.push(context);
      return promoCurso.build(context);
    });
  }

  it('hands every call the whole list, in brief order, aligned with artwork.index', async () => {
    const seen: TemplateContext[] = [];
    const result = compile(await resolved(CHAIN), recording(seen), { formats: FORMATS });

    expect(result.ok).toBe(true);
    expect(seen).toHaveLength(6);
    for (const context of seen) {
      expect(context.artworks).toEqual(EXPECTED);
      expect(context.artworks?.[context.artwork.index]?.adjustments).toEqual(context.adjustments);
    }
  });

  it('hands a deferred template the same list, which is what crosses to a plugin', async () => {
    const seen: TemplateContext[] = [];
    const deferred: DeferredTemplate = {
      manifest: MANIFEST,
      buildLater: (context) => {
        seen.push(context);
        return Promise.resolve({ ok: true, value: promoCurso.build(context), diagnostics: [] });
      },
    };

    const result = await compileDeferred(await resolved(CHAIN), deferred, { formats: FORMATS });

    expect(result.ok).toBe(true);
    expect(seen.map((context) => context.artworks)).toEqual(Array(6).fill(EXPECTED));
  });

  it('carries adjustments only, never another slide’s slots', async () => {
    const seen: TemplateContext[] = [];
    compile(await resolved(CHAIN), recording(seen), { formats: FORMATS });

    for (const entry of seen[0]?.artworks ?? [])
      expect(Object.keys(entry)).toEqual(['adjustments']);
  });
});

describe('ids stay unique across a whole scene', () => {
  it('gives every node a distinct id, across artworks and across formats', async () => {
    const scene = await compiled();
    const ids: string[] = [];
    const walkNodes = (
      nodes: readonly Scene['artworks'][number]['frames'][number]['children'][number][],
    ): void => {
      for (const node of nodes) {
        ids.push(node.id);
        if (node.kind === 'group') walkNodes(node.children);
      }
    };
    for (const item of framesOf(scene)) walkNodes(item.children);

    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('slide-1.feed.0');
    expect(ids).toContain('slide-1.story.0');
  });

  it('catches a template that ignores idPrefix, rather than shipping the collision', async () => {
    // The prefix has to carry the artwork *and* the format: either alone collides. A
    // template that forgets it produces `feed.0` in every artwork, and E2.1 says so.
    const forgetful = defineTemplate(MANIFEST, (context) =>
      frame({
        format: context.format,
        size: { w: 100, h: 100 },
        children: [text({ runs: [run('x', { font: inter, size: 12, color: '#fff' })] })],
      }),
    );

    const result = compile(await resolved(), forgetful, { formats: FORMATS });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error[0]?.code).toBe('E_SCENE_DUPLICATE_ID');
  });
});

describe('what compile collects', () => {
  it('declares every font the scene reached for, once', async () => {
    expect((await compiled()).fonts).toEqual([{ family: 'Inter', source: 'bundled' }]);
  });

  it('declares the assets the scene draws, and no others', async () => {
    const scene = await compiled();
    // Six frames all draw the same photo; it is declared once.
    expect(scene.assets).toEqual([PHOTO]);
  });

  it('leaves out an asset the brief resolved and the template chose not to draw', async () => {
    const ignoresPhoto = defineTemplate(MANIFEST, (context) =>
      frame({
        format: context.format,
        size: { w: 100, h: 100 },
        idPrefix: context.idPrefix,
        children: [text({ runs: [run('x', { font: inter, size: 12, color: '#fff' })] })],
      }),
    );

    const result = compile(await resolved(), ignoresPhoto, { formats: FORMATS });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.assets).toEqual([]);
  });

  it('finds an asset used only as a paint, not only one on an image node', async () => {
    const painted = defineTemplate(MANIFEST, (context) =>
      frame({
        format: context.format,
        size: { w: 100, h: 100 },
        background: imagePaint(PHOTO),
        idPrefix: context.idPrefix,
        children: [text({ runs: [run('x', { font: inter, size: 12, color: '#fff' })] })],
      }),
    );

    const result = compile(await resolved(), painted, { formats: FORMATS });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.assets).toEqual([PHOTO]);
  });
});

describe('a template that throws (ADR 0014)', () => {
  it('turns an unexpected exception into E_TEMPLATE_CRASH, never a throw', async () => {
    const broken = defineTemplate(MANIFEST, () => {
      throw new Error('cannot read properties of undefined');
    });

    const result = compile(await resolved(), broken, { formats: FORMATS });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0]?.code).toBe('E_TEMPLATE_CRASH');
      expect(result.error[0]?.message).toContain('promo-curso');
      expect(result.error[0]?.message).toContain('cannot read properties of undefined');
    }
  });

  it('surfaces the diagnostic a TemplateError already carries, rather than wrapping it', async () => {
    // `color('#gggggg')` throws one of these; the message it built is better than
    // anything compile could invent from the outside.
    const badColour = defineTemplate(MANIFEST, () => {
      throw new TemplateError('color', "'#gggggg' is not a hex colour");
    });

    const result = compile(await resolved(), badColour, { formats: FORMATS });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error[0]?.code).toBe('E_TEMPLATE_VALUE');
  });

  it('refuses a template that returns a frame for a format it was not asked for', async () => {
    const confused = defineTemplate(MANIFEST, () =>
      frame({
        format: 'feed',
        size: { w: 100, h: 100 },
        children: [text({ runs: [run('x', { font: inter, size: 12, color: '#fff' })] })],
      }),
    );

    const result = compile(await resolved(), confused, { formats: FORMATS });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0]?.code).toBe('E_TEMPLATE_CRASH');
      expect(result.error[0]?.message).toContain("asked for format 'story' and returned 'feed'");
    }
  });
});

describe('a manifest with nothing repeatable', () => {
  it('still produces one artwork', async () => {
    const single = manifestOf(`name: cartao
version: 1.0.0
formats: [feed]
slots:
  titulo: { type: rich-text, required: true }
`);
    const singleRegistry: TemplateRegistry = {
      list: () => [single],
      get: () => single,
      formatsOf: () => single.formats,
      directoryOf: () => 'templates/cartao',
      failures: [],
    };
    const ast: BriefAst = {
      frontmatter: frontmatter({ template: 'cartao' }),
      directives: [directive('titulo', textOf('Só um'))],
      range: sourceRange(0, 40),
    };
    const result = await resolve(ast, { registry: singleRegistry, assets });
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const scene = compile(
      result.value,
      defineTemplate(single, (context) =>
        frame({
          format: context.format,
          size: context.size,
          idPrefix: context.idPrefix,
          children: [text({ runs: [run('x', { font: inter, size: 12, color: '#fff' })] })],
        }),
      ),
      { formats: FORMATS },
    );

    expect(scene.ok).toBe(true);
    if (scene.ok) {
      expect(scene.value.artworks).toHaveLength(1);
      expect(scene.value.artworks[0]?.id).toBe('artwork-1');
    }
  });
});

describe('the frame size comes from the project, not from the template', () => {
  it('hands each format its own size', async () => {
    const scene = await compiled();
    const sizes = framesOf(scene)
      .slice(0, 2)
      .map((item) => item.size);

    expect(sizes).toEqual([
      { w: 1080, h: 1080 },
      { w: 1080, h: 1920 },
    ]);
  });

  it('refuses a format the project does not define, before building anything', async () => {
    // Reported once, not once per slide: finding out per artwork would say the same thing
    // three times about one missing line in formats.yaml.
    const result = compile(await resolved(), promoCurso, {
      formats: formatCatalogue({ feed: { w: 1080, h: 1080 } }),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.map((item) => item.code)).toEqual(['E_FORMAT_NOT_DEFINED']);
      expect(result.error[0]?.message).toContain("format 'story'");
    }
  });
});

describe('a brief that left a required slot unset is drawn, and stamped', () => {
  const WITHOUT_TITLE: BriefAst = {
    ...BRIEF,
    directives: BRIEF.directives.filter((item) => item.name !== 'titulo'),
  };

  async function partial(): Promise<ReturnType<typeof compile>> {
    const result = await resolve(WITHOUT_TITLE, { registry, assets });
    if (!result.ok) throw new Error(result.error.map((item) => item.message).join('; '));
    expect(result.diagnostics.map((item) => item.code)).toContain('E_MISSING_REQUIRED_SLOT');
    return compile(result.value, promoCurso, { formats: FORMATS });
  }

  it('compiles rather than refusing, which is what ADR 0035 bought', async () => {
    const scene = await partial();

    expect(scene.ok).toBe(true);
    if (!scene.ok) return;
    expect(scene.value.artworks).toHaveLength(3);
  });

  it('puts the stamp on every frame, under an id derived from the frame it marks', async () => {
    const scene = await partial();
    if (!scene.ok) throw new Error('expected a scene');

    const frames = framesOf(scene.value);
    expect(frames).toHaveLength(6);
    for (const item of frames) {
      const stamp = item.children.at(-1);
      expect(stamp?.id).toMatch(/\.gap$/u);
      expect(stamp?.kind).toBe('rect');
      // Last, so it sits over everything the template drew; sized to the frame, so it
      // reads as a band around the whole artwork rather than as part of it.
      if (stamp?.kind !== 'rect') continue;
      expect(stamp.size).toEqual(item.size);
      expect(stamp.stroke?.paint).toEqual({ kind: 'solid', color: GAP_COLOR });
      expect(stamp.stroke?.align).toBe('inside');
      expect(stamp.fill).toBeUndefined();
    }
  });

  it('leaves a whole brief unstamped, which is the control', async () => {
    const scene = await compiled();

    expect(framesOf(scene).flatMap((item) => item.children.map((node) => node.id))).not.toContain(
      'slide-1.feed.gap',
    );
  });

  it('contributes no font and no asset, so the stamp cannot fail an export', async () => {
    // A `Text` marker would need a face declared in the scene and resolved to bytes, and
    // `E_EXPORT_FONT_UNRESOLVED` is still fatal — a marker that can disappear in exactly
    // the runs it exists for is no marker. Geometry is why this list is unchanged.
    const whole = await compiled();
    const partialScene = await partial();
    if (!partialScene.ok) throw new Error('expected a scene');

    expect(partialScene.value.fonts).toEqual(whole.fonts);
    expect(partialScene.value.assets).toEqual(whole.assets);
  });
});

describe('a template reports beside its frame (ADR 0058)', () => {
  // Each slide at its own place in the source, so a range proves which one was meant.
  const SLIDES = [sourceRange(100, 120), sourceRange(130, 150), sourceRange(160, 180)];
  const PLACED: BriefAst = {
    ...BRIEF,
    directives: [
      ...BRIEF.directives.filter((item) => item.name !== 'slide'),
      ...SLIDES.map((range, index) => directive('slide', textOf(`slide ${index}`), { range })),
    ],
  };

  /** `promo-curso`, reporting that its second slide runs 37.4px past the feed's foot. */
  const reporting = defineTemplate(MANIFEST, (context) => {
    if (context.artwork.index === 1 && context.format === 'feed') {
      context.report({ code: 'W_TEMPLATE_OVERFLOW', overflow: 37.4 });
    }
    return promoCurso.build(context);
  });

  it('turns the report into the catalog warning, on the directive the slide came from', async () => {
    const result = compile(await resolved(PLACED), reporting, { formats: FORMATS });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.artworks).toHaveLength(3);
    expect(result.diagnostics).toEqual([
      {
        severity: 'warning',
        code: 'W_TEMPLATE_OVERFLOW',
        message:
          "Artwork 'slide-2' does not fit format 'feed': its content runs 37px past the room the template has, and that part is cut.",
        range: SLIDES[1],
      },
    ]);
  });

  it('turns an orphan report into W_TEMPLATE_ORPHAN naming the word, on the same directive', async () => {
    const orphaned = defineTemplate(MANIFEST, (context) => {
      if (context.artwork.index === 1 && context.format === 'feed') {
        context.report({ code: 'W_TEMPLATE_ORPHAN', word: 'princípio.' });
      }
      return promoCurso.build(context);
    });

    const result = compile(await resolved(PLACED), orphaned, { formats: FORMATS });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics).toEqual([
      {
        severity: 'warning',
        code: 'W_TEMPLATE_ORPHAN',
        message:
          "Artwork 'slide-2' ends a paragraph on the single word 'princípio.' in format 'feed': no size or letter spacing within the template's limits moved another word down to it.",
        range: SLIDES[1],
      },
    ]);
  });

  it('turns a missing-file report into W_TEMPLATE_FILE_MISSING naming the template and the file', async () => {
    const missing = defineTemplate(MANIFEST, (context) => {
      if (context.artwork.index === 1 && context.format === 'feed') {
        context.report({ code: 'W_TEMPLATE_FILE_MISSING', path: 'assets/bg-feed.png' });
      }
      return promoCurso.build(context);
    });

    const result = compile(await resolved(PLACED), missing, { formats: FORMATS });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics).toEqual([
      {
        severity: 'warning',
        code: 'W_TEMPLATE_FILE_MISSING',
        message:
          "Artwork 'slide-2' is drawn without 'assets/bg-feed.png' in format 'feed': template 'promo-curso' has no such file in its folder.",
        range: SLIDES[1],
      },
    ]);
  });

  it('turns a contrast report into W_TEMPLATE_LOW_CONTRAST with both colours and the ratio (TYTO-837)', async () => {
    const pale = defineTemplate(MANIFEST, (context) => {
      if (context.artwork.index === 1 && context.format === 'feed') {
        context.report({
          code: 'W_TEMPLATE_LOW_CONTRAST',
          foreground: '#eceaea',
          background: '#f2c200',
          ratio: 1.5432,
        });
      }
      return promoCurso.build(context);
    });

    const result = compile(await resolved(PLACED), pale, { formats: FORMATS });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.diagnostics).toEqual([
      {
        severity: 'warning',
        code: 'W_TEMPLATE_LOW_CONTRAST',
        message:
          "Artwork 'slide-2' in format 'feed': '#eceaea' on '#f2c200' has a contrast of 1.5:1, too little for template 'promo-curso' to read well; the colours are kept.",
        range: SLIDES[1],
      },
    ]);
  });

  it('puts an unknown-mark report at the directive when no slot writes the mark (ADR 0233)', async () => {
    const unknown = defineTemplate(MANIFEST, (context) => {
      if (context.artwork.index === 1 && context.format === 'feed') {
        context.report({ code: 'W_TEMPLATE_MARK_UNKNOWN', family: 'cor', name: 'roxo' });
      }
      return promoCurso.build(context);
    });

    const result = compile(await resolved(PLACED), unknown, { formats: FORMATS });

    expect(result.ok && result.diagnostics).toEqual([
      {
        severity: 'warning',
        code: 'W_TEMPLATE_MARK_UNKNOWN',
        message:
          "Artwork 'slide-2' in format 'feed': mark 'cor:roxo' names a colour neither template 'promo-curso' nor the brief's colors defines; the text keeps the colour around it.",
        range: SLIDES[1],
      },
    ]);
  });

  it('hands a template no colors when the brief names none, and the brief’s when it does', async () => {
    const seen: unknown[] = [];
    const looking = defineTemplate(MANIFEST, (context) => {
      seen.push('colors' in context ? context.colors : 'absent');
      return promoCurso.build(context);
    });
    const brief = await resolved(PLACED);

    compile(brief, looking, { formats: FORMATS });
    compile({ ...brief, colors: { vermelho: '#e30613' } }, looking, { formats: FORMATS });

    expect(new Set(seen.slice(0, seen.length / 2))).toEqual(new Set(['absent']));
    expect(seen.at(-1)).toEqual({ vermelho: '#e30613' });
  });

  it('says nothing for a template that reports nothing, which is the control', async () => {
    const result = compile(await resolved(PLACED), promoCurso, { formats: FORMATS });

    expect(result.ok && result.diagnostics).toEqual([]);
  });

  it('carries a deferred template’s reports the same way', async () => {
    const deferred: DeferredTemplate = {
      manifest: MANIFEST,
      buildLater: (context) => {
        const answer = reporting.build(context);
        return Promise.resolve({ ok: true, value: answer, diagnostics: [] });
      },
    };

    const result = await compileDeferred(await resolved(PLACED), deferred, { formats: FORMATS });

    expect(result.ok && result.diagnostics.map((item) => [item.code, item.range])).toEqual([
      ['W_TEMPLATE_OVERFLOW', SLIDES[1]],
    ]);
  });
});

describe('a face the font source cannot answer (TYTO-329, ADR 0110)', () => {
  // The italic word at its own place in the source, so the range proves which text is meant.
  const ITALIC_TEXT = sourceRange(120, 125);
  const ITALIC: BriefAst = {
    ...BRIEF,
    directives: [
      ...BRIEF.directives.filter((item) => item.name !== 'slide'),
      directive('slide', [
        { kind: 'text', value: 'Estude com ', range: sourceRange(109, 120) },
        {
          kind: 'italic',
          children: [{ kind: 'text', value: 'calma', range: ITALIC_TEXT }],
          range: sourceRange(119, 126),
        },
      ]),
      directive('slide', textOf('Garanta sua vaga')),
    ],
  };

  const EVEN: Face = { advance: (value) => value.length * 0.5, contentHeight: 1.2 };
  /** Every upright face, and no italic: the bundled package before this card. */
  const uprightOnly: FaceCache = {
    get: (face) => (face.style === 'italic' ? undefined : EVEN),
  };

  it('is an error that is not fatal, on the italic text, once for both formats', async () => {
    const result = compile(await resolved(ITALIC), promoCurso, {
      formats: FORMATS,
      faces: uprightOnly,
    });

    // The scene survives: the preview still draws, and the export is what cannot.
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.artworks).toHaveLength(2);
    expect(result.diagnostics).toEqual([
      {
        severity: 'error',
        code: 'E_FONT_FACE_UNAVAILABLE',
        message:
          "Font 'Inter 400 italic' is not available to template 'promo-curso', so this text cannot be exported. Remove the formatting that asks for it, or use a template whose font has that face.",
        range: ITALIC_TEXT,
      },
    ]);
  });

  it('covers a deferred template, which compiles through the same layout', async () => {
    const deferred: DeferredTemplate = {
      manifest: MANIFEST,
      buildLater: (context) =>
        Promise.resolve({ ok: true, value: promoCurso.build(context), diagnostics: [] }),
    };

    const result = await compileDeferred(await resolved(ITALIC), deferred, {
      formats: FORMATS,
      faces: uprightOnly,
    });

    expect(result.ok && result.diagnostics.map((item) => [item.code, item.range])).toEqual([
      ['E_FONT_FACE_UNAVAILABLE', ITALIC_TEXT],
    ]);
  });

  it('says nothing without faces, because nothing was asked', async () => {
    const result = compile(await resolved(ITALIC), promoCurso, { formats: FORMATS });

    expect(result.ok && result.diagnostics).toEqual([]);
  });

  it('says nothing for a brief whose faces are all there, which is the control', async () => {
    const result = compile(await resolved(), promoCurso, {
      formats: FORMATS,
      faces: uprightOnly,
    });

    expect(result.ok && result.diagnostics).toEqual([]);
  });
});
