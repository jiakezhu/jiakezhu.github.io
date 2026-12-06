import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = relative => readFileSync(new URL(relative, import.meta.url), 'utf8');

test('guestbook entries resolve to an actual page when the homepage opens as a file', () => {
  const home = read('../index.html');
  const entries = [...home.matchAll(/<a href="(guestbook\/[^"]*)"[^>]*data-guestbook-link>/g)];
  assert.equal(entries.length, 3);
  const brand = home.match(/<div class="nav-brand">[\s\S]*?<\/div>/)[0];
  const nav = home.match(/<div class="nav-center" id="nav-links">[\s\S]*?<\/div>/)[0];
  assert.doesNotMatch(brand, /data-guestbook-link/);
  assert.match(nav, /class="nav-link nav-note-link" data-guestbook-link/);
  assert.match(home, /class="guestbook-invite"[\s\S]*?data-guestbook-link/);
  assert.match(home, /id="spider-post"[^>]*hidden[\s\S]*?class="spider-post-go"[^>]*data-guestbook-link/);
  assert.doesNotMatch(home, /class="hero-guestbook-link"/);
  for (const [, href] of entries) assert.match(read('../' + href), /id="gb-title"/);
  const path = home.match(/const guestbookPath = ([^;]+);/)[1];
  assert.equal(runInNewContext(path, { location: { protocol: 'file:' } }), 'guestbook/index.html');
  assert.equal(runInNewContext(path, { location: { protocol: 'https:' } }), 'guestbook/');
});

test('the web-slinger pushes in a temporary, non-modal invitation without a floating launcher', () => {
  const home = read('../index.html');
  assert.doesNotMatch(home, /spider-post-toggle|spider-post-hint/);
  assert.match(home, /class="spider-post-sender"[^\n]*蜘蛛侠/);
  const post = read('../assets/spider-post.js');
  assert.match(post, /window\.VerseFigure/);
  assert.match(post, /setTimeout\(dismiss, remaining\)/);
  assert.doesNotMatch(post, /localStorage|sessionStorage|scrollY/);
  assert.match(post, /event\.key === 'Escape'/);
  assert.doesNotMatch(post, /showModal|\.fetch\(|sendBeacon/);
  const styling = read('../assets/spider-post.css');
  assert.match(styling, /@keyframes post-push[^\n]*translate:calc\(100% \+ 44px\)/);
  assert.match(styling, /@keyframes post-retract/);
  assert.match(read('../guestbook/index.html'), /data-spider-avatar="thread"/);
  assert.match(read('../assets/guestbook-copy.js'), /想说什么都行/);
});

test('the invitation waits for foreground reading time and a break in scrolling', () => {
  const code = read('../assets/spider-post.js');
  const timers = new Map(), handlers = {};
  let time = 0, serial = 0;
  const post = { hidden: true, contains: () => false, querySelector: () => ({ addEventListener() {} }), addEventListener() {} };
  const on = (event, handler) => { handlers[event] = handler; };
  const document = { hidden: false, querySelectorAll: () => [], querySelector: () => null, getElementById: () => post, addEventListener: on };
  runInNewContext(code, {
    document, addEventListener: on, matchMedia: () => ({ matches: true }), performance: { now: () => time },
    setTimeout: (fn, ms) => { const id = ++serial; timers.set(id, { at: time + ms, fn }); return id; },
    clearTimeout: id => timers.delete(id)
  });
  const advance = target => {
    for (;;) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > target) break;
      timers.delete(next[0]); time = next[1].at; next[1].fn();
    }
    time = target;
  };
  advance(9000);
  assert.equal(post.hidden, true);
  document.hidden = true; handlers.visibilitychange();
  advance(39000);
  assert.equal(post.hidden, true);
  document.hidden = false; handlers.visibilitychange();
  advance(47700); handlers.scroll();
  advance(48000);
  assert.equal(post.hidden, true, 'wait for the visitor to finish scrolling');
  advance(49200);
  assert.equal(post.hidden, false);
  advance(57200);
  assert.equal(post.hidden, true, 'withdraw after eight seconds');
  advance(80000); handlers.scroll();
  assert.equal(post.hidden, true, 'do not interrupt with a second invitation');
});

