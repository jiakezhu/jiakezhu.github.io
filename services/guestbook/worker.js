const encoder = new TextEncoder();
const tokenPattern = /^[A-Za-z0-9_-]{32,128}$/;
const submissionPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const states = new Set(['pending', 'public', 'hidden']);
const methods = { '/notes': ['GET', 'POST'], '/review': ['GET', 'PATCH'] };
const notesPerPage = 12;
const windowMs = 10 * 60 * 1000;

function json(payload, status, headers) {
  return Response.json(payload, { status, headers });
}

function error(code, status, headers) {
  return json({ error: code }, status, headers);
}

function transferHeaders(request, env) {
  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    Vary: 'Origin'
  });
  if (env.SITE_ORIGIN && request.headers.get('Origin') === env.SITE_ORIGIN) {
    headers.set('Access-Control-Allow-Origin', env.SITE_ORIGIN);
  }
  return headers;
}

async function readJson(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('Content-Type') || '')) {
    return { error: 'invalid', status: 415 };
  }
  const maxBytes = 4096;
  if (Number(request.headers.get('Content-Length')) > maxBytes) return { error: 'tooLong', status: 413 };
  const reader = request.body?.getReader();
  if (!reader) return { error: 'invalid', status: 400 };
  const chunks = [];
  let bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel().catch(() => {});
        return { error: 'tooLong', status: 413 };
      }
      chunks.push(value);
    }
    const joined = new Uint8Array(bytes);
    let offset = 0;
    for (const chunk of chunks) { joined.set(chunk, offset); offset += chunk.length; }
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(joined));
    if (value && typeof value === 'object' && !Array.isArray(value)) return { value };
  } catch { /* Malformed UTF-8 or JSON is not a note. */ }
  return { error: 'invalid', status: 400 };
}

async function reviewAuthorized(request, env) {
  const supplied = request.headers.get('Authorization')?.match(/^Bearer ([A-Za-z0-9_-]{32,128})$/)?.[1];
  if (!supplied || !tokenPattern.test(env.OWNER_TOKEN || '')) return false;
  const digest = value => crypto.subtle.digest('SHA-256', encoder.encode(value)).then(bytes => new Uint8Array(bytes));
  const [left, right] = await Promise.all([digest(supplied), digest(env.OWNER_TOKEN)]);
  let different = 0;
  for (let i = 0; i < left.length; i++) different |= left[i] ^ right[i];
  return different === 0;
}

async function rateKey(request, env, now) {
  const ip = request.headers.get(env.RATE_FROM_PAGES === '1' ? 'X-Notes-Client-IP' : 'CF-Connecting-IP') || 'unknown';
  const day = Math.floor(now / 86400000);
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.RATE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const digest = await crypto.subtle.sign('HMAC', key, encoder.encode(day + ':' + ip));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function cleanMessage(value) {
  if (typeof value !== 'string' || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value)) return { error: 'invalid' };
  const message = value.replace(/\r\n?/g, '\n').normalize('NFC').trim();
  if (!message) return { error: 'required' };
  if (message.length > 600) return { error: 'tooLong' };
  return { message };
}

export function validateNote(input) {
  if (typeof input.nickname !== 'string' ||
      typeof input.submission !== 'string' || !submissionPattern.test(input.submission) ||
      (input.website !== undefined && input.website !== '') ||
      /[\u0000-\u001f\u007f]/.test(input.nickname)) return { error: 'invalid' };
  const nickname = input.nickname.normalize('NFC').trim();
  const cleaned = cleanMessage(input.message);
  if (cleaned.error) return cleaned;
  if (nickname.length > 32) return { error: 'tooLong' };
  return { nickname, message: cleaned.message, submission: input.submission };
}

async function listNotes(url, env, headers, state) {
  const raw = url.searchParams.get('before');
  const before = raw === null ? Number.MAX_SAFE_INTEGER : Number(raw);
  if (raw !== null && (!/^[1-9]\d{0,15}$/.test(raw) || !Number.isSafeInteger(before))) return error('invalid', 400, headers);
  const { results } = await env.DB.prepare(
    'SELECT n.id, n.nickname, n.message, n.created_at AS createdAt, r.message AS replyMessage, r.created_at AS replyAt ' +
    'FROM notes n LEFT JOIN replies r ON r.note_id = n.id WHERE n.state = ? AND n.id < ? ORDER BY n.id DESC LIMIT ?'
  ).bind(state, before, notesPerPage + 1).all();
  const notes = results.slice(0, notesPerPage).map(({ replyMessage, replyAt, ...note }) =>
    replyMessage ? { ...note, reply: { message: replyMessage, createdAt: replyAt } } : note);
  return json({ notes, before: results.length > notesPerPage ? notes.at(-1).id : null }, 200, headers);
}

