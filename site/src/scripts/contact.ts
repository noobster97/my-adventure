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

/** Sends a message to Syafiq's inbox through Web3Forms (web3forms.com, free). The key is public by design: it only lets
 *  a page send to the inbox it was made for, and the address itself never sits in the page. Throws when it fails. */
export async function post(fields: Record<string, unknown>) {
  const body = new FormData(); for (const [k, v] of Object.entries({ access_key: '26cf004a-98de-4a99-b887-11672323cb71', from_name: 'Portfolio website', ...fields })) body.append(k, String(v ?? ''));
  const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { Accept: 'application/json' }, body, signal: AbortSignal.timeout(20000) }), out = await r.json().catch(() => ({}));
  if (!r.ok || out.success !== true) throw new Error(out.message || String(r.status));
}