test('the production site hides Notes unless its service is configured', async () => {
  const home = read('../index.html');
  const starter = read('../assets/home-startup.js');
  assert.equal((home.match(/data-guestbook-gated hidden/g) || []).length, 2);
  const cases = [
    { href: 'https://jiakezhu.github.io/', api: null, visible: false, fetches: 1 },
    { href: 'https://jiakezhu.github.io/', api: 'http://example.org/', visible: false, fetches: 1 },
    { href: 'https://jiakezhu.github.io/', api: 'https://example.org/#bad', visible: false, fetches: 1 },
    { href: 'https://jiakezhu.github.io/', api: 'https://example.org/notes-worker/', visible: true, fetches: 1 },
    { href: 'http://127.0.0.1:52436/', visible: true, fetches: 0 },
    { href: 'file:///tmp/index.html', visible: true, fetches: 0 }
  ];
  for (const { href, api, visible, fetches } of cases) {
    const entries = [{ hidden: true }, { hidden: true }], scripts = [];
    let requests = 0;
    const document = {
      currentScript: { src: new URL('assets/home-startup.js', href).href },
      querySelectorAll: () => entries, getElementById: () => null,
      createElement: () => ({}),
      head: { append: node => { scripts.push(node.src); node.onload(); } }
    };
    runInNewContext(starter, {
      URL, location: new URL(href), window: {}, document, console,
      fetch: async url => {
        requests++;
        assert(url.href.endsWith('/assets/guestbook-service.json'));
        return { ok: true, json: async () => ({ api }) };
      }
    });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(requests, fetches, href);
    assert(entries.every(entry => entry.hidden === !visible), href);
    assert.equal(scripts.some(src => src.includes('/spider-post.js?')), visible, href);
  }
});

test('the local site preview serves the Story models, textures, and decoder types', () => {
  const preview = read('../services/guestbook/preview.mjs');
  for (const [extension,type] of [['gltf','model/gltf+json'],['ktx2','image/ktx2'],['wasm','application/wasm']]) {
    assert(preview.includes(`'.${extension}': '${type}'`), extension);
  }
});

test('the Story green sign and its accessible control share one gated Notes link', () => {
  const story = read('../story/index.html');
  assert.match(story, /<button type="button" data-world-notes hidden>/);
  const world = read('../assets/story-world.js');
  assert.match(world, /get\('lang'\)|url\.searchParams\.set\('lang',root\.lang\)/);
  assert.match(world, /serviceUrl\(\)\)\.then\(service=>[\s\S]*?notesEnabled=Boolean\(service\)/);
  assert.match(world, /onPick:id=>id==='notes'\?openNotes\(\):showSection\(id\)/);
  assert.match(world, /notesButton\?\.addEventListener\('click',openNotes\)/);
  const open = world.match(/function openNotes\(\)\{[\s\S]*?\n\}/)[0];
  for (const enabled of [false, true]) {
    let address;
    runInNewContext(open+'\nopenNotes();', {
      URL, notesEnabled: enabled, root: {lang:'zh'}, sound: null,
      location: {href:'https://jiakezhu.github.io/story/?lang=zh', assign: url => { address = url.href; }}
    });
    assert.equal(address, enabled ? 'https://jiakezhu.github.io/guestbook/?lang=zh' : undefined);
  }
  const scene = read('../assets/story-world-scene.js');
  assert.match(scene, /const greenBoard=objects\.greenSignSquare/);
  assert.match(scene, /notesFace\.userData\.section='notes'/);
  assert.match(scene, /if\(enabled\)greenBoard\.add\(notesFace\);else notesFace\?\.removeFromParent\(\)/);
});

