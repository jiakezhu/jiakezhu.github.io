import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {root,parsePost,loadTranslations} from './build-journal.mjs';

test('every travel stop has a sourced introduction in all four site languages',()=>{
  const places=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/places.json'),'utf8'));
  const guide=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/city-guide.json'),'utf8'));
  const labels=Object.values(places).flatMap(region=>[...region.milestones,...region.cities]).map(p=>p.label);
  assert.equal(labels.length,73);assert.equal(new Set(labels).size,labels.length);
  assert.deepEqual(Object.keys(guide).sort(),labels.sort());
  for(const label of labels){
    assert.equal(guide[label].names.length,4,label);assert.equal(guide[label].intro.length,4,label);
    for(const text of guide[label].intro)assert(text.trim().length>=16,`${label}: factual introduction`);
    assert.equal(guide[label].summary.length,4,label);
    guide[label].summary.forEach((text,index)=>assert(text.trim().length>=8&&text.length<=[48,150,160,160][index],`${label}: concise translated summary`));
    for(const text of guide[label].names)assert(text.trim(),`${label}: translated place name`);
    assert.equal(new URL(guide[label].source.url).protocol,'https:');
    assert.equal(guide[label].country.length,4,label);
    assert.equal(guide[label].highlights.length,4,label);
    for(const items of guide[label].highlights){assert.equal(items.length,3,label);for(const text of items)assert(text.trim(),label);}
    const image=guide[label].image;
    assert(['personal','reference'].includes(image.kind),label);
    assert.equal(image.alt.length,4,label);for(const text of image.alt)assert(text.trim(),label);
    assert(image.width>=400&&image.height>=300,label);
    const bytes=fs.readFileSync(path.join(root,image.src));
    assert.equal(bytes.subarray(0,4).toString(),'RIFF',label);assert.equal(bytes.subarray(8,12).toString(),'WEBP',label);
    assert(image.credit.author.trim()&&image.credit.license.trim(),label);
    if(image.kind==='reference'||image.credit.url!==undefined) assert.equal(new URL(image.credit.url).protocol,'https:',label);
    if(image.kind==='reference'){
      const credit=image.credit,host=new URL(credit.url).hostname;
      const openLicense=/CC|Public domain|Attribution|FAL/i.test(credit.license);
      const unsplash=credit.license==='Unsplash License'&&host==='unsplash.com'&&credit.licenseUrl==='https://unsplash.com/license';
      const pexels=credit.license==='Pexels License'&&['pexels.com','www.pexels.com'].includes(host)&&credit.licenseUrl==='https://www.pexels.com/license/';
      assert(openLicense||unsplash||pexels,`${label}: verified photo source and license`);
    }
  }
  const bundle=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/atlas-data.js'),'utf8').replace('window.JIAKE_ATLAS_DATA=','').replace(/;\s*$/,''));
  assert.deepEqual(bundle.places,places,'the lazy bundle contains current map markers');
  assert.deepEqual(bundle.countries.features.find(feature=>feature.properties.iso==='JPN'),JSON.parse(fs.readFileSync(path.join(root,'assets/maps/japan-50m.geojson'),'utf8')));
  assert.deepEqual(bundle.guide,guide,'the lazy bundle contains current introductions');
  assert.equal(new Set(Object.values(guide).map(item=>item.image.src)).size,labels.length,'each stop has a distinct relevant photo');
  for(const label of ['Amsterdam','Rome','Rigi','Tromsø','Vatican','Budapest'])assert.equal((guide[label].personalImage||guide[label].image).kind,'personal',label);
});

test('Xianxiang displays the cropped owner-supplied aerial photograph without a false source link',()=>{
  const {image}=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/city-guide.json'),'utf8'))['Xianxiang · Ningbo'];
  assert.equal(image.src,'images/atlas/xianxiang-ponds-aerial.webp');
  assert.deepEqual([image.width,image.height],[900,1488]);
  assert.equal(image.kind,'personal');
  assert.equal(image.credit.url,undefined);
  assert.match(image.caption[0],/咸祥.*水塘/);
});

