import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const portfolio = home.slice(home.indexOf('<!-- PROJECTS -->'), home.indexOf('<!-- HONORS -->'));

test('the homepage keeps the original three products up front and pairs the teaching projects', () => {
  const groups = [...portfolio.matchAll(/data-project-group="([^"]+)"|data-project="([^"]+)"/g)].map(x => x[1] || x[2]);
  assert.deepEqual(groups, [
    'products', 'sales-buddy', 'lingovibe', 'jiake-orbit',
    'teaching', 'language-house', 'lessonfold'
  ]);
  assert.doesNotMatch(portfolio, /feishu-kb-rag|english-tutor-lesson-prep|student-budget-travel|Agents &amp; <em>Automations/);
  assert.doesNotMatch(home, /intro-fragment--(?:feishu|travel) /);
  assert.match(portfolio, /href="https:\/\/github\.com\/jiakezhu\?tab=repositories"/);
});

test('both teaching cards point to public write-ups, not private repositories or a gated demo', () => {
  for (const [id, note] of [['language-house','language-house-preparation'], ['lessonfold','lessonfold-workflow']]) {
    const card = portfolio.match(new RegExp(`<div id="project-${id}"[\\s\\S]*?\\n      </div>`))[0];
    const target = `journal/posts/${note}/index.html`;
    assert.match(card, new RegExp(`href="${target.replace('.', '\\.')}"`));
    assert.doesNotMatch(card, /github\.com|chatgpt\.site/);
    assert.match(readFileSync(new URL(`../${target}`, import.meta.url), 'utf8'), /<article/);
    assert.match(readFileSync(new URL(`../images/projects/${id}.svg`, import.meta.url), 'utf8'), /^<svg/);
    assert.match(card, new RegExp(`class="proj-visual cover-${id} cover-teaching"`));
    for (const lang of ['en','zh','fr','es']) assert.match(card, new RegExp(`data-lang="${lang}"`));
  }
  assert.match(portfolio, /data-project="sales-buddy"[\s\S]*?href="https:\/\/jiakezhu\.github\.io\/ai-sales-copilot\/"/);
});