test('the notice and guestbook stay focused on a single SMS conversation', () => {
  const home = read('../index.html');
  const guestbook = read('../guestbook/index.html');
  assert.match(home, /class="spider-post-go"[^\n]*data-guestbook-link/);
  assert.match(home, /data-spider-avatar="toast"/);
  assert.match(guestbook, /class="sms-thread"/);
  assert.doesNotMatch(guestbook, /class="sms-system"|class="sms-island"|class="gb-postcard"|小屋邮局/);
  assert.match(read('../assets/spider-post.css'), /\.spider-post-panel\{[^\n]*background:var\(--card\)/);
  assert.match(read('../assets/guestbook.css'), /\.gb-visitor \.gb-stage\{[^\n]*grid-template-columns:minmax\(0,1fr\)/);
  assert.doesNotMatch(read('../assets/guestbook.css'), /postcard-after-hours\.webp/);
});

test('the SMS view puts the composer under the real public thread in every language', async () => {
  const page = read('../guestbook/index.html');
  assert.doesNotMatch(page, /gb-postmark|gb-dot|gb-mark|gb-review-token/);
  for (const id of ['gb-thread','gb-write-form','gb-fields','gb-nickname','gb-message','gb-policy','gb-entries','gb-more','gb-receipts']) {
    assert(page.includes(`id="${id}"`));
  }
  assert.match(page, /class="sms-thread"[\s\S]*id="gb-entries"[\s\S]*id="gb-write-form"/);
  assert.match(page, /id="gb-fields" disabled/);
  const { copy } = await import('../assets/guestbook-copy.js');
  const keys = [...page.matchAll(/data-(?:copy|label|placeholder)="([^"]+)"/g)].map(match=>match[1]);
  for (const lang of ['en','zh','fr','es']) {
    for (const key of keys) assert(copy[lang][key], `Missing ${lang} copy for ${key}`);
  }
  const visitor = read('../assets/guestbook.js');
  assert.match(visitor, /requestNotes\(base, 'notes', \{ method: 'POST'/);
  assert.match(visitor, /confirmation\.status !== 'received'[\s\S]*received\.push/);
  assert.match(read('../assets/guestbook-shared.js'), /bubble\.textContent = message/);
});

test('the owner reply composer quotes and sends only the selected, authenticated note', () => {
  const admin = read('../guestbook/manage/index.html');
  assert.match(admin, /name="robots" content="noindex, nofollow"/);
  assert.match(admin, /id="gb-review-panel" hidden/);
  assert.match(admin, /id="gb-reply-form" hidden/);
  assert.match(admin, /id="gb-reply-original"/);
  const review = read('../assets/guestbook-review.js');
  assert.match(review, /selected = \{ note, state: state\.value \}/);
  assert.match(review, /#gb-reply-original/);
  assert.match(review, /const \{ note: \{ id \}, state: targetState \} = selected/);
  assert.match(review, /method: 'PATCH', token, body: \{ id, state: targetState, action: 'reply', message \}/);
  assert.doesNotMatch(review, /localStorage|sessionStorage/);
});

test('the owner entry and the signing choices are visible without the old plus button', async () => {
  const page = read('../guestbook/index.html');
  const visitor = read('../assets/guestbook.js');
  assert.match(page, /<a class="sms-owner-link" href="\.\/manage\/">[\s\S]*?data-copy="ownerInbox"/);
  assert.match(page, /name="signature" value="anonymous" checked/);
  assert.match(page, /name="signature" value="named"/);
  assert.doesNotMatch(page, /gb-nickname-toggle/);
  assert.match(visitor, /const nickname = signed \? nicknameInput\.value\.trim\(\) : '';/);
  assert.match(visitor, /status = nickname \? 'signatureTooLong' : 'signatureRequired'/);
  assert.match(visitor, /received\.push\(\{ nickname, message, createdAt:/);
  const { copy } = await import('../assets/guestbook-copy.js');
  for (const words of Object.values(copy)) {
    for (const key of ['signatureRequired','signatureTooLong']) assert(words[key], 'Missing copy for ' + key);
  }
});

test('the owner inbox tells the owner how to retrieve the key without shortening it', () => {
  const admin = read('../guestbook/manage/index.html');
  assert.match(admin, /id="gb-review-token" required minlength="32" maxlength="128"/);
  assert.match(admin, /id="gb-owner-help"[\s\S]*?Jiake Notes Owner Key/);
  assert.match(read('../assets/guestbook-review.js'), /if \(error\.message === 'unauthorized'\)[\s\S]*?\$\('#gb-owner-help'\)\.open = true/);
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
    assert.equal(querySelector('#nav .nav-logo').href, '../index.html?lang=' + active + '#hero');
    assert.equal(querySelector('.gb-layout').hidden, true);
    assert.match(querySelector('.gb-lead').textContent, active === 'zh' ? /本地文件/ : /local/);
  }
});
