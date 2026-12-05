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

export function messageElement({ message, sender, createdAt, outgoing = false, receipt = '' }, lang) {
  const item = document.createElement('div');
  const heading = document.createElement('div');
  const name = document.createElement('strong');
  const date = document.createElement('time');
  const bubble = document.createElement('p');
  item.className = 'sms-message ' + (outgoing ? 'sms-out' : 'sms-in');
  heading.className = 'sms-bubble-meta';
  bubble.className = 'sms-bubble';
  name.dir = bubble.dir = 'auto';
  name.textContent = sender;
  bubble.textContent = message;
  const instant = new Date(createdAt);
  if (!Number.isNaN(instant.getTime())) {
    date.dateTime = instant.toISOString();
    date.textContent = new Intl.DateTimeFormat(locale[lang], { dateStyle: 'medium', timeStyle: 'short' }).format(instant);
  }
  heading.append(name, date);
  item.append(heading, bubble);
  if (receipt) {
    const state = document.createElement('p');
    state.textContent = receipt;
    state.className = 'sms-receipt';
    item.append(state);
  }
  return item;
}

export function noteElement(note, lang, guest, owner) {
  const item = document.createElement('li');
  item.className = 'gb-entry';
  item.dataset.noteId = String(note.id);
  item.append(messageElement({ ...note, sender: note.nickname || guest }, lang));
  if (typeof note.reply?.message === 'string' && Number.isSafeInteger(note.reply.createdAt)) {
    item.append(messageElement({ ...note.reply, sender: owner, outgoing: true }, lang));
  }
  return item;
}
