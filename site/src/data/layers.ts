// How a system maps onto the instrument, part by part, the way the hardware really works:
//   Interface    = the screen, keys and controls  (what people see and touch)
//   Backend      = the logic board                (the logic underneath)
//   Data         = the memory chips on the board  (where things are kept)
//   Hosting      = the case                       (what holds it and keeps it running)
//   Integrations = the jacks                      (outside services plug in; the board talks to them)
// Integrations are not a layer: they plug in from the side. Facts come from the project files and
// data/rate-card.json; this file only sorts them.
export type LayerId = 'ui' | 'backend' | 'data' | 'hosting';
export type StepId = LayerId | 'plugs';
export const LAYERS: { id: LayerId; name: string }[] = [
  { id: 'ui', name: 'Interface' },
  { id: 'backend', name: 'Backend' },
  { id: 'data', name: 'Data' },
  { id: 'hosting', name: 'Hosting' },
];
// The tour in "How I build", in the order a request travels: screen → board → memory, plus what plugs in, then the case.
export const STEPS: { id: StepId; name: string; part: string; text: string }[] = [
  { id: 'ui', name: 'Interface', part: 'the screen, keys and controls', text: 'What your customers see and tap: websites, admin panels and mobile apps.' },
  { id: 'backend', name: 'Backend', part: 'the logic board', text: 'The logic underneath: accounts, bookings, rules, and the APIs the apps talk to.' },
  { id: 'data', name: 'Data', part: 'the memory chips', text: 'Where records are kept: customers, bookings, payments and reports.' },
  { id: 'plugs', name: 'Integrations', part: 'the jacks', text: 'Outside services plug in here, and the backend talks to them: online payments, AI, WhatsApp and email alerts.' },
  { id: 'hosting', name: 'Hosting', part: 'the case', text: 'What holds it all and keeps it running online: domain, server, updates and backups.' },
];
export const STEP_NAME: Record<string, string> = Object.fromEntries(STEPS.map((s) => [s.id, s.name]));
// Outside services, each a cable into a jack.
export const PLUGS: { id: string; name: string; color: string }[] = [
  { id: 'pay', name: 'Payments', color: '#f0ab90' },
  { id: 'ai', name: 'AI', color: '#c4b6e6' },
  { id: 'alert', name: 'Alerts', color: '#9dd1bb' },
];

// Where each tool goes. A project tool missing here stops the build, so nothing is silently dropped.
const TOOL: Record<string, LayerId | `plug:${string}`> = {
  React: 'ui', 'Next.js': 'ui', TypeScript: 'ui', JavaScript: 'ui', Vite: 'ui', Tailwind: 'ui', 'Vue.js': 'ui', Flutter: 'ui', 'React Native': 'ui', Filament: 'ui',
  Laravel: 'backend', PHP: 'backend', 'REST APIs': 'backend', Webhooks: 'backend',
  MySQL: 'data', PostgreSQL: 'data',
  Stripe: 'plug:pay', ToyyibPay: 'plug:pay', Billplz: 'plug:pay', CHIP: 'plug:pay', 'Gemini AI': 'plug:ai', 'AI APIs': 'plug:ai',
};
// Different names for the same tool across the content files.
const SAME: Record<string, string> = { 'Gemini API': 'Gemini AI' };
export type Sorted = Record<LayerId, string[]> & { plugs: string[]; plugIds: string[] };
export function sortTools(tools: string[], strict = true): Sorted {
  const out: Sorted = { ui: [], backend: [], data: [], hosting: [], plugs: [], plugIds: [] };
  for (const raw of tools) {
    const t = SAME[raw] ?? raw, where = TOOL[t];
    if (!where) { if (strict) throw new Error(`layers.ts: no place for "${t}". Add it to TOOL.`); continue; }
    const list = where.startsWith('plug:') ? out.plugs : out[where as LayerId];
    if (!list.includes(t)) list.push(t);
    if (where.startsWith('plug:') && !out.plugIds.includes(where.slice(5))) out.plugIds.push(where.slice(5));
  }
  return out;
}

// What each package and add-on adds, read from its description in the rate card.
export type Adds = Partial<Record<LayerId, string>> & { plug?: [string, string] };
export const PACKAGE_ADDS: Record<string, Adds> = {
  'web-landing': { ui: 'Landing page' },
  'web-business': { ui: 'Business website' },
  'web-cms': { ui: 'Website', backend: 'Admin to edit content' },
  'sys-starter': { ui: 'Online forms', backend: 'Admin dashboard', data: 'Records and reports' },
  'sys-business': { ui: 'Staff logins', backend: 'Roles and rules', data: 'Sales reports', plug: ['pay', 'Online payments'] },
  'sys-saas': { ui: 'Customer app', backend: 'Many customers, one system', data: 'Customer data', plug: ['pay', 'Monthly billing'] },
  'mob-pwa': { ui: 'Web app', plug: ['alert', 'Push notifications'] },
  'mob-app': { ui: 'Android + iPhone app' },
  'mob-pro': { ui: 'App with QR scanning', backend: 'Admin system', data: 'Records', plug: ['pay', 'In-app payments'] },
  'care-basic': { hosting: 'Updates and backups' },
  'care-pro': { hosting: 'Updates, backups and support' },
  'care-hourly': { hosting: 'Fixes and changes' },
  'addon-payment': { plug: ['pay', 'Online payment'] },
  'addon-ai': { plug: ['ai', 'AI chatbot'] },
  'addon-notify': { plug: ['alert', 'WhatsApp / email alerts'] },
  'addon-language': { ui: 'Extra language' },
  'addon-page': { ui: 'Extra pages' },
  'addon-hosting': { hosting: 'Domain and hosting' },
};
