import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { test } from 'node:test';
import { slotRects, menuBack, collection, detailBack, detailOpen, essayRect, essayReturn } from '../assets/story-machine-art.js';

const story = new URL('../story/index.html', import.meta.url);
const read = path => readFileSync(new URL(path, story), 'utf8');
const projects = JSON.parse(read('../assets/story-projects.json'));

test('Every drink opens its matching desk project in all four languages', () => {
  const source = read('../assets/bay/bay.js');
  const desk = JSON.parse(source.split('const projects=')[1].split(',\ncards=')[0]);
  assert.equal(projects.length, 6);
  assert.equal(projects.length, slotRects.length);
  assert.deepEqual(projects.map(item => item.title), desk.map(item => item.name));
  projects.forEach(({id, title, image, href, description}, i) => {
    assert.equal(id, String(i+1));
    assert.equal(image, '../assets/bay/' + desk[i].cover);
    assert.ok(existsSync(new URL(image, story)));
    assert.equal(href, '../?scene=portrait&project=' + title.toLowerCase().replaceAll(' ', '-'));
    assert.deepEqual(['en','zh','fr','es'].map(lang => description[lang]), desk[i].caption);
  });
});

test('Cabinet controls have distinct hit areas inside each touchscreen', () => {
  const essays = [...read('index.html').matchAll(/class="wechat-article-card"/g)];
  assert.ok(essays.length > 0);
  const screens = [
    [...slotRects, menuBack, collection],
    [detailBack, detailOpen],
    [...essays.map((_, i) => essayRect(i)), essayReturn]
  ];
  for (const controls of screens) {
    controls.forEach(([x,y,w,h], i) => {
      assert.ok(x>=0 && y>=0 && w>0 && h>0 && x+w<=1 && y+h<=1);
      for (const [l,t,width,height] of controls.slice(i+1)) {
        assert.ok(x+w<=l || y+h<=t || x>=l+width || y>=t+height);
      }
    });
  }
});