async function submit(request, env, headers) {
  const body = await readJson(request);
  if (body.error) return error(body.error, body.status, headers);
  const note = validateNote(body.value);
  if (note.error) return error(note.error, 400, headers);
  const now = Date.now(), start = now - windowMs;
  const key = await rateKey(request, env, now);
  // One atomic statement enforces both limits even for simultaneous requests.
  const row = await env.DB.prepare(
    'INSERT INTO notes(submission, nickname, message, created_at, rate_key) SELECT ?, ?, ?, ?, ? ' +
    'WHERE (SELECT count(*) FROM notes WHERE rate_key = ? AND created_at >= ?) < 3 ' +
    'AND (SELECT count(*) FROM notes WHERE created_at >= ?) < 45 ' +
    'ON CONFLICT(submission) DO NOTHING RETURNING id'
  ).bind(note.submission, note.nickname, note.message, now, key, key, start, start).first();
  if (row) return json({ status: 'received' }, 201, headers);
  const existing = await env.DB.prepare('SELECT nickname, message FROM notes WHERE submission = ?').bind(note.submission).first();
  if (existing) return existing.nickname === note.nickname && existing.message === note.message
    ? json({ status: 'received' }, 200, headers) : error('invalid', 409, headers);
  headers.set('Retry-After', String(windowMs / 1000));
  return error('slowDown', 429, headers);
}

async function replyToNote({ id, state, message: input }, env, headers) {
  if (state !== 'pending' && state !== 'public') return error('invalid', 400, headers);
  const { message, error: code } = cleanMessage(input);
  if (code) return error(code, 400, headers);
  const save = env.DB.prepare(
    'INSERT INTO replies (note_id, message, created_at) ' +
    'SELECT id, ?, ? FROM notes WHERE id = ? AND state = ? ' +
    'ON CONFLICT(note_id) DO UPDATE SET created_at = CASE WHEN replies.message = excluded.message ' +
    'THEN replies.created_at ELSE excluded.created_at END, message = excluded.message RETURNING note_id'
  ).bind(message, Date.now(), id, state);
  const changes = [save];
  if (state === 'pending') {
    // The public note and its reply become visible together, never half-published.
    changes.push(env.DB.prepare(
      "UPDATE notes SET state = 'public' WHERE state = 'pending' AND id = ? AND EXISTS (SELECT 1 FROM replies WHERE note_id = ?)"
    ).bind(id, id));
  }
  const [result] = await env.DB.batch(changes);
  return result.results.length ? json({ status: 'public' }, 200, headers) : error('stateChanged', 409, headers);
}

async function review(request, url, env, headers) {
  if (!await reviewAuthorized(request, env)) return error('unauthorized', 401, headers);
  if (request.method === 'GET') {
    const state = url.searchParams.get('state') || 'pending';
    return states.has(state) ? listNotes(url, env, headers, state) : error('invalid', 400, headers);
  }
  const body = await readJson(request);
  if (body.error) return error(body.error, body.status, headers);
  const { id, action } = body.value;
  if (!Number.isSafeInteger(id) || id < 1) return error('invalid', 400, headers);
  if (action === 'reply') return replyToNote(body.value, env, headers);
  if (!['publish', 'hide'].includes(action)) return error('invalid', 400, headers);
  const state = action === 'publish' ? 'public' : 'hidden';
  const result = await env.DB.prepare('UPDATE notes SET state = ? WHERE id = ? RETURNING id').bind(state, id).first();
  return result ? json({ status: state }, 200, headers) : error('notFound', 404, headers);
}

export default {
  async fetch(request, env) {
    const headers = transferHeaders(request, env);
    const url = new URL(request.url);
    if (!Object.hasOwn(methods, url.pathname)) return error('notFound', 404, headers);
    const origin = request.headers.get('Origin');
    if ((origin && origin !== env.SITE_ORIGIN) || (request.method !== 'GET' && origin !== env.SITE_ORIGIN)) {
      return error('forbidden', 403, headers);
    }
    const allowed = methods[url.pathname];
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', allowed.join(', '));
      headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      headers.set('Access-Control-Max-Age', '600');
      return new Response(null, { status: 204, headers });
    }
    if (!allowed.includes(request.method)) return error('method', 405, headers);
    if (!env.DB || !env.SITE_ORIGIN) return error('unavailable', 503, headers);
    // Do not collect public messages before an owner can moderate them and the
    // submission limits are configured.
    if (url.pathname === '/notes' &&
        (!tokenPattern.test(env.OWNER_TOKEN || '') || !tokenPattern.test(env.RATE_KEY || ''))) {
      return error('unavailable', 503, headers);
    }
    try {
      if (url.pathname === '/review') return await review(request, url, env, headers);
      if (request.method === 'GET') return await listNotes(url, env, headers, 'public');
      return await submit(request, env, headers);
    } catch {
      // Never echo credentials, message text, database errors or user identifiers.
      return error('unavailable', 503, headers);
    }
  },
  scheduled(_event, env, ctx) {
    ctx.waitUntil(env.DB.prepare('UPDATE notes SET rate_key = NULL WHERE rate_key IS NOT NULL AND created_at < ?')
      .bind(Date.now() - 86400000).run());
  }
};
