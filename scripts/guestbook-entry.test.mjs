import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');

test('guestbook entries resolve to an actual page when the homepage opens as a file', () => {
  const home = read('../index.html');
  const entries = [...home.matchAll(/<a href="(guestbook\/[^"]*)"[^>]*data-guestbook-link>/g)];
  assert.equal(entries.length, 2);
  assert.match(home, /class="nav-brand"[\s\S]*?data-guestbook-link/);
  assert.match(home, /class="guestbook-invite"[\s\S]*?data-guestbook-link/);
  assert.doesNotMatch(home, /class="hero-guestbook-link"/);
  for (const [, href] of entries) assert.match(read('../' + href), /id="gb-title"/);
  const path = home.match(/const guestbookPath = ([^;]+);/)[1];
  assert.equal(runInNewContext(path, { location: { protocol: 'file:' } }), 'guestbook/index.html');
  assert.equal(runInNewContext(path, { location: { protocol: 'https:' } }), 'guestbook/');
});

test('the standalone guestbook gives a localized preview notice instead of a disabled form', () => {
  const page = read('../guestbook/index.html');
  const script = page.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const lang of ['en', 'zh', 'fr', 'es', 'invalid']) {
    const nodes = new Map();
    const querySelector = selector => {
      if (!nodes.has(selector)) nodes.set(selector, {});
      return nodes.get(selector);
    };
    const document = { documentElement: {}, querySelector };
    runInNewContext(script, { document, location: { protocol: 'file:', search: '?lang=' + lang }, URLSearchParams });
    const active = lang === 'invalid' ? 'en' : lang;
    assert.equal(document.documentElement.lang, active);
    assert.equal(querySelector('.gb-home').href, '../index.html?lang=' + active + '#hero');
    assert.equal(querySelector('.gb-layout').hidden, true);
    assert.match(querySelector('.gb-lead').textContent, active === 'zh' ? /本地文件/ : /local/);
  }
});
