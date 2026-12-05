import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const home = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const portfolio = home.slice(home.indexOf('<!-- PROJECTS -->'), home.indexOf('<!-- HONORS -->'));

test('six complete projects are organized into three navigable pairs', () => {
  const groups = [...portfolio.matchAll(/data-project-group="([^"]+)"|data-project="([^"]+)"/g)].map(x => x[1] || x[2]);
  assert.deepEqual(groups, [
    'business', 'sales-buddy', 'media-outpost',
    'teaching', 'language-house', 'lessonfold',
    'apps', 'lingovibe', 'jiake-orbit'
  ]);
  assert.doesNotMatch(portfolio, /feishu-kb-rag|english-tutor-lesson-prep|student-budget-travel|Agents &amp; <em>Automations/);
  assert.doesNotMatch(home, /intro-fragment--(?:feishu|travel) /);
  assert.match(portfolio, /href="https:\/\/github\.com\/jiakezhu\?tab=repositories"/);
  assert.equal((portfolio.match(/class="work-feature(?: work-feature--outpost)? reveal"/g)||[]).length,2);
  for (const id of ['business','teaching','apps']) {
    assert(portfolio.includes(`href="#work-${id}"`));
    assert(portfolio.includes(`id="work-${id}"`));
  }
});

function projectCard(id) {
  const card = portfolio.match(new RegExp(`<article[^>]*data-project="${id}"[\\s\\S]*?</article>`));
  assert(card, `Missing project ${id}`);
  return card[0];
}

