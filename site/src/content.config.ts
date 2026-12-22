import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

// A claim may only appear on the site once Syafiq has confirmed it (verified: true).
// Unverified claims stay in the content files, are not rendered, and are listed by `npm run check:content`.
const claim = z.object({ text: z.string(), verified: z.boolean().default(false), source: z.string().optional() });

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      order: z.number(),
      kind: z.string(),               // e.g. "SaaS platform"
      domain: z.string(),             // e.g. "Photography booking"
      summary: z.string(),            // one sentence, from the current site
      status: z.enum(['live', 'delivered', 'internal']),
      stack: z.array(z.string()),
      trade: z.string(),              // the line under the name on the street
      colour: z.string(),             // the shop's wall colour, used on its page
      does: z.array(z.string()),      // what it does, only things seen working
      video: z.string().optional(),   // a file in public/video/
      links: z.object({ live: z.url().optional(), repo: z.url().optional() }).default({}),
      confidential: z.boolean().default(false),
      // Filled in with Syafiq; any section left empty is simply not shown.
      role: z.string().optional(),
      year: z.string().optional(),
      problem: z.string().optional(),
      flow: z.array(z.string()).optional(), // how one request moves through the system
      decisions: z.array(z.object({ title: z.string(), choice: z.string(), tradeoff: z.string() })).default([]),
      outcomes: z.array(claim).default([]),
      media: z.array(z.object({ src: image(), alt: z.string() })).default([]),
    }),
});

const experience = defineCollection({
  loader: file('./src/content/experience.yaml'),
  schema: z.object({
    rev: z.string(),
    from: z.string(),
    to: z.string(),
    role: z.string(),
    org: z.string(),
    did: z.array(z.string()),
    // Which layers of a system this role worked on.
    covers: z.array(z.enum(['ui', 'backend', 'data', 'plugs', 'hosting'])).default([]),
  }),
});


export const collections = { projects, experience };
