// Puts the phone number and email address together only when someone clicks a contact button (see hidden in
// src/data/site.ts). Buttons: <a data-wa="message"> opens WhatsApp, <a data-mail="subject"> opens email. Without
// JavaScript they keep their fallback href (the contact form).
const meta = document.querySelector<HTMLMetaElement>('meta[name="contact"]')?.content.split(',') || [];
const unscramble = (s = '') => [...atob(s)].reverse().join('');
export const phone = () => unscramble(meta[0]);
export const email = () => unscramble(meta[1]);
export const waLink = (text: string) => `https://wa.me/${phone()}?text=${encodeURIComponent(text)}`;
export const mailLink = (subject = '', body = '') => `mailto:${email()}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;

function arm(a: HTMLAnchorElement) {
  // Fill in the real link at the last moment (hover, focus or touch), so middle-click and long-press also work.
  const fill = () => {
    if (a.dataset.wa !== undefined) { a.href = waLink(a.dataset.wa || 'Hi Syafiq'); a.target = '_blank'; a.rel = 'noopener'; }
    else if (a.dataset.mail !== undefined) a.href = mailLink(a.dataset.mail);
  };
  for (const ev of ['pointerenter', 'focus', 'touchstart', 'click']) a.addEventListener(ev, fill, { passive: true });
}
document.querySelectorAll<HTMLAnchorElement>('a[data-wa], a[data-mail]').forEach(arm);
