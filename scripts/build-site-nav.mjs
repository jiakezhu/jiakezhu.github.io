import fs from 'node:fs';
import { buildNavCss } from './site-nav-css.mjs';

const root = new URL('../', import.meta.url);
const home = fs.readFileSync(new URL('index.html', root), 'utf8');
const source = home.match(/<nav id="nav">[\s\S]*?<\/nav>/)?.[0];
if (!source) throw new Error('Homepage navigation markup not found.');

const locales = { en: 'English', zh: '简体中文', fr: 'Français', es: 'Español' };
const start = '<!-- SITE_NAV_START -->';
const end = '<!-- SITE_NAV_END -->';
const check = process.argv.includes('--check');
const stylesheet = new URL('assets/site-nav.css', root);
const bundle = fs.readFileSync(new URL('assets/home.css', root), 'utf8');
const css = buildNavCss(home, bundle);
if (!fs.existsSync(stylesheet) || fs.readFileSync(stylesheet, 'utf8') !== css) {
  if (check) {
    console.error('Subpage navigation CSS is out of sync. Run: node scripts/build-site-nav.mjs');
    process.exitCode = 1;
  } else fs.writeFileSync(stylesheet, css);
}
for (const section of ['story', 'guestbook']) {
  const page = new URL(section + '/index.html', root);
  let markup = source
    .replace('<nav id="nav">', '<nav id="nav"' +
      (section === 'story' ? ' class="story-nav"' : '') + ' aria-label="Main navigation / 主导航">')
    .replace(/<a href="([^"]+)"([^>]*)>/g, (link, href, attributes) => {
      if (/^(?:[a-z]+:|\/)/i.test(href)) return link;
      const current = href === section + '/index.html';
      const target = href.startsWith('#') ? '../index.html' + href : '../' + href;
      if (current) {
        attributes = attributes.replace(' data-guestbook-gated hidden', '')
          .replace('class="nav-link', 'class="nav-link active');
      }
      return '<a href="' + target + '" data-language-link' +
        (current ? ' aria-current="page"' : '') + attributes + '>';
    })
    .replace(/data-code="([a-z]+)" onclick="[^"]+"/g, (_match, code) =>
      'type="button" data-code="' + code + '" data-' +
      (section === 'story' ? 'language' : 'note-lang') + '="' + code +
      '" aria-pressed="' + (code === 'en') + '" aria-label="' + locales[code] + '"')
    .replace(/ data-guestbook-link/g, '');
  markup = start + '\n' + markup + '\n' + end;
  const html = fs.readFileSync(page, 'utf8');
  const startAt = html.indexOf(start);
  const endAt = html.indexOf(end);
  if (startAt < 0 || endAt < startAt) throw new Error('Missing navigation markers: ' + page.pathname);
  const next = html.slice(0, startAt) + markup + html.slice(endAt + end.length);
  if (html === next) continue;
  if (check) {
    console.error(section + ' navigation is out of sync. Run: node scripts/build-site-nav.mjs');
    process.exitCode = 1;
  } else {
    fs.writeFileSync(page, next);
  }
}
