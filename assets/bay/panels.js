(()=>{
'use strict';
const root=document.documentElement,$=(key,inEl=document)=>inEl.querySelector(key),all=(key,inEl=document)=>Array.from(inEl.querySelectorAll(key));
const params=new URLSearchParams(location.search),dir='../assets/bay/',langs=['en','zh','fr','es'];
const make=(tag,cls,html='')=>{const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el};
const icon=()=>'<svg class="bd-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const words={language:['Language','语言','Langue','Idioma']};
const tr=a=>a[Math.max(0,langs.indexOf(root.lang))],t=key=>tr(words[key]);
const onClick=(el,fn)=>el.addEventListener('click',fn);
const sync=[];
function translate(){
 all('[data-bd-label]').forEach(el=>el.textContent=t(el.dataset.bdLabel));
 all('[data-bd-title]').forEach(el=>{el.title=t(el.dataset.bdTitle);el.setAttribute('aria-label',el.title)});
 sync.forEach(fn=>fn());
}
if(params.get('theme')==='night')root.dataset.theme='dark';
else if(params.get('theme')==='day')root.dataset.theme='light';
else try{if(!localStorage.getItem('jiake-theme'))root.dataset.theme='light'}catch{}

const mark=$('.nav-logo');
mark.setAttribute('aria-label','Jiake Zhu');
mark.innerHTML='<img width="142" height="60" src="'+dir+'signed.svg" alt=""><i aria-hidden="true"></i>';
const language=$('.lang-switcher'),picker=make('div','bd-picker','<button type="button" aria-expanded="false" aria-controls="bd-languages" data-bd-title="language"><span></span>'+icon()+'</button>');
language.before(picker);language.id='bd-languages';picker.append(language);
const pick=$('button',picker);
function menu(open){language.hidden=!open;pick.setAttribute('aria-expanded',open)}
menu(false);onClick(pick,()=>menu(language.hidden));
all('.lang-btn',language).forEach((btn,i)=>{
 btn.lastChild.textContent=' '+({en:'English',zh:'中文',fr:'Français',es:'Español'})[btn.dataset.code];
 onClick(btn,()=>{menu(false);pick.focus({preventScroll:true})});
});
sync.push(()=>{$('span',pick).textContent=root.lang==='zh'?'中':root.lang.toUpperCase()});
onClick(document,e=>{if(!picker.contains(e.target))menu(false)});
document.addEventListener('focusin',e=>{if(!picker.contains(e.target))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!language.hidden){menu(false);pick.focus()}});
const dock=$('.music-dock'),play=make('button','bd-song','<span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><b>Sunflower</b>');
dock.prepend(play);onClick(play,()=>$('.music-toggle',dock).click());
$('.music-details',dock).innerHTML=icon();
function tune(){
 play.setAttribute('aria-label',$('.music-toggle',dock).getAttribute('aria-label')+' · Sunflower');
 play.setAttribute('aria-pressed',dock.dataset.state==='playing');
}
new MutationObserver(tune).observe(dock,{attributes:true,attributeFilter:['data-state']});sync.push(tune);

root.classList.add('bay-ready');
translate();
new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
})();
// The reverse of the postcard reads only the current draft. No storage or remote requests.
(()=>{
 const $=s=>document.querySelector(s),form=$('#gb-write-form');if(!form)return;
 const t=(...s)=>s[Math.max(0,['en','zh','fr','es'].indexOf(document.documentElement.lang))];
 const local=['127.0.0.1','localhost'].includes(location.hostname);
 const hero=$('.gb-hero'),msg=$('#gb-message'),send=$('#gb-send'),nick=$('#gb-nickname');
 hero.insertAdjacentHTML('afterbegin','<div class="mail-kicker">SHENZHEN BAY <i></i> NOTES</div>');
 hero.insertAdjacentHTML('beforeend','<div class="post-wrap"><div class="post-sheet" id="preview-sheet"><div class="post-front"><img width="1536" height="1024" src="../assets/bay/letter.webp" alt=""><div class="post-caption">Shenzhen, China <span>22°32′ N &nbsp; 114°03′ E</span></div></div><section class="post-back" inert><div class="post-lines"><b>Dear Jiake,</b><div class="post-text" dir="auto" tabindex="0"></div><span class="post-from" dir="auto"></span></div><div class="post-address" aria-hidden="true"><div class="post-stamp"><img src="../assets/bay/letter.webp" alt=""></div><time></time><strong>Jiake Zhu</strong>Shenzhen<br>China</div></section></div><button type="button" aria-controls="preview-sheet" class="turn-post" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 4-4 4 4 4M2 8h14a6 6 0 0 1 0 12h-6"/></svg><span></span></button></div>');
 const flip=$('.turn-post'),back=$('.post-back'),front=$('.post-front'),sheet=$('.post-sheet');
 const rs=$('.post-text'),signature=$('.post-from'),head=$('#gb-title');
 head.removeAttribute('data-copy');
 let reverse=false;
 const day=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',day:'2-digit',month:'short',year:'numeric'}).format(new Date());
 $('.post-address time').textContent=day;
 function write(){
  rs.textContent=msg.value.trim()||t('Your words will appear here.','写下的话，会出现在这里。','Vos mots apparaîtront ici.','Aquí aparecerá tu mensaje.');
  signature.textContent='— '+(form.elements.signature.value==='named'&&nick.value.trim()||t('Anonymous','匿名','Anonyme','Anónimo'));
 }
 function update(){
  head.textContent=t('Leave me a note','给我留句话','Un mot pour moi','Déjame una nota');
  $('.post-front img').alt=t('A ginger cat reaches for a letter by the bay','海湾边的橘猫伸爪去够信封','Un chat roux tend la patte vers une lettre','Un gato naranja intenta alcanzar una carta');
  $('.turn-post span').textContent=reverse?t('See the front','看正面','Voir le recto','Ver el frente'):t('Flip the postcard','翻到背面','Retourner la carte','Girar la postal');
  if(local){
   const text=t('Preview only · no delivery','本地预览，不会发送','Aperçu local sans envoi','Vista previa sin envío');
   send.setAttribute('aria-label',text);send.title=text;$('.preview-local').textContent=text;
  }
  write();
 }
 function turn(state){
  reverse=state;sheet.classList.toggle('flipped',state);flip.setAttribute('aria-pressed',String(state));
  back.inert=!state;front.inert=state;update();
 }
 flip.onclick=()=>turn(!reverse);
 front.addEventListener('click',()=>turn(true));
 form.addEventListener('input',()=>{write();if(reverse&&document.activeElement===msg)rs.scrollTop=rs.scrollHeight});
 form.addEventListener('change',write);form.addEventListener('reset',()=>setTimeout(()=>turn(false),0));
 if(local){
  $('.sms-compose-foot').insertAdjacentHTML('afterend','<p class="preview-local"></p>');
  form.addEventListener('submit',event=>{
   event.preventDefault();event.stopImmediatePropagation();
   if(!msg.value.trim()){msg.focus();return}
   turn(true);flip.focus({preventScroll:true});
   sheet.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'center'});
  },true);
 }
 document.addEventListener('jiake:languagechange',update);update();
})();

