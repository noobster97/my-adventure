// Every internal link goes through url() so the /my-adventure/ base path is never forgotten.
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
export const url = (path = '') => base + path.replace(/^\//, '');
export const rm = (n: number) => 'RM ' + n.toLocaleString('en-MY');
