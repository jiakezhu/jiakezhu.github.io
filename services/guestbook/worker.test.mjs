import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { localGuestbook } from './local.mjs';
import { copy } from '../../assets/guestbook-copy.js';
import worker from './worker.js';

const origin = 'https://jiakezhu.github.io';
const base = 'https://guestbook.test';
const ownerToken = randomBytes(32).toString('hex');
const open = persist => localGuestbook({ origin, ownerToken, persist });
const note = (message = 'Hello from a local test.', extra = {}) => ({ nickname: 'Test guest', message, submission: randomUUID(), ...extra });
function request(runtime, route, { method = 'GET', body, authorized = false, visitor = '192.0.2.1', source = origin } = {}) {
  const headers = { Origin: source, 'CF-Connecting-IP': visitor };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (authorized) headers.Authorization = 'Bearer ' + ownerToken;
  return runtime.dispatchFetch(base + route, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}
const notesFrom = async (...args) => (await (await request(...args)).json()).notes;

test('public Notes stays closed when either moderation or rate-limit credentials are missing', async () => {
  const noDatabaseAccess = { prepare: () => assert.fail('Should not read or write the database') };
  const common = { SITE_ORIGIN: origin, DB: noDatabaseAccess };
  for (const secrets of [{OWNER_TOKEN: ownerToken}, {RATE_KEY: ownerToken}]) {
    for (const method of ['GET', 'POST']) {
      const response = await worker.fetch(new Request(base + '/notes', {method, headers:{Origin:origin}}), {...common, ...secrets});
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), {error:'unavailable'});
    }
  }
});

test('anonymous submissions are private until approved; a retry does not duplicate the note', async () => {
  const runtime = await open();
  try {
    const payload = note('你好。\nHello!');
    assert.equal((await request(runtime, '/notes', { method: 'POST', body: payload })).status, 201);
    assert.equal((await request(runtime, '/notes', { method: 'POST', body: payload })).status, 200);
    assert.deepEqual(await notesFrom(runtime, '/notes', { visitor: '192.0.2.2' }), []);
    assert.equal((await request(runtime, '/review')).status, 401);
    const [pending, ...others] = await notesFrom(runtime, '/review?state=pending', { authorized: true });
    assert.equal(others.length, 0);
    assert.equal(pending.message, payload.message);
    assert.equal((await request(runtime, '/review', { method: 'PATCH', body: { id: pending.id, action: 'publish' } })).status, 401);
    assert.equal((await request(runtime, '/review', { method: 'PATCH', authorized: true, body: { id: pending.id, action: 'publish' } })).status, 200);
    const [shared] = await notesFrom(runtime, '/notes', { visitor: '192.0.2.2' });
    assert.deepEqual(shared, pending);
    assert.deepEqual(Object.keys(shared).sort(), ['createdAt', 'id', 'message', 'nickname']);
    assert.equal((await request(runtime, '/review', { method: 'PATCH', authorized: true, body: { id: pending.id, action: 'hide' } })).status, 200);
    assert.deepEqual(await notesFrom(runtime, '/notes'), []);
    assert.equal((await notesFrom(runtime, '/review?state=hidden', { authorized: true })).length, 1);
  } finally { await runtime.dispose(); }
});

test('validates origin, required text, byte limits and configured CORS', async () => {
  const runtime = await open();
  try {
    assert.equal((await request(runtime, '/notes', { method: 'POST', source: 'https://unrelated.example', body: note() })).status, 403);
    const cors = await request(runtime, '/review', { method: 'OPTIONS' });
    assert.equal(cors.status, 204);
    assert.equal(cors.headers.get('access-control-allow-origin'), origin);
    assert.match(cors.headers.get('access-control-allow-methods'), /PATCH/);
    for (const invalid of [note(' '), note('a'.repeat(601)), note('x', { website: 'spam' }), note('x', { submission: '' })]) {
      assert.equal((await request(runtime, '/notes', { method: 'POST', body: invalid })).status, 400);
    }
    assert.equal((await request(runtime, '/notes', { method: 'POST', body: note('a'.repeat(4200)) })).status, 413);
    assert.equal((await request(runtime, '/notes', { method: 'POST', body: note('留下几句话。', { nickname: '' }) })).status, 201);
    assert.equal((await request(runtime, '/notes?before=-1')).status, 400);
    const [pending] = await notesFrom(runtime, '/review', { authorized: true });
    assert.equal(pending.nickname, '');
  } finally { await runtime.dispose(); }
});

