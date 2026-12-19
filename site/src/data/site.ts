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
  // Umami (cookie-free visitor stats), the same website ID as the previous site.
  analyticsId: '3af10241-b1de-4099-b86d-7e510ea34f25',
  description:
    "Muhammad Syafiq, a software engineer in Kedah, Malaysia, builds business systems, payment integrations and AI-assisted tools.",
};
export const wa = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
