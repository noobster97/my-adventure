// One place for the facts shown across the site. Everything here comes from the current site or data/rate-card.json.
export const site = {
  name: 'Muhammad Syafiq',
  shortName: 'Syafiq',
  role: 'Freelance software engineer',
  location: 'Sungai Petani, Kedah, Malaysia',
  languages: 'Bahasa Melayu · English',
  // Shown as a small live badge on the first screen. Change the text whenever availability changes.
  availability: 'Available for new projects',
  github: 'https://github.com/noobster97',
  linkedin: 'https://www.linkedin.com/in/muhammadsyafiq97',
  // Contact form: paste a Formspree form address here (https://formspree.io/f/xxxxxxx). While it is empty, the form
  // opens the visitor's email app with their message filled in instead.
  formEndpoint: '',
  // Umami (cookie-free visitor stats), the same website ID as the previous site.
  analyticsId: '3af10241-b1de-4099-b86d-7e510ea34f25',
  description:
    'Muhammad Syafiq is a freelance software engineer in Kedah, Malaysia. Websites, business systems, payment integrations and AI-assisted tools, with clear prices in RM.',
};

// The phone number and email address never appear as text in the pages, so scrapers that read HTML cannot collect
// them. Pages carry them scrambled (reversed, then base64) and src/scripts/contact.ts puts them together on click.
const PHONE = '601114648597';
const EMAIL = 'muhammadsyafiq1102@gmail.com';
const scramble = (s: string) => Buffer.from([...s].reverse().join('')).toString('base64');
export const hidden = { phone: scramble(PHONE), email: scramble(EMAIL) };