test('only the owner can reply to a selected note; publishing, editing and hiding preserve the pair', async () => {
  const runtime = await open();
  try {
    const post = body => request(runtime, '/notes', { method: 'POST', body });
    await post(note('First visit', { nickname: 'Guest A' }));
    await post(note('What a lovely atlas!', { nickname: 'Guest B' }));
    const pending = await notesFrom(runtime, '/review?state=pending', { authorized: true });
    const selected = pending.find(item => item.nickname === 'Guest B');
    const patch = (body, authorized = true) => request(runtime, '/review', { method: 'PATCH', body, authorized });
    const reply = { id: selected.id, action: 'reply', state: 'pending', message: '谢谢你！\r\nThanks for reading.' };
    assert.equal((await patch(reply, false)).status, 401);
    assert.equal((await patch({ ...reply, message: '  ' })).status, 400);
    assert.equal((await patch({ ...reply, message: '好'.repeat(601) })).status, 400);
    assert.equal((await patch({ ...reply, state: 'public' })).status, 409);
    assert.deepEqual(await notesFrom(runtime, '/notes'), []);
    assert.equal((await patch(reply)).status, 200);
    const [published, ...others] = await notesFrom(runtime, '/notes');
    assert.equal(others.length, 0);
    assert.equal(published.id, selected.id);
    assert.equal(published.reply.message, '谢谢你！\nThanks for reading.');
    assert(Number.isSafeInteger(published.reply.createdAt));
    assert.deepEqual(Object.keys(published.reply).sort(), ['createdAt', 'message']);
    const [stillPending] = await notesFrom(runtime, '/review?state=pending', { authorized: true });
    assert.equal(stillPending.nickname, 'Guest A');
    assert(!stillPending.reply);
    assert.equal((await patch({ ...reply, state: 'public', message: 'Edited response.' })).status, 200);
    const [edited] = await notesFrom(runtime, '/notes');
    assert.equal(edited.reply.message, 'Edited response.');
    assert.equal((await patch({ id: selected.id, action: 'hide' })).status, 200);
    assert.equal((await patch({ ...reply, state: 'public' })).status, 409);
    assert.deepEqual(await notesFrom(runtime, '/notes'), []);
    const [hidden] = await notesFrom(runtime, '/review?state=hidden', { authorized: true });
    assert.equal(hidden.reply.message, 'Edited response.');
    assert.equal((await patch({ id: selected.id, action: 'publish' })).status, 200);
    assert.deepEqual(await notesFrom(runtime, '/notes'), [edited]);
  } finally { await runtime.dispose(); }
});

test('limits a burst of submissions atomically and does not store a raw address', async () => {
  const runtime = await open();
  try {
    const results = await Promise.all(Array.from({ length: 5 }, () => request(runtime, '/notes', { method: 'POST', body: note() })));
    assert.deepEqual(results.map(result => result.status).sort(), [201, 201, 201, 429, 429]);
    assert.equal((await request(runtime, '/notes', { method: 'POST', body: note(), visitor: '192.0.2.40' })).status, 201);
    const database = await runtime.getD1Database('DB');
    const { results: rows } = await database.prepare('SELECT rate_key FROM notes').all();
    assert.equal(rows.length, 4);
    assert(rows.every(row => /^[a-f0-9]{64}$/.test(row.rate_key)));
  } finally { await runtime.dispose(); }
});

test('public notes paginate by cursor and skip hidden entries', async () => {
  const runtime = await open();
  try {
    const database = await runtime.getD1Database('DB');
    const insert = database.prepare('INSERT INTO notes (submission, nickname, message, created_at, state) VALUES (?, ?, ?, ?, ?)');
    await database.batch(Array.from({ length: 15 }, (_, i) => insert.bind(randomUUID(), 'Guest', 'Note ' + i, 1000 + i, i === 9 ? 'hidden' : 'public')));
    const first = await (await request(runtime, '/notes')).json();
    assert.equal(first.notes.length, 12);
    const second = await (await request(runtime, '/notes?before=' + first.before)).json();
    assert.equal(second.notes.length, 2);
    assert.equal(second.before, null);
    const messages = [...first.notes, ...second.notes].map(entry => entry.message);
    assert.equal(new Set(messages).size, 14);
    assert(!messages.includes('Note 9'));
  } finally { await runtime.dispose(); }
});

test('a stored note and owner reply survive a worker restart', async () => {
  const location = await mkdtemp(path.join(tmpdir(), 'jiake-guestbook-test-'));
  let runtime = await open(location);
  try {
    assert.equal((await request(runtime, '/notes', { method: 'POST', body: note('Persisted across restart') })).status, 201);
    const [noteToAnswer] = await notesFrom(runtime, '/review', { authorized: true });
    const result = await request(runtime, '/review', {
      method: 'PATCH', authorized: true,
      body: { id: noteToAnswer.id, action: 'reply', state: 'pending', message: 'Saved from the owner’s inbox.' }
    });
    assert.equal(result.status, 200);
    await runtime.dispose();
    runtime = await open(location);
    const [published] = await notesFrom(runtime, '/notes');
    assert.equal(published.message, 'Persisted across restart');
    assert.equal(published.reply.message, 'Saved from the owner’s inbox.');
  } finally {
    await runtime.dispose();
    await rm(location, { recursive: true, force: true });
  }
});

test('public interface covers all four languages', () => {
  assert.deepEqual(Object.keys(copy), ['en', 'zh', 'fr', 'es']);
  for (const lang of Object.keys(copy)) {
    assert.deepEqual(Object.keys(copy[lang]).sort(), Object.keys(copy.en).sort());
    assert(Object.values(copy[lang]).every(text => text.trim()));
  }
});