test('Taipei and New Taipei replace the region pin; Japan adds exactly the two confirmed cities',()=>{
  const places=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/places.json'),'utf8'));
  const guide=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/city-guide.json'),'utf8'));
  const homepage=fs.readFileSync(path.join(root,'index.html'),'utf8');
  const journey=fs.readFileSync(path.join(root,'assets/journey.js'),'utf8');
  assert(!places.china.cities.some(point=>point.label==='Taiwan'));
  assert.deepEqual(places.china.cities.filter(point=>point.focusZoom===9).map(point=>point.label),['Taipei','New Taipei']);
  assert.deepEqual(places.japan.cities.map(point=>point.label),['Tokyo','Kamakura']);
  assert.equal(places.japan.milestones.length,0);
  for(const label of ['Taipei','New Taipei','Tokyo','Kamakura']){
    assert.equal(guide[label].image.kind,'reference');
    assert(!guide[label].personalImage);
  }
  assert.match(homepage,/data-atlas-country-tags/);
  assert.match(homepage,/data-view="asia"[^>]*aria-controls="atlas-country-row"/);
  assert.match(homepage,/id="atlas-city-row" hidden/);
  assert.match(homepage,/data-atlas-city-tags/);
  assert.doesNotMatch(homepage,/data-view="japan"/);
  assert.doesNotMatch(homepage,/New on the map|atlas-new-stops|data-atlas-index/);
  assert.equal((homepage.match(/17 countries/g)||[]).length,2);
  assert.match(homepage,/<strong data-atlas-country-count>17<\/strong> <span class="il zh">个国家<\/span>/);
  assert.match(homepage,/<strong data-atlas-stop-count>73<\/strong> <span class="il zh">个地点<\/span>/);
  assert.match(journey,/'JPN'/);
  assert.match(guide.Kamakura.image.alt[0],/相模湾.*富士山/);
  assert.match(guide.Kamakura.image.credit.url,/Shichirigahama/);
  assert.match(guide.Tokyo.image.alt[0],/东京塔/);
  assert.equal(guide.Tokyo.highlights[0][0],'东京塔');
});

test('five confirmed Sichuan cities have individual pins and credited landmark photographs',()=>{
  const places=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/places.json'),'utf8'));
  const guide=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/city-guide.json'),'utf8'));
  const attributions=fs.readFileSync(path.join(root,'images/atlas/ATTRIBUTION.md'),'utf8');
  const cities=[
    ['Deyang','德阳',31.13,104.4,/广汉.*三星堆.*青铜面具/],
    ['Zigong','自贡',29.34,104.78,/中华彩灯大世界/],
    ['Leshan','乐山',29.55,103.77,/大佛/],
    ['Mianyang','绵阳',31.47,104.68,/越王楼夜景/],
    ['Dujiangyan','都江堰',31,103.62,/鱼嘴分水堤.*安澜索桥/]
  ];
  assert(places.china.cities.some(point=>point.label==='W. Sichuan'));
  assert(places.china.milestones.some(point=>point.label==='SWUFE · Chengdu'));
  for(const [label,name,lat,lng,landmark] of cities){
    const point=places.china.cities.find(candidate=>candidate.label===label);
    assert(point,label);
    assert.equal(point.country,'CHN');
    assert(Math.abs(point.lat-lat)<.03&&Math.abs(point.lng-lng)<.03,label);
    assert(point.focusZoom>=8);
    const {image,names,personalImage}=guide[label];
    assert.equal(names[0],name);
    assert(!personalImage);
    assert.equal(image.kind,'reference');
    assert.equal(image.caption.length,4);
    assert.match(image.caption[0],landmark);
    assert(image.caption.every(caption=>caption.trim()));
    assert(attributions.includes(image.credit.url));
    assert(fs.statSync(path.join(root,image.src)).size<180_000,label);
  }
});

test('all 17 country tags belong directly to Asia or Europe, with existing stops in the city level',()=>{
  const places=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/places.json'),'utf8'));
  const regions=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/visited.json'),'utf8'));
  const visited=regions.flatMap(region=>region.countries);
  const points=Object.values(places).flatMap(region=>[...region.milestones,...region.cities]);
  const codes=visited.map(country=>country.code);
  assert.equal(visited.length,17);
  assert.equal(new Set(codes).size,visited.length);
  assert.deepEqual(regions.map(region=>region.id),['asia','europe']);
  assert.deepEqual(regions[0].countries.map(country=>country.code),['CHN','JPN']);
  assert.equal(regions[1].countries.length,15);
  assert.deepEqual([...new Set(points.map(point=>point.country))].sort(),codes.sort());
  for(const country of visited){assert(country.flag);assert.equal(country.names.length,4);}
  for(const name of ['Taipei','New Taipei'])assert.equal(points.find(point=>point.label===name).country,'CHN');
  const bundle=JSON.parse(fs.readFileSync(path.join(root,'assets/maps/atlas-data.js'),'utf8').replace('window.JIAKE_ATLAS_DATA=','').replace(/;\s*$/,''));
  assert.deepEqual(bundle.regions,regions);
});

