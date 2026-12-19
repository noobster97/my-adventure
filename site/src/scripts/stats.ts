// Cookie-free visitor stats with Umami: page views plus a few clicks that matter. Never runs locally or in previews.
const id = document.querySelector<HTMLMetaElement>('meta[name="analytics-id"]')?.content;
const live = location.hostname === 'noobster97.github.io';
if (id && live) {
  const s = document.createElement('script');
  s.defer = true; s.src = 'https://cloud.umami.is/script.js'; s.dataset.websiteId = id; s.dataset.doNotTrack = 'true';
  document.head.append(s);
  const track = (name: string, data?: Record<string, string>) => (window as any).umami?.track(name, data);
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest('a'); if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href.includes('wa.me')) track(/resume/i.test(href) ? 'resume-request' : 'whatsapp-click', { page: location.pathname });
    else if (href.startsWith('mailto:')) track('email-click', { page: location.pathname });
    else if (/^https?:/.test(href) && !href.includes(location.host)) track('outbound-click', { url: href });
  });
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('.idea-btn, .snd')) track('instrument-play'); });
}