test('the site opens the real apps and never substitutes a portfolio mockup', () => {
  for (const id of ['media-outpost','language-house','lessonfold']) {
    const card = projectCard(id);
    assert(card.includes(`data-local-demo="${id}" hidden`));
    assert.doesNotMatch(card, /href="https?:|journal\/posts|github\.com|chatgpt\.site/);
    assert.match(card,/无公开 Demo/);
    assert.doesNotMatch(card, /data-work-app/);
    for (const lang of ['en','zh','fr','es']) assert(card.includes(`data-lang="${lang}"`));
  }
  assert(projectCard('sales-buddy').includes('data-work-app href="https://jiakezhu.github.io/ai-sales-copilot/"'));
  assert(projectCard('sales-buddy').includes('href="sales-buddy-deck/"'));
  assert(projectCard('sales-buddy').includes('href="sales-buddy.html"'));
  assert(projectCard('lingovibe').includes('href="https://lingovibe-seven.vercel.app/"'));
  assert(projectCard('jiake-orbit').includes('href="https://habit-oribt.vercel.app/"'));
  assert.doesNotMatch(portfolio,/project-demos\/|work-preview-dialog|data-work-preview|Yuanjian|远见/);
});

test('Sales Buddy keeps its original featured case, promotional cover, and actions', () => {
  const sales = projectCard('sales-buddy');
  assert.match(sales,/class="work-feature reveal"/);
  assert.match(sales,/0837591d16a3-400\.webp" class="sales-logo-dark"/);
  assert.match(sales,/b627812e10b9-400\.webp" class="sales-logo-light"/);
  assert.match(sales,/cd8312dc7864-800\.webp/);
  assert.match(sales,/主推案例[\s\S]*找对客户，把生意往前推。/);
  assert.match(sales,/40\+[\s\S]*¥1,200 万\+/);
  assert.match(sales,/营销拓客赛道第一名 · 入选线下路演/);
  assert.doesNotMatch(sales,/work-media-case|sales-buddy-screen|work-product/);
});

test('Media Outpost follows the featured case layout with its own logo and a real media-watch preview', () => {
  const media = projectCard('media-outpost');
  assert.match(media,/class="work-feature work-feature--outpost reveal"/);
  for (const part of ['copy','name','lead','stage','actions']) assert(media.includes(`class="work-feature-${part}"`));
  for (const theme of ['dark','light']) {
    const wordmark = `images/projects/media-outpost-wordmark-${theme}.png`;
    assert(media.includes(`src="${wordmark}" class="work-outpost-logo-${theme}"`));
    assert(statSync(new URL('../'+wordmark,import.meta.url)).size<85_000);
  }
  assert.match(media,/work-media-case/);
  for (const asset of ['media-outpost-wordmark-cover.png','media-outpost-scout.png']) {
    const src = `images/projects/${asset}`;
    assert(media.includes(`src="${src}"`));
    assert(statSync(new URL('../'+src,import.meta.url)).size<40_000);
  }
  assert.match(media,/传媒出海 · 信息监控/);
  assert.match(media,/点开原文核对/);
  assert.match(media,/真实界面 · 演示数据/);
  assert.match(media,/href="images\/projects\/media-outpost-overview-1280\.jpg"/);
  assert.match(media,/width="1280" height="720" decoding="async" loading="lazy"/);
  for (const [width,cap] of [[640,55_000],[1280,120_000]]) {
    const image = `images/projects/media-outpost-overview-${width}.jpg`;
    assert(media.includes(`${image} ${width}w`));
    const bytes = readFileSync(new URL('../'+image, import.meta.url));
    assert.equal(bytes.readUInt16BE(),0xffd8);
    assert(bytes.length<cap,`${image}: ${bytes.length} bytes`);
  }
});

test('the other four projects keep their gallery stamps', () => {
  for (const id of ['language-house','lessonfold','lingovibe','jiake-orbit']) {
    const icon = `images/projects/${id}-stamp.webp`;
    assert(projectCard(id).includes(`src="${icon}" width="144" height="144"`));
    assert(statSync(new URL('../'+icon,import.meta.url)).size<6000);
  }
});

test('local demos never resolve for a public visitor or point to non-loopback destinations', async () => {
  const script=readFileSync(new URL('../assets/work-local-demos.js', import.meta.url),'utf8');
  const modes = [
    ['https://jiakezhu.github.io/',0],
    ['http://127.0.0.1:62455/',1]
  ];
  for(const [origin,requests] of modes){
    const state={hidden:false};
    const ids=['media-outpost','language-house','lessonfold'];
    const links=ids.map(id=>({dataset:{localDemo:id},hidden:true,parentElement:{querySelector:()=>state}}));
    let count=0;
    let ready;
    const payload={'media-outpost':'http://127.0.0.1:50976','language-house':'https://example.com/','lessonfold':'http://127.0.0.1:4183/private'};
    runInNewContext(script,{
      location:new URL(origin), URL,
      document:{querySelectorAll:()=>links},
      fetch:(path,options)=>{
        assert.equal(path,'portfolio-demo.local.json');
        assert.equal(options.credentials,'omit');
        count++;
        ready=Promise.resolve({ok:true,json:()=>Promise.resolve(payload)});
        return ready;
      }
    });
    await ready;
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(count,requests);
    assert.equal(links[0].hidden,!requests);
    if(requests) assert.equal(links[0].href,'http://127.0.0.1:50976/#observe/all');
    assert(links[1].hidden&&links[2].hidden);
  }
});

test('the gallery uses lazy illustrated covers and bounds the phone image budget', () => {
  let phoneBytes=0;
  let desktopBytes=0;
  for (const id of ['language-house','lessonfold','lingovibe','jiake-orbit']) {
    const card=projectCard(id);
    const art=card.match(/<picture>[\s\S]+?<\/picture>/)[0];
    assert(art.includes(`<source media="(max-width: 600px)" srcset="images/projects/${id}-cover-600.webp">`));
    assert(art.includes(`${id}-cover-1200.webp 1200w`));
    assert.match(art,/loading="lazy"/);
    assert.match(art,/width="1200" height="751"/);
    assert.match(card,/<figcaption>/);
    const small=new URL(`../images/projects/${id}-cover-600.webp`,import.meta.url);
    const large=new URL(`../images/projects/${id}-cover-1200.webp`,import.meta.url);
    assert.equal(readFileSync(small).toString('ascii',8,12),'WEBP');
    phoneBytes+=statSync(small).size;
    desktopBytes+=statSync(large).size;
  }
  assert(phoneBytes<225_000,`Mobile covers total ${phoneBytes} bytes`);
  assert(desktopBytes<750_000,`Desktop covers total ${desktopBytes} bytes`);
});
