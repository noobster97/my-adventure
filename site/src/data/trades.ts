// The six kinds of business a visitor can open on the empty lot: what goes on the sign and how the
// shop looks.
export const KINDS = { shop: 'KEDAI', cafe: 'KEDAI KOPI', clinic: 'KLINIK', salon: 'SALON', workshop: 'BENGKEL', office: 'PEJABAT' } as const;
export type Kind = keyof typeof KINDS;
/** `deep` is the accent, dark enough for white text. */
export const LOOK: Record<Kind, { wall: string; trim: string; accent: string; ink: string; deep: string }> = {
  shop: { wall: '#ffd166', trim: '#fffaf0', accent: '#1668c7', ink: '#fff', deep: '#125aae' }, cafe: { wall: '#e9b384', trim: '#fff6e6', accent: '#4a2c1a', ink: '#ffe9c9', deep: '#4a2c1a' },
  clinic: { wall: '#d6f0ea', trim: '#ffffff', accent: '#0e9f6e', ink: '#fff', deep: '#08704c' }, salon: { wall: '#f7b6d2', trim: '#fff5fa', accent: '#3d1b4d', ink: '#ffd7ec', deep: '#3d1b4d' },
  workshop: { wall: '#9fb6c4', trim: '#f5f7f8', accent: '#e5480d', ink: '#fff', deep: '#b83707' }, office: { wall: '#c9c5f1', trim: '#ffffff', accent: '#2b2a63', ink: '#fff', deep: '#2b2a63' },
};