// Pair the interactive shop with a reading suggestion from the existing journal.
(()=>{
 const $=s=>document.querySelector(s),stage=$('.world-stage');if(!stage)return;
 const t=(...s)=>s[Math.max(0,['en','zh','fr','es'].indexOf(document.documentElement.lang))];
 const entries=Array.from(document.querySelectorAll('#journal-list a.journal-card'));
 if(!entries.length)return;
 const direction='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
 const shelf=document.createElement('aside');shelf.className='night-shelf';
 shelf.innerHTML='<div class="ns-head"><span></span><small></small></div><a class="ns-card"><div class="ns-print"></div><div class="ns-byline"><span></span><strong aria-live="polite"></strong></div></a><div class="ns-controls"><button type="button">'+direction+'</button><button type="button">'+direction+'</button></div>';
 const tray=document.createElement('div');tray.id='shop-tray';tray.hidden=true;
 const handle=document.createElement('button');handle.type='button';handle.className='shop-more';handle.setAttribute('aria-controls',tray.id);
 handle.innerHTML='<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><circle cx="4" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="20" cy="12" r="1.6"/></svg>';
 const bar=$('.world-view-tools');bar.append(handle);bar.after(tray);tray.append(shelf);
 const items=['[data-world-reset]','[data-world-audio]','[data-world-notes]','.visits-open','.world-credits-open'].map($).filter(Boolean);
 const tools=document.createElement('div');tools.className='shop-controls';tools.append(...items);tray.append(tools);
 function open(state,refocus=false){
  tray.hidden=!state;handle.setAttribute('aria-expanded',String(state));
  if(refocus)handle.focus({preventScroll:true});
 }
 open(false);handle.onclick=()=>open(tray.hidden);
 document.addEventListener('pointerdown',e=>{if(!tray.hidden&&!tray.contains(e.target)&&!handle.contains(e.target))open(false)});
 document.addEventListener('focusin',e=>{if(!tray.hidden&&!tray.contains(e.target)&&!handle.contains(e.target))open(false)});
 document.addEventListener('keydown',e=>{if(!tray.hidden&&e.key==='Escape'){e.stopImmediatePropagation();open(false,true)}},true);
 tools.addEventListener('click',e=>{if(e.target.closest('button:not([data-world-audio])'))open(false,true)},true);
 $('[data-world-list]').addEventListener('click',()=>open(false));
 // The original close-up view keeps its own mute control.
 const audio=$('[data-world-audio]'),anchor=$('[data-world-reset]');
 new MutationObserver(()=>{
  if(document.body.classList.contains('world-terminal-open')){
   open(false);
   if(audio.parentElement!==bar)bar.append(audio);
  }else if(audio.parentElement!==tools)anchor.after(audio);
 }).observe(document.body,{attributes:true,attributeFilter:['class']});
 $('.world-copy').insertAdjacentHTML('beforeend','<div class="shop-hint"></div>');
 let current=Math.max(0,entries.findIndex(e=>e.id.includes('train-window')));
 function render(dir=0){
  handle.setAttribute('aria-label',t('More and reading picks','更多与推荐阅读','Plus et lectures','Más y lecturas'));handle.title=handle.getAttribute('aria-label');
  const entry=entries[current],link=$('.ns-card'),cover=entry.querySelector('.journal-card-cover img');
  const url=new URL(entry.href);url.searchParams.set('lang',document.documentElement.lang);
  link.href=url.href;
  $('.ns-head span').textContent=t('Tonight’s read','今晚读什么','Lecture du soir','Para esta noche');
  $('.ns-head small').textContent=String(current+1).padStart(2,'0')+' / '+entries.length;
  $('.ns-print').style.backgroundImage='url("'+(cover?.src||'../assets/bay/night.webp')+'")';
  $('.ns-byline span').textContent=entry.querySelector('time').dateTime.replaceAll('-',' · ')+'   /   '+entry.querySelector('.journal-meta span:last-child').textContent;
  const post=window.JOURNAL_POSTS?.find(p=>'post-'+p.slug===entry.id);
  $('.ns-byline strong').textContent=post?.translations?.[document.documentElement.lang]?.title||entry.querySelector('h3').textContent;
  $('.ns-controls button').setAttribute('aria-label',t('Previous story','上一篇','Précédent','Anterior'));
  $('.ns-controls button+button').setAttribute('aria-label',t('Next story','下一篇','Suivant','Siguiente'));
  $('.shop-hint').textContent=t('Drag to explore · Tap a sign','拖动环顾，点招牌探索','Glissez et touchez une enseigne','Arrastra y toca un letrero');
  if(dir&&!matchMedia('(prefers-reduced-motion:reduce)').matches)link.animate([{opacity:0,transform:'translateX('+(dir*18)+'px) rotate('+(dir*3)+'deg)'},{opacity:1,transform:'none'}],{duration:440,easing:'cubic-bezier(.17,.77,.26,1)'});
 }
 function move(d){current=(current+d+entries.length)%entries.length;render(d)}
 $('.ns-controls button').onclick=()=>move(-1);$('.ns-controls button+button').onclick=()=>move(1);
 document.addEventListener('jiake:languagechange',()=>queueMicrotask(()=>render()));render();
})();
