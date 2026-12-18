// One place for the facts shown across the site. Everything here comes from the current site or data/rate-card.json.
export const site = {
  name: 'Muhammad Syafiq',
  shortName: 'Syafiq',
  role: 'Software engineer',
  location: 'Sungai Petani, Kedah, Malaysia',
  languages: 'Bahasa Melayu · English',
  email: 'muhammadsyafiq1102@gmail.com',
  whatsapp: '601114648597',
  github: 'https://github.com/noobster97',
  linkedin: 'https://www.linkedin.com/in/muhammadsyafiq97',
  description:
    "Muhammad Syafiq, a software engineer in Kedah, Malaysia, builds business systems, payment integrations and AI-assisted tools.",
};
export const wa = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