test('the historical snapshot keeps strict integrity with one explicit certificate privacy exception',()=>{
  const archive=path.join(root,'history/2026-08-26');
  const manifest=JSON.parse(fs.readFileSync(path.join(archive,'snapshot.json'),'utf8'));
  assert.equal(manifest.commit,'6a98c9919e5b3316fd119eaddaf90409b32d0aec');
  assert.equal(manifest.files.length,64);assert.equal(manifest.liveHomepageMatched,true);
  assert.equal(manifest.privacyExceptions.length,1,'only the certificate image has a privacy exception');
  const exception=manifest.privacyExceptions[0];
  assert.equal(exception.path,'site/images/bytedance1.jpeg');
  assert.equal(exception.type,'opaque-id-redaction');
  assert.equal(exception.appliedOn,'2026-11-01');
  assert.deepEqual(exception.captured,{bytes:180248,sha256:'e30aba495e79a43d75d08619b0550d80531b190d71b7ee7ef02fb8dc56dc5ad8'});
  const redacted=manifest.files.find(entry=>entry.path===exception.path);
  assert.deepEqual(exception.redacted,{bytes:redacted.bytes,sha256:redacted.sha256});
  assert.notEqual(redacted.sha256,exception.captured.sha256,'record the actual safe replacement');
  for(const entry of manifest.files){
    assert(entry.path.startsWith('site/')&&!entry.path.includes('..'));
    const bytes=fs.readFileSync(path.join(archive,entry.path));
    assert.equal(bytes.length,entry.bytes,entry.path);
    assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),entry.sha256,entry.path);
  }
  const homepage=manifest.files.find(entry=>entry.path==='site/index.html');
  assert.equal(homepage.sha256,manifest.homepageSha256);
  for(const entry of manifest.files.filter(file=>file.path.endsWith('.html'))){
    const file=path.join(archive,entry.path),html=fs.readFileSync(file,'utf8');
    for(const match of html.matchAll(/(?:src|href)=["']([^"']+)["']/g)){
      const url=match[1];if(/^(?:[a-z]+:|\/\/|#|\/)/i.test(url))continue;
      const target=decodeURIComponent(url.split(/[?#]/)[0]);
      if(!target)continue;
      assert(fs.existsSync(path.resolve(path.dirname(file),target)),`${entry.path}: missing archived resource ${target}`);
    }
  }
});

test('one journal entry combines both versions with previews and working archive links in every language',()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,'journal/manifest.json'),'utf8'));
  assert.deepEqual(manifest.filter(slug=>slug.startsWith('personal-website-')),['personal-website-redesign']);
  assert(!fs.existsSync(path.join(root,'journal/posts/personal-website-archive/index.html')));
  assert(!fs.readFileSync(path.join(root,'journal/feed.xml'),'utf8').includes('/posts/personal-website-archive/'));
  assert(!fs.readFileSync(path.join(root,'assets/journal-data.js'),'utf8').includes('personal-website-archive'));
  for(const slug of ['personal-website-redesign']){
    const source=fs.readFileSync(path.join(root,'content/posts',slug+'.md'),'utf8');
    const post=parsePost(source,slug+'.md','2026-10-04'),translations=loadTranslations(post,root);
    for(const [language,html] of [['zh',post.html],...Object.entries(translations).map(([lang,t])=>[lang,t.html])]){
      assert(html.includes('../../../history/2026-08-26/index.html'),`${slug} ${language}: archive entrance`);
      for(const version of ['2026-08-26','2026-10-04'])assert(html.includes(`images/site-history/${version}-desktop.webp`),`${language}: both version previews`);
      const articleDir=path.join(root,'journal/posts',slug);
      for(const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
        if(/^[a-z]+:/i.test(match[1]))continue;
        assert(fs.existsSync(path.resolve(articleDir,match[1])),`${slug} ${language}: broken link ${match[1]}`);
      }
    }
  }
});
