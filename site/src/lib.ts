// Every internal link goes through url() so the /my-adventure/ base path is never forgotten.
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (path = '') => base + path.replace(/^\//, '');
export const rm = (n: number) => 'RM ' + n.toLocaleString('en-MY');
// "Admin dashboard", "Reports in 1 click" → "Admin dashboard, reports in 1 click". Names keep their capitals.
const NAMES = /^(Android|OutSystems|WhatsApp|Google|[A-Z]{2,})/;
export const sentence = (list: string[]) => list.map((t, i) => (i && !NAMES.test(t) ? t[0].toLowerCase() + t.slice(1) : t)).join(', ');
