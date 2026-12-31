import { z } from 'zod';
import { slugSchema } from './common';

/** Text shown as is. Not trimmed: the spaces around a link belong to the sentence. */
const textSchema = z
  .string()
  .min(1)
  .max(1000)
  .refine((s) => s.trim() !== '' || s === ' ', { message: 'empty text' });
const linkTextSchema = z.string().trim().min(1).max(120);

/**
 * A piece of a sentence: plain text, a link to another technique (by slug, checked at import) or an
 * https source. Never HTML or Markdown: every piece is escaped where it is shown.
 */
export const guideInlineSchema = z.union([
  textSchema,
  z.strictObject({ technique: slugSchema, text: linkTextSchema }),
  z.strictObject({ href: z.url({ protocol: /^https$/ }).max(500), text: linkTextSchema }),
]);
export type GuideInline = z.infer<typeof guideInlineSchema>;

const paragraphSchema = z.array(guideInlineSchema).min(1).max(20);
export type GuideParagraph = z.infer<typeof paragraphSchema>;

/** Long text of a technique page, written in the content files. */
export const techniqueGuideSchema = z.strictObject({
  intro: z.array(paragraphSchema).min(1).max(5),
  /** Sentence before the list of reactions, rarely needed. */
  reactionsIntro: paragraphSchema.optional(),
  /** "If the opponent reacts": the reaction (`lead`), then what to do. */
  reactions: z
    .array(z.strictObject({ lead: z.string().trim().min(1).max(200), text: paragraphSchema }))
    .min(1)
    .max(8),
  safety: z.array(paragraphSchema).min(1).max(5),
});
export type TechniqueGuide = z.infer<typeof techniqueGuideSchema>;

/**
 * `GET /api/guides/:slug`. A resource of its own: the released mobile app reads techniques.json and
 * techniques/<slug>.json with strict schemas, so the guide must never be added to those. Every
 * published technique has one (`guide: null` without text): the page never gets a 404.
 */
export const techniqueGuideResponseSchema = z.strictObject({
  guide: techniqueGuideSchema.nullable(),
});
export type TechniqueGuideResponse = z.infer<typeof techniqueGuideResponseSchema>;

/** Every inline piece of a guide. */
export const guideInlines = (g: TechniqueGuide): GuideInline[] =>
  [...g.intro, g.reactionsIntro ?? [], ...g.reactions.map((r) => r.text), ...g.safety].flat();

/** The slugs a guide links to. */
export const guideTechniqueLinks = (g: TechniqueGuide): string[] =>
  guideInlines(g).flatMap((p) => (typeof p !== 'string' && 'technique' in p ? [p.technique] : []));

/** Same headings in the app and in the static prerender. */
export const TECHNIQUE_GUIDE_TITLES = {
  intro: 'Introduction',
  reactions: 'Si l’adversaire réagit',
  safety: 'Sécurité et règles',
} as const;
