export const languages = ['en', 'zh', 'fr', 'es'];
const locale = { en: 'en-GB', zh: 'zh-CN', fr: 'fr-FR', es: 'es-ES' };

export function preference(key, value) {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch { return null; }
}

export function restoreTheme(theme = preference('jiake-theme')) {
  return document.documentElement.dataset.theme = theme === 'light' ? 'light' : 'dark';
}

export async function serviceUrl() {
  if (location.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(location.hostname)) {
    return new URL('/_guestbook-api/', location.origin);
  }
  const response = await fetch(new URL('guestbook-service.json', import.meta.url), { cache: 'no-store' });
  if (!response.ok) throw new Error('unavailable');
  const config = await response.json();
  if (!config.api) return null;
  const url = new URL(config.api);
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('unavailable');
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

export async function requestNotes(base, route, options = {}) {
  if (!base) throw new Error('notOpen');
  const { body, token, ...rest } = options;
  const headers = { Accept: 'application/json' };
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(new URL(route, base), {
    ...rest, headers, body: body ? JSON.stringify(body) : undefined,
    credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(10000)
  });
  let payload;
  try { payload = await response.json(); } catch { throw new Error('unavailable'); }
  if (!response.ok) throw new Error(payload.error || 'unavailable');
  return payload;
}

export function noteElement(note, lang, guest) {
  const item = document.createElement('li');
  const heading = document.createElement('div');
  const name = document.createElement('strong');
  const date = document.createElement('time');
  const message = document.createElement('p');
  item.className = 'gb-entry';
  heading.className = 'gb-entry-top';
  name.dir = message.dir = 'auto';
  name.textContent = note.nickname || guest;
  message.textContent = note.message;
  const instant = new Date(note.createdAt);
  if (!Number.isNaN(instant.getTime())) {
    date.dateTime = instant.toISOString();
    date.textContent = new Intl.DateTimeFormat(locale[lang], { dateStyle: 'medium', timeZone: 'Asia/Shanghai' }).format(instant);
  }
  heading.append(name, date);
  item.append(heading, message);
  return item;
}
