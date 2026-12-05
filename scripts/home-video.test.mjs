import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/life-video.css', import.meta.url), 'utf8');

test('the Chinese work timeline uses the confirmed name for Mingle Advisors', () => {
  assert.match(html, /'Mingle Advisors': 'Mingle Advisors（梦路咨询）'/);
});

test('the Paris poster, play symbol, and full text share one correctly labelled video link', () => {
  const anchor = html.match(/<a id="paris-video"[\s\S]+?<\/a>/)?.[0];
  assert(anchor);
  assert.match(anchor, /href="https:\/\/youtu.be\/aAvQUV6Mw7E\?/);
  assert.match(anchor, /aria-labelledby="paris-video-title paris-video-watch"/);
  assert.match(anchor, /life-video-media[\s\S]+?life-video-play[\s\S]+?life-video-copy[\s\S]+?life-video-desc/);
  assert.match(css, /life-video-play\s*\{\s*position:absolute; left:50%; top:50%/);
  assert.match(css, /life-video-copy\s*\{\s*display:grid/);
  assert.doesNotMatch(css, /-webkit-line-clamp|display:none/);
});
