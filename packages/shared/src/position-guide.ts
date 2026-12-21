import { z } from 'zod';
import { positionSummarySchema } from './technique';

/** Long text of a position page (`/positions/:slug`), plain text only. */
export const positionGuideSchema = z.strictObject({
  /** Meta description of the page. */
  summary: z.string().trim().min(1).max(200),
  sections: z
    .array(
      z
        .strictObject({
          title: z.string().trim().min(1).max(120),
          paragraphs: z.array(z.string().trim().min(1).max(1000)).max(10),
          items: z.array(z.string().trim().min(1).max(400)).max(12),
        })
        .refine((s) => s.paragraphs.length + s.items.length > 0, { message: 'empty section' }),
    )
    .min(1)
    .max(12),
});
export type PositionGuide = z.infer<typeof positionGuideSchema>;

/**
 * `GET /api/positions/:slug`. A resource of its own: the released mobile app reads positions.json
 * and graph.json with strict schemas, so the guide must never be added to those.
 */
export const positionDetailSchema = z.strictObject({
  ...positionSummarySchema.shape,
  description: z.string(),
  guide: positionGuideSchema.nullable(),
});
export type PositionDetail = z.infer<typeof positionDetailSchema>;

/** Same title and description in the app and in the static prerender. */
export const positionPageTitle = (p: Pick<PositionDetail, 'name'>): string =>
  `${p.name} en jiu-jitsu brésilien · Tatamap`;
export const positionPageDescription = (p: PositionDetail): string =>
  p.guide?.summary ?? `${p.name} : ${p.description}`;
