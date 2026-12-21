import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

// Capability ids, shared by parts, projects and experiments ("01"–"06").
const partId = z.enum(['01', '02', '03', '04', '05', '06']);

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
      parts: z.array(partId),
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

const parts = defineCollection({
  loader: file('./src/content/parts.yaml'),
  schema: z.object({
    name: z.string(),
    control: z.string(),
    summary: z.string().optional(), // left empty until Syafiq writes it; nothing is shown
    tools: z.array(z.string()),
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
    // Parts of the instrument this role added (shown on About): ui, backend, data, plugs (integrations), hosting.
    // Read from `did`; Syafiq to confirm.
    adds: z.array(z.enum(['ui', 'backend', 'data', 'plugs', 'hosting'])).default([]),
  }),
});

const lab = defineCollection({
  loader: file('./src/content/lab.yaml'),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    kind: z.enum(['simulation', 'replay', 'live in your browser']),
    status: z.enum(['building', 'planned', 'ready']),
    summary: z.string(),
    parts: z.array(partId),
  }),
});

export const collections = { projects, parts, experience, lab };
