// The rate card has one source of truth: data/rate-card.json at the repository root (edited by Syafiq).
import card from '../../../data/rate-card.json';
export const rateCard = card;
// "From" price = the first package in each category, as on the current site (e.g. Care: RM 150/month, not the hourly rate).
export const fromPrices = card.categories.map((c) => {
  const p = c.packages[0];
  return { id: c.id, name: c.name, price: p.price, suffix: p.suffix || '' };
});
