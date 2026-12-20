// The four layers of a system, which are also the four physical layers of the instrument (top to bottom).
// "How I build" explains them, every project shows its own stack sorted into them, and the estimate shows which
// layers each package and add-on adds. Facts come from the project files and data/rate-card.json; this file only
// sorts them into layers.
export type LayerId = 'ui' | 'features' | 'backend' | 'data';
export const LAYERS: { id: LayerId; name: string; part: string; text: string }[] = [
  { id: 'ui', name: 'Interface', part: 'the top plate', text: 'What your customers see and tap: websites, admin panels and mobile apps.' },
  { id: 'features', name: 'Features', part: 'the modules', text: 'What plugs in: online payments, AI, alerts and QR scanning.' },
  { id: 'backend', name: 'Backend', part: 'the logic board', text: 'The logic underneath: accounts, bookings, rules, and the APIs the apps talk to.' },
  { id: 'data', name: 'Data & hosting', part: 'the base', text: 'Where everything is kept and served from, set up to hold up as the business grows.' },
];

// Which layer each tool belongs to. A project tool missing here stops the build, so nothing is silently dropped.
const TOOL_LAYER: Record<string, LayerId> = {
  React: 'ui', 'Next.js': 'ui', TypeScript: 'ui', JavaScript: 'ui', Vite: 'ui', Tailwind: 'ui', 'Vue.js': 'ui', Flutter: 'ui', 'React Native': 'ui', Filament: 'ui',
  Stripe: 'features', ToyyibPay: 'features', Billplz: 'features', CHIP: 'features', 'Gemini AI': 'features', 'Gemini API': 'features', 'AI APIs': 'features', Webhooks: 'features',
  Laravel: 'backend', PHP: 'backend', 'REST APIs': 'backend',
  MySQL: 'data', PostgreSQL: 'data',
};
// Different names for the same tool across the content files.
const SAME: Record<string, string> = { 'Gemini API': 'Gemini AI' };
export function byLayer(tools: string[], strict = true) {
  const out: Record<LayerId, string[]> = { ui: [], features: [], backend: [], data: [] };
  for (const raw of tools) {
    const t = SAME[raw] ?? raw, l = TOOL_LAYER[t];
    if (l) { if (!out[l].includes(t)) out[l].push(t); } else if (strict) throw new Error(`layers.ts: no layer for "${t}". Add it to TOOL_LAYER.`);
  }
  return out;
}

// What each package and add-on puts on each layer, read from its description in the rate card.
export const PACKAGE_LAYERS: Record<string, Partial<Record<LayerId, string>>> = {
  'web-landing': { ui: 'Landing page' },
  'web-business': { ui: 'Business website' },
  'web-cms': { ui: 'Website', backend: 'Admin to edit content' },
  'sys-starter': { ui: 'Online forms', backend: 'Admin dashboard', data: 'Records and reports' },
  'sys-business': { ui: 'Staff logins', features: 'Online payments', backend: 'Roles and rules', data: 'Sales reports' },
  'sys-saas': { ui: 'Customer app', features: 'Monthly billing', backend: 'Many customers, one system', data: 'Customer data' },
  'mob-pwa': { ui: 'Web app', features: 'Push notifications' },
  'mob-app': { ui: 'Android + iPhone app' },
  'mob-pro': { ui: 'App', features: 'In-app payments, QR scanning', backend: 'Admin system', data: 'Records' },
  'care-basic': { data: 'Updates and backups' },
  'care-pro': { data: 'Updates, backups and support' },
  'care-hourly': { data: 'Fixes and changes' },
  'addon-payment': { features: 'Online payment' },
  'addon-ai': { features: 'AI chatbot' },
  'addon-notify': { features: 'WhatsApp / email alerts' },
  'addon-language': { ui: 'Extra language' },
  'addon-page': { ui: 'Extra pages' },
  'addon-hosting': { data: 'Domain and hosting' },
};
// Modules that drop into the features layer of the picture, by package or add-on.
export const MODULES: { id: string; color: string; from: string[] }[] = [
  { id: 'pay', color: '#f0ab90', from: ['sys-business', 'mob-pro', 'addon-payment', 'sys-saas'] },
  { id: 'ai', color: '#c4b6e6', from: ['addon-ai'] },
  { id: 'alert', color: '#9dd1bb', from: ['addon-notify', 'mob-pwa'] },
  { id: 'qr', color: '#f2d696', from: ['mob-pro'] },
];
// Modules a project's own tools put on the features layer.
const TOOL_MODULE: Record<string, string> = { Stripe: 'pay', ToyyibPay: 'pay', Billplz: 'pay', CHIP: 'pay', 'Gemini AI': 'ai', 'Gemini API': 'ai', 'AI APIs': 'ai', Webhooks: 'alert' };
export const modulesOf = (tools: string[]) => [...new Set(tools.map((t) => TOOL_MODULE[t]).filter(Boolean))];
