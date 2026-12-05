import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = read('../index.html');
const experience = home.slice(home.indexOf('<!-- EXPERIENCE -->'), home.indexOf('<!-- PROJECTS -->'));

function role(id) {
  const match = experience.match(new RegExp(`<(article|section)[^>]*data-role-id="${id}"[^>]*>[\\s\\S]*?<\\/\\1>`));
  assert(match, `Missing LinkedIn role: ${id}`);
  return match[0];
}

test('the current Tencent role is separate from the finished rotation, in one Shenzhen company entry', () => {
  const group = experience.match(/<article[^>]+id="experience-tencent"[\s\S]+?<\/article>/)[0];
  assert.match(group,/深圳/);
  assert.equal((group.match(/tencent-logo-box/g)||[]).length,1);
  assert.match(role('tencent-kam'),/大客户经理 · 传媒与 AI 解决方案/);
  assert.match(role('tencent-kam'),/datetime="2026-10"[\s\S]*?至今/);
  assert.match(role('tencent-trainee'),/datetime="2026-06"[\s\S]*?datetime="2026-10"/);
  assert.doesNotMatch(role('tencent-trainee'),/至今|>Present</);
  assert.match(role('tencent-trainee'),/40\+ 家客户[\s\S]*?1,200 万元以上[\s\S]*?重点跟进 1 家/);
  assert.match(home,/data-tone="cloud"[^>]*>[\s\S]*?腾讯云大客户经理/);
});

test('all eight roles use LinkedIn dates with localised places, including the remote TikTok team', () => {
  const dates = {
    'tencent-kam':['2026-10'], 'tencent-trainee':['2026-06','2026-10'],
    'seed-ai':['2025-05','2025-08'], 'tiktok-live':['2025-05','2025-08'],
    alliance:['2024-09','2025-03'], 'mu-group':['2024-05','2024-08'],
    'mingle-advisors':['2023-11','2024-04'], yiguoyimin:['2022-04','2022-05'],
  };
  assert.deepEqual([...experience.matchAll(/data-role-id="([^"]+)"/g)].map(x=>x[1]),Object.keys(dates));
  for(const [id,expected] of Object.entries(dates)){
    const markup=role(id);
    assert.deepEqual([...markup.matchAll(/datetime="([^"]+)"/g)].map(x=>x[1]),expected);
    for(const lang of ['en','fr','es','zh']) assert(markup.includes(`data-lang="${lang}"`));
  }
  assert.match(role('seed-ai'),/成都/);
  assert.match(role('tiktok-live'),/圣何塞团队 · 远程/);
  assert.match(role('tiktok-live'),/21 个重点岗位/);
  assert.match(role('yiguoyimin'),/上海 · 远程/);
});

test('original employer marks and existing recommendation letters remain available', () => {
  const logo=readFileSync(new URL('../images/yiguoyimin-education.jpg',import.meta.url));
  assert.equal(logo[0],0xff);
  assert.equal(logo[1],0xd8);
  assert.match(role('yiguoyimin'),/images\/yiguoyimin-education\.jpg/);
  assert.match(role('tiktok-live'),/aria-label="TikTok"/);
  assert.match(role('seed-ai'),/modal-bytedance-rec/);
  assert.match(role('alliance'),/modal-alliance-rec/);
  assert.match(home,/'Mingle Advisors': 'Mingle Advisors（梦路咨询）'/);
});
