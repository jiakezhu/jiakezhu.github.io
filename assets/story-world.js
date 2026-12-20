import { createStoryAudio } from './story-world-audio.js?v=5';
const body=document.body,root=document.documentElement,reduced=matchMedia('(prefers-reduced-motion: reduce)');
const tabs=[...document.querySelectorAll('[data-story-tab]')],panels=[...document.querySelectorAll('.story-panel')];
const reader=document.querySelector('.world-reader'),closeButton=document.querySelector('.world-reader-close'),canvas=document.querySelector('.world-canvas');
const listButton=document.querySelector('[data-world-list]'),resetButton=document.querySelector('[data-world-reset]'),tooltip=document.querySelector('.world-tooltip');
const notesButton=document.querySelector('[data-world-notes]');
const copy={
  zh:{loading:'小店正在亮灯…',hint:'拖动环顾 · 滚轮缩放 · 点击招牌打开故事',list:'阅读目录',scene:'返回小店',reset:'环顾整间小店',close:'返回场景',credits:'来源与署名',visits:'来访记录',journal:'项目与日常',wechat:'小朱还在想',growth:'关于我',comic:'成长漫画',open:'营业中',city:'北京'},
  en:{loading:'Opening the corner…',hint:'Drag to explore · Scroll to zoom · Click a sign to read',list:'Read the collection',scene:'Back to the corner',reset:'Look around',close:'Back to the scene',credits:'Source & credits',visits:'Visit log',journal:'Projects & notes',wechat:'WeChat essays',growth:'About me',comic:'Life in frames',open:'Open late',city:'Beijing'},
  fr:{loading:'Le coin s’illumine…',hint:'Glisser · Zoomer · Choisir une enseigne pour lire',list:'Lire la collection',scene:'Retour à la boutique',reset:'Vue d’ensemble',close:'Retour à la scène',credits:'Sources & crédits',visits:'Les visites',journal:'Projets & notes',wechat:'Essais WeChat',growth:'À propos',comic:'Ma vie en images',open:'Ouvert tard',city:'Pékin'},
  es:{loading:'Abriendo el rincón…',hint:'Arrastra · Acerca · Toca un letrero para leer',list:'Leer la colección',scene:'Volver al rincón',reset:'Vista general',close:'Volver a la escena',credits:'Fuentes y créditos',visits:'Las visitas',journal:'Proyectos y notas',wechat:'Ensayos WeChat',growth:'Sobre mí',comic:'La vida en viñetas',open:'Abierto',city:'Pekín'}
};
for(const [lang,notes] of Object.entries({zh:'给 Jiake 留句话',en:'Leave a note',fr:'Laisser un mot',es:'Dejar una nota'}))copy[lang].notes=notes;
let world=null,active=null,listMode=false,available=false,hovered=null,focusBefore=null,sound,notesEnabled=false;
const currentCopy=()=>copy[root.lang]||copy.en;
// In the scene the view tools are icon buttons; the label stays for list mode, tooltips and screen readers.
const toolIcons={reset:'<path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/>',list:'<path d="M5 7h14M5 12h14M5 17h9"/>',audio:'<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path class="tool-wave" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',notes:'<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m4.5 7 7.5 5.4L19.5 7"/>'};
// The open light shows Beijing time, so late visitors see the corner is still lit.
function tickClock(){const clock=document.querySelector('.world-clock'),now=new Date();clock.dateTime=now.toISOString();clock.textContent=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Shanghai'}).format(now)+' '+currentCopy().city;}
setInterval(tickClock,30000);
function setTool(button,icon,text){if(button.dataset.label===text)return;button.dataset.label=text;button.title=text;button.setAttribute('aria-label',text);button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">${toolIcons[icon]}</svg><span>${text}</span>`;}
function updateLabels(){const c=currentCopy();document.querySelector('.world-open-text').textContent=c.open;tickClock();const nav={zh:['AI 作品','公众号','关于我'],en:['AI projects','Essays','About me'],fr:['Projets IA','Essais','À propos'],es:['Proyectos IA','Ensayos','Sobre mí']}[root.lang]||['AI projects','Essays','About me'];const reading={zh:['项目与日常','公众号','成长漫画'],en:['Projects & notes','WeChat essays','Life in frames'],fr:['Projets & notes','Essais WeChat','Ma vie en images'],es:['Proyectos & notas','Ensayos WeChat','La vida en viñetas']}[root.lang]||['Projects & notes','WeChat essays','Life in frames'];tabs.forEach((tab,i)=>{const strong=tab.querySelector('strong');if(strong)strong.textContent=(listMode?reading:nav)[i];});document.querySelector('.world-loading-text').textContent=c.loading;setTool(listButton,'list',listMode?c.scene:c.list);setTool(resetButton,'reset',c.reset);closeButton.setAttribute('aria-label',c.close);document.querySelector('.world-credits-open').textContent=c.credits;canvas.setAttribute('aria-label',c.hint);if(active)document.querySelector('.world-reader-title').textContent=String(tabs.findIndex(t=>t.dataset.storyTab===active)+1).padStart(2,'0')+' / '+reading[tabs.findIndex(t=>t.dataset.storyTab===active)];if(hovered)tooltip.textContent=c[hovered]+' ↗';const audio=sound?.getState()||{enabled:true,unlocked:false};const audioCopy={zh:['开启声音','声音已开','声音已关'],en:['Enable sound','Sound on','Sound off'],fr:['Activer le son','Son activé','Son coupé'],es:['Activar sonido','Sonido activado','Sonido apagado']}[root.lang]||['Enable sound','Sound on','Sound off'];setTool(document.querySelector('[data-world-audio]'),'audio',audio.enabled?(audio.unlocked?audioCopy[1]:audioCopy[0]):audioCopy[2]);}
// The comic is its own reader page; the Story cover link carries the current edition.
function openComic(){const url=new URL(document.querySelector('#growth .story-cover')?.href||'comic/index.html',location.href);url.searchParams.set('lang',root.lang);location.assign(url);}
function openNotes(){
  if(!notesEnabled)return;
  const url=new URL('../guestbook/',location.href);
  url.searchParams.set('lang',root.lang);
  sound?.effect('click');
  location.assign(url);
}
function refreshNotesLabel(){if(notesButton)setTool(notesButton,'notes',currentCopy().notes);}
notesButton?.addEventListener('click',openNotes);
// Resolve the existing service configuration without blocking the 3D scene.
import('./guestbook-shared.js?v=2').then(({serviceUrl})=>serviceUrl()).then(service=>{
  notesEnabled=Boolean(service);
  if(notesButton){refreshNotesLabel();notesButton.hidden=!notesEnabled;}
  const navNotes=document.querySelector('#nav [data-guestbook-gated]');
  if(navNotes)navNotes.hidden=!notesEnabled;
  world?.setNotesEnabled(notesEnabled);
}).catch(()=>{});
function setHash(id){const url=new URL(location.href);url.hash=id||world?.overviewHash()||'scene';if(url.href!==location.href)history.pushState(null,'',url);}
function showSection(id,{navigate=true,focus=true}={}){
  if(!panels.some(p=>p.id===id))return closeReader({navigate,focus});
  focusBefore=document.activeElement;hovered=null;tooltip.hidden=true;active=id;const spatial=!listMode;reader.hidden=spatial;body.classList.toggle('world-panel-open',!spatial);
  panels.forEach(panel=>{panel.hidden=panel.id!==id;});tabs.forEach(tab=>tab.setAttribute('aria-pressed',String(tab.dataset.storyTab===id)));
  if(navigate){setHash(id);sound?.select(id);}world?.focus(listMode?null:id);updateLabels();
  requestAnimationFrame(()=>{const panel=panels.find(p=>p.id===id);if(focus){if(spatial)canvas.focus({preventScroll:true});else panel?.focus({preventScroll:true});}if(panel)panel.scrollTop=0;});
}
function closeReader({navigate=true,focus=true}={}){active=null;reader.hidden=true;body.classList.remove('world-panel-open');tabs.forEach(tab=>tab.setAttribute('aria-pressed','false'));world?.reset();if(navigate){setHash(null);sound?.close();}if(focus)(focusBefore?.isConnected?focusBefore:tabs[0])?.focus({preventScroll:true});}
tabs.forEach((tab,index)=>{tab.removeAttribute('role');tab.removeAttribute('aria-selected');tab.tabIndex=0;tab.setAttribute('aria-pressed','false');tab.addEventListener('click',()=>{if(active===tab.dataset.storyTab&&!listMode)closeReader();else showSection(tab.dataset.storyTab);});tab.addEventListener('keydown',event=>{let next;if(event.key==='ArrowRight')next=(index+1)%tabs.length;if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;if(event.key==='Home')next=0;if(event.key==='End')next=tabs.length-1;if(next!==undefined){event.preventDefault();tabs[next].focus();}});});
document.querySelector('#story-tabs').setAttribute('role','group');panels.forEach(panel=>panel.setAttribute('role','region'));
closeButton.addEventListener('click',()=>closeReader());document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!listMode&&!document.querySelector('dialog[open]')){if(!listMode&&world?.back())return;closeReader();}});
function setListMode(value){listMode=value;body.classList.toggle('world-list-mode',value);world?.setActive(!value);if(value){showSection(active||'journal',{navigate:false,focus:false});window.scrollTo({top:0,behavior:'instant'});}else{closeReader({navigate:false,focus:false});world?.reset();}updateLabels();}
listButton.addEventListener('click',()=>{if(!available&&!listMode)return;sound?.select('journal');const next=!listMode;setListMode(next);if(!next)setHash(null);});resetButton.addEventListener('click',()=>{if(active&&!listMode)closeReader();else {sound?.close();world?.reset();}});
const restore=()=>{const id=location.hash.slice(1);if(panels.some(p=>p.id===id))showSection(id,{navigate:false,focus:false});else if(!listMode)closeReader({navigate:false,focus:false});};window.addEventListener('popstate',restore);window.addEventListener('hashchange',restore);
document.addEventListener('jiake:languagechange',()=>{updateLabels();refreshNotesLabel();world?.refresh();});
const credits=document.querySelector('.world-credits');document.querySelector('.world-credits-open').addEventListener('click',()=>credits.showModal());credits.querySelector('button').addEventListener('click',()=>credits.close());credits.addEventListener('click',event=>{if(event.target===credits)credits.close();});
canvas.addEventListener('pointermove',event=>{tooltip.style.left=Math.min(innerWidth-170,event.clientX+17)+'px';tooltip.style.top=Math.max(76,event.clientY-39)+'px';});
function failure(){body.classList.add('world-unavailable');available=false;document.querySelector('.world-loading').hidden=true;listButton.disabled=true;listButton.hidden=true;resetButton.hidden=true;setListMode(true);}
sound=createStoryAudio(document.querySelector('[data-world-audio]'),()=>updateLabels());
closeReader({navigate:false,focus:false});restore();updateLabels();
try{
  const {createStoryWorld}=await import('./story-world-scene.js?v=32');
  world=await createStoryWorld(canvas,{reduced,onExit:()=>closeReader(),onRead:id=>{setListMode(true);showSection(id);},onVisits:()=>document.querySelector('[data-visits-open]')?.click(),onComic:openComic,onEffect:name=>sound?.effect(name),onPick:id=>id==='notes'?openNotes():showSection(id),onHover:id=>{hovered=id;tooltip.hidden=!id;if(id){tooltip.textContent=currentCopy()[id]+' ↗';sound?.hover(id);}},onFailure:failure});
  world.setNotesEnabled(notesEnabled);
  available=true;body.classList.add('world-ready');document.querySelector('.world-loading').hidden=true;restore();
  new ResizeObserver(()=>world?.resize()).observe(canvas);
  document.addEventListener('visibilitychange',()=>world?.setActive(!document.hidden&&!listMode));
  reduced.addEventListener('change',()=>world?.resize());
}catch(error){console.error('Story scene unavailable:',error);failure();}
