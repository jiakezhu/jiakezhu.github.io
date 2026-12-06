import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const read = relative => fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
const nav = page => page.match(/<nav id="nav"[\s\S]*?<\/nav>/)[0];
const locales = header => [...header.matchAll(/data-code="([a-z]+)"/g)].map(match => match[1]);

test('Story and Notes use the same ordered navigation as the homepage', () => {
  execFileSync(process.execPath, [fileURLToPath(new URL('./build-site-nav.mjs', import.meta.url)), '--check']);
  const home = nav(read('../index.html'));
  for (const section of ['story', 'guestbook']) {
    const html = read('../' + section + '/index.html');
    const header = nav(html);
    assert.deepEqual(locales(header), locales(home));
    const labels = value => [...value.matchAll(/<span class="il[^"]*">([^<]+)<\/span>/g)].map(match => match[1]);
    assert.deepEqual(labels(header), labels(home));
    assert.match(header, /href="\.\.\/index\.html#experience"/);
    assert.ok(header.includes('href="../' + section + '/index.html" data-language-link aria-current="page"'));
    assert.match(html, /assets\/site-nav\.css\?v=\d+/);
    assert.match(html, /assets\/subpage-nav\.js\?v=\d+/);
    assert.match(html, /assets\/navigation\.js\?v=\d+/);
    assert.match(html, /assets\/music\.js\?v=\d+" data-audio-src="\.\.\/assets\/audio\/sunflower\.mp3" data-manual-start/);
    assert.doesNotMatch(html, /assets\/home\.css|onclick="setLang/);
  }
});

test('subpage navigation does not override the homepage and keeps the Notes gate', () => {
  assert.doesNotMatch(read('../assets/home.css'), /\/\* site-nav\.css \*\//);
  assert.doesNotMatch(read('../index.html'), /assets\/(site-nav\.css|subpage-nav\.js)/);
  assert.match(nav(read('../story/index.html')), /data-guestbook-gated hidden/);
  assert.match(read('../assets/story-world.js'), /navNotes\.hidden=!notesEnabled/);
  assert.match(read('../assets/site-nav.css'), /\.world-terminal-open #nav \{ opacity:0; visibility:hidden/);
});
