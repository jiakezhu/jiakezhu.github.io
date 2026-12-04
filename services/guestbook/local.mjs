import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { Miniflare } from 'miniflare';

export async function localGuestbook({ origin, ownerToken, rateKey = randomBytes(32).toString('hex'), persist = false }) {
  const runtime = new Miniflare({
    modules: true,
    scriptPath: fileURLToPath(new URL('./worker.js', import.meta.url)),
    compatibilityDate: '2026-05-01',
    d1Databases: { DB: 'jiake-guestbook-local' },
    d1Persist: persist,
    bindings: { SITE_ORIGIN: origin, OWNER_TOKEN: ownerToken, RATE_KEY: rateKey },
    host: '127.0.0.1',
    port: 0
  });
  try {
    const database = await runtime.getD1Database('DB');
    const sql = await readFile(new URL('migrations/0001_notes.sql', import.meta.url), 'utf8');
    await database.batch(sql.split(';').map(statement => statement.trim()).filter(Boolean).map(statement => database.prepare(statement)));
    return runtime;
  } catch (error) {
    await runtime.dispose();
    throw error;
  }
}
