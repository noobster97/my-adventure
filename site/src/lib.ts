// Every internal link goes through url() so the /my-adventure/ base path is never forgotten.
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (path = '') => base + path.replace(/^\//, '');
export const partColor: Record<string, string> = { '01': 'var(--shell)', '02': 'var(--peach)', '03': 'var(--slate)', '04': 'var(--butter)', '05': 'var(--mint)', '06': 'var(--lilac)' };
export const rm = (n: number) => 'RM ' + n.toLocaleString('en-MY');
