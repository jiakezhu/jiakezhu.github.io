// Copy the homepage's nav rules in cascade order, without loading its page CSS.
function* rules(css) {
  let start = 0, depth = 0, open = 0;
  for (const token of css.matchAll(/\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|[{};]/g)) {
    const [value] = token;
    if (value === '{') {
      if (depth++ === 0) open = token.index;
    } else if (value === '}' && --depth === 0) {
      yield [css.slice(start, open).replace(/\/\*[\s\S]*?\*\//g, '').trim(), css.slice(open + 1, token.index)];
      start = token.index + 1;
    } else if (value === ';' && depth === 0) start = token.index + 1;
  }
}

function selectors(value) {
  const result = [];
  let start = 0, nested = 0;
  for (let i = 0; i < value.length; i++) {
    if ('(['.includes(value[i])) nested++;
    if (')]'.includes(value[i])) nested--;
    if (value[i] === ',' && !nested) { result.push(value.slice(start, i).trim()); start = i + 1; }
  }
  return result.concat(value.slice(start).trim());
}

const navSelector = /(^|[\s>+~])nav(?![\w-])|#nav(?:-links|-menu)?(?![\w-])|\.(?:nav-(?:brand(?:-dot)?|logo|center|link|tools|menu-button)|lang-(?:switcher|btn|flag)|theme-toggle|music-[\w-]+|il)(?![\w-])/;
const scope = selector => {
  const [, element, pseudo = ''] = selector.match(/^(.*?)(::[\w-]+)?$/);
  return 'body.site-subpage :is(' + element + '):where(#nav,#nav *)' + pseudo;
};

function extract(css) {
  const output = [];
  for (const [selector, body] of rules(css)) {
    if (/^@(media|supports)\b/.test(selector)) {
      const inside = extract(body);
      if (inside) output.push(selector + ' {\n' + inside + '\n}');
    } else if (selector === '@keyframes menuIn' || (selector === '@font-face' && /font-family:\s*'(?:Nunito|Jiake Rounded Home)'/.test(body))) {
      output.push(selector + ' {' + body + '}');
    } else if (/^:root(?:\[data-theme="light"\])?$/.test(selector) && /--bg:/.test(body)) {
      output.push(selector + ' #nav {' + body + '}');
    } else if (selector === 'body.portfolio-page' && /--sans:.*Jiake Rounded Home/.test(body)) {
      output.push('#nav {' + body + '}');
    } else if (!selector.startsWith('@')) {
      const matched = selectors(selector).filter(s => navSelector.test(s)).map(scope);
      if (matched.length) output.push(matched.join(',\n') + ' {' + body + '}');
    }
  }
  return output.join('\n');
}

export function buildNavCss(home, bundle) {
  const inline = [...home.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(match => extract(match[1]));
  return [
    '/* Generated from the homepage by scripts/build-site-nav.mjs. */',
    '#nav { font:400 16px/1.7 var(--sans); color:var(--text); -webkit-font-smoothing:antialiased; }',
    '#nav,#nav *,#nav *::before,#nav *::after { box-sizing:border-box; margin:0; padding:0; }',
    ...inline,
    extract(bundle),
    'body.gb-visitor #nav { position:sticky; }',
    'body.gb-visitor .gb-skip { z-index:550; }',
    'body.story-world-page #nav { z-index:40; }',
    'body.story-world-page.world-terminal-open #nav { opacity:0; visibility:hidden; pointer-events:none; }',
    '@media(prefers-reduced-motion:reduce) { #nav,#nav * { transition:none; animation:none; } }',
    ''
  ].filter((line, index, all) => line || index === all.length - 1).join('\n');
}
