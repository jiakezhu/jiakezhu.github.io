/* Bay and Desk · additions to the existing homepage. No service calls, no separate audio. */
(()=>{
'use strict';
const root=document.documentElement,$=(key,inEl=document)=>inEl.querySelector(key),all=(key,inEl=document)=>Array.from(inEl.querySelectorAll(key));
const params=new URLSearchParams(location.search),dir='assets/bay/',langs=['en','zh','fr','es'];
const make=(tag,cls,html='')=>{const el=document.createElement(tag);el.className=cls;el.innerHTML=html;return el};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const svg={
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/>',
 down:'<path d="m6 9 6 6 6-6"/>',arrow:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',plus:'<path d="M3 12h18M12 3v18"/>',
 menu:'<path d="M3 8h18M3 16h18"/>',refresh:'<path d="M3.5 9a9 9 0 1 1 .5 7M3 3v6h6"/><path d="m10 9 5 3-5 3z"/>',
 rows:'<path d="M4 5h16M4 12h16M4 19h16"/>',tiles:'<path d="M3 3h7v7H3zm11 0h7v7h-7zm0 11h7v7h-7zM3 14h7v7H3z"/>',
 map:'<path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17m6-14v17"/>',
};
const icon=id=>'<svg class="bd-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+svg[id]+'</svg>';
const words={
 here:['Shenzhen','深圳','Shenzhen','Shenzhen'],
 city:['Explore the skyline','去城市看看','Voir la ville','Explora la ciudad'],
 leave:['Back to the bay','回到海湾','Retour à la baie','Volver a la bahía'],
 wave:['Say hello','打个招呼','Dire bonjour','Saludar'],cat:['Wake the cat','叫醒橘猫','Réveiller le chat','Despertar al gato'],
 flower:['Light up the sunflower','点亮向日葵','Illuminer le tournesol','Iluminar el girasol'],
 computer:['See what I’m building','看看我在做什么','Voir mon projet','Ver mi proyecto'],
 language:['Language','语言','Langue','Idioma'],gallery:['Covers','封面','Affiches','Portadas'],list:['Full projects','完整案例','Détails','Detalles'],
 show:['More','展开','Déplier','Ver más'],hide:['Less','收起','Replier','Ver menos'],
 all:['All','全部','Tout','Todo'],business:['Sales','销售','Vente','Ventas'],learning:['Teaching','教学','Enseignement','Enseñanza'],personal:['Everyday','日常','Quotidien','Día a día'],
 previous:['Previous','上一个','Précédent','Anterior'],next:['Next','下一个','Suivant','Siguiente'],close:['Close','关闭','Fermer','Cerrar'],
 album:['Postcards','沿途明信片','Cartes postales','Postales'],onMap:['Find on the map','在地图上查看','Voir sur la carte','Ver en el mapa'],
 rome:['Rome, Italy','意大利 · 罗马','Rome, Italie','Roma, Italia'],replay:['Replay intro','重播开场','Revoir l’intro','Repetir intro'],
};
const tr=a=>a[Math.max(0,langs.indexOf(root.lang))],t=key=>tr(words[key]);
const label=key=>'<span data-bd-label="'+key+'"></span>',button=(key,shape,cls='')=>'<button type="button" class="bd-btn '+cls+'" data-bd-title="'+key+'">'+icon(shape)+'</button>';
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
const nav=$('#nav'),hero=$('#hero'),left=$('.hero-left'),right=$('.hero-right');
const mark=$('.nav-logo');
mark.setAttribute('aria-label','Jiake Zhu');
mark.innerHTML='<img width="142" height="60" src="'+dir+'signed.svg" alt=""><i aria-hidden="true"></i>';
const language=$('.lang-switcher'),picker=make('div','bd-picker','<button type="button" aria-expanded="false" aria-controls="bd-languages" data-bd-title="language"><span></span>'+icon('down')+'</button>');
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
const vinyl=make('button','desk-record','<i aria-hidden="true">♫</i>');
vinyl.type='button';right.prepend(vinyl);
const dock=$('.music-dock'),play=make('button','bd-song','<span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><b>Sunflower</b>');
dock.prepend(play);onClick(play,()=>$('.music-toggle',dock).click());
$('.music-details',dock).innerHTML=icon('down');
onClick(vinyl,()=>play.click());
function tune(){
 play.setAttribute('aria-label',$('.music-toggle',dock).getAttribute('aria-label')+' · Sunflower');
 play.setAttribute('aria-pressed',dock.dataset.state==='playing');
 vinyl.setAttribute('aria-label',play.getAttribute('aria-label'));
 vinyl.title=play.getAttribute('aria-label');
 vinyl.setAttribute('aria-pressed',play.getAttribute('aria-pressed'));
}
new MutationObserver(tune).observe(dock,{attributes:true,attributeFilter:['data-state']});sync.push(tune);
const art=make('div','bd-bay');
function picture(key){
 return '<picture><source media="(max-width:740px)" srcset="'+dir+'m'+key+'.webp"><img class="bd-sky bd-'+key+'" src="'+dir+key+'.webp" alt="" fetchpriority="'+((root.dataset.theme==='light')===(key==='day')?'high':'low')+'"></picture>'
}
art.innerHTML=picture('day')+picture('night')+'<div class="bd-sea" aria-hidden="true">'+Array.from({length:24},(_,i)=>'<i style="left:'+((i*13)%29/29*100)+'%;top:'+((i*17)%31/31*100)+'%;animation-delay:-'+(i*.31)+'s"></i>').join('')+'</div>';
hero.prepend(art);
// The clock is also a second way to reach the skyline with a keyboard.
const stamp=`<svg class="postmark" viewBox="0 0 110 110" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">
 <defs>
   <path id="stamp-arc" d="M14.5 55a40.5 40.5 0 1 1 81 0"/>
   <path id="stamp-base" d="M9 55a46 46 0 0 0 92 0"/>
 </defs>
 <circle cx="55" cy="55" r="52" stroke-width="2.2"/><circle cx="55" cy="55" r="35" stroke-width="1.3"/>
 <g stroke="none" fill="currentColor" text-anchor="middle">
   <text font-size="12.4" letter-spacing="2.3"><textPath startOffset="50%" href="#stamp-arc">SHENZHEN</textPath></text>
   <text font-size="11.8" letter-spacing="2.4"><textPath startOffset="50%" href="#stamp-base">CHINA</textPath></text>
   <path d="m11 49 1.9 4.5 4.5 1.5-4.5 1.6L11 61l-1.6-4.4L5 55l4.4-1.5zm88 0 1.9 4.5 4.5 1.5-4.5 1.6L99 61l-1.6-4.4L93 55l4.4-1.5Z"/>
 </g>
 <path d="M23 42h64M24 67h62"/>
 <path d="M29 41v-4h6v-4h3v8m3 0v-9l5-3v12m4 0 1-7 2-6 2-6 2 6 2 6 1 7m4 0v-8l3-4 3 4v8m4 0v-6h4v6" stroke-width="1.4" stroke-linejoin="round"/>
 <path d="M31 74q5-3 10 0t10 0 10 0 10 0 8 0M38 80q4-2 9 0t10 0 10 0 5 0" stroke-width="1.6"/>
</svg>`;
const spot=make('button','bd-location',stamp+label('here')+'<time></time>');
spot.type='button';
art.append(spot);
sync.push(()=>{spot.title=t('city');spot.setAttribute('aria-description',t('city'))});
const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function tick(){
 const local=clock.format(new Date());
 const time=$('time',spot);
 if(time.dateTime===local)return;
 time.dateTime=time.textContent=local;
}
tick();setInterval(tick,10000);
const thumb='<span class="bd-thumb" aria-hidden="true"></span>';
const fallback=$('.btn-primary',left);
const deskButton=make('button','btn-primary');
deskButton.type='button';
deskButton.append(...fallback.childNodes);
fallback.replaceWith(deskButton);
langs.forEach((lang,i)=>{$('[data-lang='+lang+']',deskButton).textContent=['Visit my desk','去我的书桌','Mon bureau','Mi escritorio'][i]});
deskButton.insertAdjacentHTML('afterbegin',thumb);
$('svg',deskButton).outerHTML=icon('arrow');
const ribbon=make('nav','bd-ribbon'),clusters=$('#hero-subtitle-wrap');
sync.push(()=>{
 ribbon.setAttribute('aria-label',tr(['Profile and contact','经历与联系','Profil et contact','Perfil y contacto']));
 clusters.removeAttribute('aria-label');
});
hero.after(ribbon);ribbon.append(clusters,$('.hero-contact'));
all('.cycle-word',ribbon).forEach((el,i)=>{
 const link=make('a','bd-key');link.href=['#education','#about','#experience'][i];el.before(link);link.append(el);
 const arrow=make('span','jump-mark',icon('arrow'));
 arrow.setAttribute('aria-hidden','true');
 $('.cw-text',el).after(arrow);
});
all('.hero-socials a',ribbon).forEach(a=>a.setAttribute('aria-label',a.title||a.innerText));
const change=make('button','bd-change',thumb+label('leave')+icon('arrow'));
change.type='button';
const replay=$('#intro-replay');
$('.footer-sub').after(replay);
onClick(replay,()=>{if(scene!=='bay')goScene('bay');window.scrollTo({top:0,behavior:'instant'})});
const footer=$('.hero-footer');footer.prepend(change);
$('.hero-scroll',footer).hidden=true;
$('.hero-journal-link',left).hidden=true;
$('.hero-period',left).setAttribute('aria-hidden','true');
const hits={cat:'.dk-cat-hit',wave:'.dk-wave-hit',flower:'.dk-flower-hit',computer:null,city:null};
// Map the four object centers through the same crop as object-fit:cover.
function alignObjects(){
 const w=art.clientWidth,h=art.clientHeight,m=matchMedia('(max-width:740px)').matches;
 const aspect=m?940/1673:1838/856,aw=Math.max(w,h*aspect),ah=aw/aspect;
 const [u,v]=getComputedStyle($('.bd-day',art)).objectPosition.split(' ').map(v=>parseFloat(v)/100);
 // Position the miniature print relative to the original painted lid, including cover cropping.
 const screen=$('.press-lid',art);
 if(screen){
  const [x,y,sw,sh]=m?[.336,.805,.18,.075]:[.496,.609,.128,.181];
  Object.assign(screen.style,{left:x*aw+u*(w-aw)+'px',top:y*ah+v*(h-ah)+'px',width:sw*aw+'px',height:sh*ah+'px'});
 }
 const coords=m?{cat:[.565,.906],wave:[.78,.703],flower:[.263,.775],computer:[.425,.841],city:[.475,.73]}:{cat:[.64,.87],wave:[.823,.34],flower:[.45,.555],computer:[.559,.696],city:[.58,.494]};
 for(const [key,[x,y]]of Object.entries(coords)){
  const target=$('.bd-hit-'+key,art);if(!target)continue;
  target.style.left=(x*aw+u*(w-aw))+'px';target.style.top=(y*ah+v*(h-ah))+'px';
 }
}
new ResizeObserver(()=>requestAnimationFrame(alignObjects)).observe(art);
// Only the portrait shows the desk. The skyline is its own full-width scene.
let scene='bay',delayed,from;
function goScene(next,hit){
 clearTimeout(delayed);
 if(next!=='bay'&&scene==='bay')from=art.contains(document.activeElement)||left.contains(document.activeElement)?document.activeElement:spot;
 scene=next;
 const desk=next==='portrait',away=next!=='bay';
 left.inert=art.inert=away;footer.hidden=!away;right.inert=!desk;
 hero.classList.toggle('bd-at-desk',desk);
 hero.classList.toggle('bd-in-city',away);
 hero.dataset.view=scene;
 if(desk&&$('.hero-img-wrap.is-real')&&hit)$('.hero-real-toggle').click();
 if(desk&&hits[hit])delayed=setTimeout(()=>{if(scene==='portrait')$(hits[hit]).click()},reduced.matches?20:510);
 if(away&&hit)change.focus({preventScroll:true});
 if(!away&&from){if(change.matches(':focus-visible'))from.focus({preventScroll:true});from=null}
}
const showDesk=()=>goScene('portrait','computer');
onClick(deskButton,showDesk);
onClick(mark,()=>{if(scene!=='bay')goScene('bay')});
onClick(change,()=>goScene('bay'));
onClick(spot,()=>goScene('city','city'));
document.addEventListener('keydown',e=>{
 if(scene!=='bay'&&e.key==='Escape'&&!document.querySelector('dialog[open]')&&language.hidden)goScene('bay');
});
for(const key of Object.keys(hits)){
 const node=make('button','bd-hit bd-hit-'+key,'<i></i>'+label(key));
 if(key==='wave')node.insertAdjacentHTML('beforeend','<svg class="hi-ink" viewBox="0 0 125 73" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="125" height="73" fill="transparent" stroke="none"/><g transform="rotate(-12 45 25)"><path d="M13 31C32 14 39 4 33 4Q25 3 13 42M9 32Q24 24 48 22M38 41Q38 26 54 8Q61 3 57 12Q53 21 41 28M58 27Q48 50 70 30M63 18l1-1M80 10 73 29M70 36l-.4 1"/></g><path d="M68 49Q83 51 94 35C102 24 90 27 92 42Q94 54 116 61M108 51 118 61 104 64" stroke-width="1.8"/></svg>');
 node.type='button';onClick(node,key==='computer'?showDesk:()=>goScene(key==='city'?'city':'portrait',key));art.append(node)
}
function swipable(node,fn){
 let start;
 node.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
 node.addEventListener('touchend',e=>{if(!start)return;const end=e.changedTouches[0],dx=end.clientX-start.clientX;
 if(Math.abs(dx)>53&&Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.35)fn(dx<0?1:-1);start=null},{passive:true});
 node.addEventListener('touchcancel',()=>{start=null});
}

swipable(right,dir=>{if(dir<0&&scene==='portrait')goScene('bay')});
const requested=params.get('scene')==='desk'?'portrait':params.get('scene');
// A desk visit starts with an interaction. Legacy links to specific projects still resolve below.
if(requested==='portrait'&&!params.has('project')){
 const homeURL=new URL(location.href);
 homeURL.searchParams.delete('scene');
 history.replaceState(history.state,'',homeURL);
}
goScene(requested==='city'?'city':'bay');

const projects=[
 {
  "name": "Sales Buddy",
  "cat": "business",
  "cover": "sales.svg",
  "caption": [
   "From meeting notes to the next follow-up.",
   "把拜访记录整理成待办",
   "Des notes de réunion à la prochaine relance.",
   "De las notas de reunión al seguimiento."
  ]
 },
 {
  "name": "Media Outpost",
  "cat": "business",
  "cover": "outpost.svg",
  "caption": [
   "Follow overseas media markets back to the source.",
   "追踪海外传媒动态与来源",
   "Remonter à la source de l’actualité des médias.",
   "Noticias internacionales de medios en su fuente."
  ]
 },
 {
  "name": "Language House",
  "cat": "learning",
  "cover": "language-house.webp",
  "caption": [
   "Pick up where the last class left off.",
   "跟进每个学生的学习进度",
   "Reprendre le fil du dernier cours.",
   "Retoma la clase donde la dejaste."
  ]
 },
 {
  "name": "Lessonfold",
  "cat": "learning",
  "cover": "lessonfold.webp",
  "caption": [
   "One lesson, two sets of handouts.",
   "一堂课，两版师生讲义",
   "Un cours, deux versions du support.",
   "Una clase, dos versiones del material."
  ]
 },
 {
  "name": "LingoVibe",
  "cat": "personal",
  "cover": "lingovibe.webp",
  "caption": [
   "How does that sound in three languages?",
   "对照英法西三语的语气",
   "Quel ton prend la phrase en trois langues ?",
   "¿Cómo suena la misma frase en tres idiomas?"
  ]
 },
 {
  "name": "Jiake Orbit",
  "cat": "personal",
  "cover": "jiake-orbit.webp",
  "caption": [
   "A little planet that grows with each habit.",
   "用习惯打卡养一颗星球",
   "Une planète qui grandit au fil des habitudes.",
   "Un planeta que crece con cada hábito."
  ]
 }
],
cards=[
 [
  "xianxiang",
  [
   "Xianxiang, Ningbo",
   "宁波 · 咸祥",
   "Xianxiang, Ningbo",
   "Xianxiang, Ningbo"
  ],
  [
   "This is where I grew up. From above, the ponds along Xiangshan Bay look like a box of watercolours.",
   "这里是我长大的地方。从空中看，象山港边一方一方的养殖塘，像一盒摊开的水彩。",
   "C’est ici que j’ai grandi. Vus du ciel, les bassins de la baie de Xiangshan ressemblent à une boîte d’aquarelles.",
   "Aquí crecí. Desde arriba, los estanques de la bahía de Xiangshan parecen una caja de acuarelas."
  ]
 ],
 [
  "swiss",
  [
   "Switzerland",
   "瑞士",
   "Suisse",
   "Suiza"
  ],
  [
   "Between the snow and its reflection, one last strip of gold.",
   "雪山和倒影之间，还留着最后一线金色。",
   "Entre la neige et son reflet, un dernier filet d’or.",
   "Entre la nieve y su reflejo, una última franja de oro."
  ]
 ],
 [
  "budapest",
  [
   "Budapest",
   "布达佩斯",
   "Budapest",
   "Budapest"
  ],
  [
   "The lights of Parliament hold still. A yellow tram slips through the frame.",
   "议会大厦的灯静静亮着。一辆黄色电车从画面里驶过。",
   "Le Parlement scintille, immobile. Un tram jaune traverse le cadre.",
   "Las luces del Parlamento siguen quietas. Un tranvía amarillo cruza la imagen."
  ]
 ],
 [
  "norway",
  [
   "Norway",
   "挪威",
   "Norvège",
   "Noruega"
  ],
  [
   "A small silhouette beneath a sweep of green light.",
   "一整片绿色的夜空下，站着一个很小的人。",
   "Une petite silhouette sous un grand ruban de lumière verte.",
   "Una silueta diminuta bajo una cortina de luz verde."
  ]
 ]
];
/* Keep the original writing, counters, timeline and links live in both layouts. */
const about=$('#about .about-grid');
const portrait=make('figure','bd-rome','<img src="'+dir+'rome.webp" width="1082" height="914" loading="lazy" alt="Jiake Zhu"><figcaption>'+label('rome')+'<em>Always Day One.</em></figcaption>');
about.prepend(portrait);
const notes=all('#about .about-text > div[data-lang] > p');
notes.forEach((p,i)=>{
 const s=$('strong',p);if(!s)return;
 const wrap=make('details','bd-bio'),summary=make('summary','',s.textContent.replace(/[。.]$/,'')+icon('plus'));
 s.remove();p.before(wrap);wrap.append(summary,p);wrap.open=i%3===0;
 wrap.addEventListener('toggle',()=>{
  if(wrap.open)all('details',wrap.parentElement).filter(d=>d!==wrap).forEach(d=>d.open=false);
 });
});
const items=all('.tl-item');
items.forEach((el,i)=>{
 const head=$('.tl-head',el),btn=make('button','bd-toggle',icon('plus'));
 head.append(btn);
 const desc=make('div','bd-detail');
 while(head.nextSibling)desc.append(head.nextSibling);el.append(desc);
 desc.id='bd-career-'+i;btn.setAttribute('aria-controls',desc.id);
 function expand(open){
  btn.setAttribute('aria-expanded',open);btn.dataset.bdTitle=open?'hide':'show';btn.title=t(btn.dataset.bdTitle);btn.setAttribute('aria-label',btn.title);desc.hidden=!open;
 }
 onClick(head,e=>{if(!e.target.closest('a'))expand(desc.hidden)});
 expand(i===0);
});
const work=$('#projects'),index=$('.work-index'),groups=all('.work-group',work);
const list=make('div','bd-gallery');
const controls=make('div','bd-tools','<div class="bd-filters">'+['all','business','learning','personal'].map(k=>'<button type="button" data-choice="'+k+'">'+label(k)+'</button>').join('')+'</div><div class="bd-modes">'+button('gallery','tiles')+button('list','rows')+'</div>');
const workTitle=$('#work-portfolio-title');
langs.forEach((lang,i)=>{$('[data-lang='+lang+']',workTitle).textContent=['Selected work','我的作品','Mes projets','Mis proyectos'][i]});
$('.work-intro-side',work).before(controls);
index.before(list);
const dialog=make('dialog','bd-modal','<div class="bd-wall"><div class="bd-bar"><strong></strong><span></span>'+button('previous','arrow','bd-prev')+button('next','arrow','bd-next')+button('close','close','bd-dismiss')+'</div><div class="bd-case"></div></div>');
dialog.setAttribute('aria-labelledby','bd-case-name');$('.bd-bar strong',dialog).id='bd-case-name';
work.append(dialog);
const cardsRoot=$('.bd-case',dialog),modes=all('.bd-modes button'),filters=all('.bd-filters button');
let selected='all',full=false,current=0,view=[],origin;
projects.forEach((p,i)=>{
 const slug=p.name.toLowerCase().replaceAll(' ','-');
 p.node=$('#project-'+slug);p.holder=document.createComment(slug);
 p.btn=make('button','bd-tile','<span class="bd-print"><img loading="lazy" alt="" width="960" height="600" src="'+dir+p.cover+'"></span><span class="bd-heading">'+p.name+icon('arrow')+'</span><span class="bd-desc"></span>');
 p.btn.dataset.projectKey=slug;p.btn.type='button';p.btn.setAttribute('aria-haspopup','dialog');list.append(p.btn);
 onClick(p.btn,()=>{origin=p.btn;renderCase(i)});
 sync.push(()=>{$('.bd-desc',p.btn).textContent=tr(p.caption)});
});
function showWorks(type,asList=false){
 full=asList;selected=type;view=[];
 projects.forEach((p,i)=>{p.btn.hidden=type!=='all'&&type!==p.cat;if(!p.btn.hidden)view.push(i)});
 groups.forEach(el=>el.hidden=!full);list.hidden=full;index.hidden=!full;
 controls.classList.toggle('bd-full',full);
 filters.forEach(el=>el.setAttribute('aria-pressed',el.dataset.choice===type));
 modes.forEach((el,i)=>el.setAttribute('aria-pressed',!!i===full));
}
filters.forEach(el=>onClick(el,()=>showWorks(el.dataset.choice)));
modes.forEach((el,i)=>onClick(el,()=>showWorks(selected,!!i)));
function projectHash(){if(/^#(work-|project-)/.test(location.hash))showWorks('all',true)}
showWorks('all');projectHash();
window.addEventListener('hashchange',projectHash);
function putBack(){
 const p=projects[current];if(p.holder.isConnected)p.holder.replaceWith(p.node);
}
function renderCase(i){
 putBack();current=i;
 const p=projects[i];p.node.replaceWith(p.holder);cardsRoot.append(p.node);
 $('.bd-bar strong',dialog).textContent=p.name;
 $('.bd-bar span',dialog).textContent='0'+(view.indexOf(i)+1)+' / 0'+view.length;
 if(!dialog.open){dialog.showModal();$('.bd-dismiss',dialog).focus({preventScroll:true})}
 dialog.scrollTop=0;
}
// Six short, looping poster illustrations. These are printed shapes, no embedded apps.
function printArtwork(i){
 const grid='<path d="M0 55H444M0 108H444M0 161H444M48 0V221M108 0V221M168 0V221M228 0V221M288 0V221M348 0V221M408 0V221" stroke="#c3e6de" opacity=".25" stroke-width="1.5"/>';
 const spark=(x,y,n)=>'<path d="M0 -17Q0 0 15 0Q0 0 0 17Q0 0 -15 0Q0 0 0 -17" transform="translate('+x+' '+y+') scale('+n+')" fill="#fff2bf"/>';
 const stars=Array.from({length:34},(_,j)=>'<circle cx="'+(j*153%444)+'" cy="'+(j*j*43%195)+'" r="'+(1+j%3*.55)+'" fill="#fff0b9" opacity=".7"/>').join('');
 const text=(x,y,msg,size,c)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="bold" font-size="'+size+'" fill="'+c+'">'+msg+'</text>';
 let art='';
 if(i===0){
  art=grid+
    '<g transform="translate(340 87)"><circle r="120" fill="#ffedc8"/><circle r="90" fill="#ed522d"/><circle r="59" fill="#ffedc8"/><circle r="28" fill="#ed522d"/><circle class="rings" r="25" stroke="#ffecb8" stroke-width="5" fill="none"/></g>'+
    '<g transform="rotate(-11 198 108)"><g class="jet"><path d="M8 49H82M0 95H137M38 118H98" stroke-width="6" stroke="#fff3b6"/>'+
    '<path d="M69 24L343 89 152 112Z" fill="#fff5d5"/><path d="M152 112L343 89 194 160Z" fill="#66c3e0"/>'+
    '<path d="M194 160L343 89 212 132Z" fill="#102650"/><path d="M343 89L212 132 288 176Z" fill="#ffcb6d"/></g></g>'+spark(42,51,.7);
 }else if(i===1){
  art='<g transform="translate(226 111) rotate(18)" stroke="#a6f1d0" stroke-width="2.3" fill="none"><circle r="116" fill="#023e4d"/>'+
    '<path d="M-116 0H116M-106 -47Q0 -22 106 -47M-106 47Q0 68 106 47M-74 -89Q0 -63 74 -89"/>'+
    '<ellipse rx="82" ry="116"/><ellipse rx="37" ry="116"/></g>'+
    '<path class="broadcast" d="M104 74C-90 252 526 87 352 25" fill="none" stroke="#f45634" stroke-width="11" stroke-linecap="round" pathLength="1"/>'+
    '<circle cx="337" cy="67" r="12" fill="#ffb352"/><g transform="translate(337 67)" fill="none" stroke="#fff1be" stroke-width="5"><circle class="rings" r="17"/><circle class="rings delay" r="17"/></g>'+
    spark(85,47,1)+spark(385,142,1);
 }else if(i===2){
  art='<g transform="rotate(-8 221 98)"><rect x="82" y="12" width="278" height="192" fill="#f25e37"/><rect x="91" y="18" width="278" height="192" fill="#ffdb8a"/>'+
    '<rect x="100" y="23" width="278" height="192" fill="#ffefce"/><path d="M102 50H378M102 137H378" stroke="#d47952" stroke-dasharray="4 4" stroke-width="2"/>'+
    [0,1,2].map(j=>'<g transform="translate('+(147+j*88)+' 93)"><circle r="29" fill="none" stroke="#163d49" stroke-dasharray="3.6 5" stroke-width="3"/><path class="checkmark" style="--delay:'+j*.55+'s" d="M-16 -4L-2 13 32 -19" stroke="'+(j===2?'#f45232':'#105365')+'" fill="none" stroke-width="10" pathLength="1"/></g>').join('')+
    '<path d="M124 154H342" stroke="#ef8c57" stroke-width="7"/></g><path d="M44 51V97M21 74H67M400 93V127M383 110H417" stroke="#ff8655" stroke-width="5"/>';
 }else if(i===3){
  art='<circle cx="221" cy="134" r="145" fill="#efa048"/><g transform="translate(0 2)">'+
   '<path d="M64 46Q159 27 222 67Q295 28 381 46L401 192H44Z" fill="#14394a"/>'+
   '<path d="M75 39Q162 20 222 60V187Q159 143 57 166ZM222 60Q293 23 372 38L390 166Q292 142 222 187Z" fill="#fff3cf"/>'+
   '<path d="M89 55Q148 44 205 72V148Q160 126 78 143Z" fill="#70bcb6"/>'+
   '<circle cx="150" cy="87" r="22" fill="#fff2c7" class="book-sun"/>'+
   '<path d="M78 143L114 92 146 121 181 94 205 117V148Q161 127 78 143Z" fill="#164358"/>'+
   '<path d="M242 80Q292 55 355 61M242 104Q298 80 356 85M242 129Q285 108 317 109" stroke="#153949" stroke-width="6" fill="none"/>'+
   '<path class="rule" d="M242 139Q284 119 318 120" fill="none" stroke="#f15228" stroke-width="5" pathLength="1"/>'+
   '<path d="M222 60V187" stroke="#d2a679" stroke-width="3"/><path d="M329 34V128L342 115 354 125 351 34Z" fill="#e24c2f"/></g>'+spark(49,69,.7)+spark(405,104,1);
 }else if(i===4){
  art='<g transform="rotate(-7 190 96)"><g class="talk"><path d="M46 38H194Q208 38 208 52V106H100L83 124V106H46Q32 106 32 92V52Q32 38 46 38" fill="#ffedc3"/>'+text(119,86,'Hello!',43,'#103982')+'</g></g>'+
   '<g transform="rotate(6 327 85)"><g class="talk two"><path d="M248 29H394Q410 29 410 45V98H377V118L356 98H232V45Q232 29 248 29" fill="#e65029"/>'+text(321,79,'Salut !',44,'#fff0cd')+'</g></g>'+
   '<g class="talk three"><path d="M152 99H298Q313 99 313 114V149Q313 166 298 166H224L201 183V166H152Q137 166 137 149V114Q137 99 152 99" fill="#fbd46c"/>'+text(225,147,'¡Hola!',42,'#9e3322')+'</g>';
 }else{
  art=stars+spark(75,112,1.1)+spark(359,52,.86)+spark(380,140,.52)+
    '<g transform="translate(227 103) rotate(-15)"><ellipse rx="167" ry="49" fill="none" stroke="#ffcd69" stroke-width="4"/>'+
    '<circle r="92" fill="#ee5c36"/><path d="M-82 -42Q5 -25 69 -61M-88 28Q20 55 91 8M-57 70Q4 80 67 59" fill="none" stroke="#913441" stroke-width="12"/>'+
    '<path d="M-167 0A167 49 0 0 0 167 0" fill="none" stroke="#ffcd69" stroke-width="7"/>'+
    '<g class="moon-dot"><circle cx="123" cy="0" r="14" fill="#e9f9dc"/><circle cx="125" cy="-5" r="5" fill="#91c5c5"/></g></g>';
 }
 const paint=['#175096','#239684','#10495a','#a3392b','#183e95','#132954'][i];
 return '<svg class="press-art" viewBox="0 0 444 190" preserveAspectRatio="none" aria-hidden="true"><rect width="444" height="190" fill="'+paint+'"/>'+art+'</svg>';
}
// The illustrated laptop carries the artwork. In the portrait the monitor also has a cover strip.
const monitor=$('.dk-screen'),frame=make('div','press-frame'),strip=make('div','press-list');
const lid=make('div','press-lid');
lid.setAttribute('aria-hidden','true');
art.prepend(lid);
let activePrint=0,printTimer,inViewport=false,manual=false;
monitor.before(frame);frame.append(monitor,strip);
monitor.type='button';monitor.setAttribute('aria-haspopup','dialog');
strip.setAttribute('role','group');
const covers=projects.map((p,i)=>{
 const item=make('button','press-option','<img src="'+dir+p.cover+'" alt="">');
 item.type='button';item.title=p.name;item.setAttribute('aria-label',p.name);
 onClick(item,()=>{manual=i!==activePrint||!manual;selectPrint(i)});
 strip.append(item);return item;
});
function namePrint(){
 const p=projects[activePrint];
 monitor.setAttribute('aria-label',p.name+' · '+tr(p.caption));
 monitor.title=p.name+' ↗';
 strip.setAttribute('aria-label',t('gallery'));
}
function drawPrint(){
 const p=projects[activePrint];
 const artwork=printArtwork(activePrint);
 if(scene==='portrait'){
  monitor.innerHTML=artwork+'<span class="press-name">'+p.name+icon('arrow')+'</span>';
  covers.forEach((el,i)=>el.setAttribute('aria-pressed',i===activePrint));
  namePrint();
 }else if(scene==='bay'){
  lid.innerHTML=artwork;
  $('svg',lid).setAttribute('preserveAspectRatio','xMidYMid slice');
 }
}
function timePrint(){
 clearTimeout(printTimer);
 const visible=inViewport&&!document.hidden&&scene!=='city'&&!dialog.open&&!root.classList.contains('intro-playing')&&(scene!=='portrait'||!$('.hero-img-wrap').classList.contains('is-real'));
 const hovering=matchMedia('(hover:hover)').matches&&frame.matches(':hover');
 const auto=visible&&!reduced.matches&&!(scene==='portrait'&&(manual||hovering||frame.querySelector(':focus-visible')));
 frame.classList.toggle('still',!visible||scene!=='portrait');
 if(auto)printTimer=setTimeout(()=>selectPrint(activePrint+1),4800);
}
function selectPrint(next){
 activePrint=(next+projects.length)%projects.length;
 drawPrint();timePrint();
}
function turnPrint(delta){
 manual=true;selectPrint(activePrint+delta);
 if(strip.contains(document.activeElement))covers[activePrint].focus({preventScroll:true});
}
onClick(monitor,()=>{
 showWorks('all');origin=monitor;renderCase(activePrint);timePrint();
});
arrows(frame,turnPrint);
swipable(frame,turnPrint);
frame.addEventListener('touchstart',e=>e.stopPropagation(),{passive:true});
frame.addEventListener('touchend',e=>e.stopPropagation(),{passive:true});
for(const ev of ['pointerenter','pointerleave','focusin','focusout'])frame.addEventListener(ev,()=>queueMicrotask(timePrint));
new MutationObserver(()=>{
 manual=false;drawPrint();timePrint()
}).observe(hero,{attributes:true,attributeFilter:['data-view']});
new MutationObserver(timePrint).observe($('.hero-img-wrap'),{attributes:true,attributeFilter:['class']});
new MutationObserver(timePrint).observe(dialog,{attributes:true,attributeFilter:['open']});
new IntersectionObserver(([entry])=>{inViewport=entry.isIntersecting;timePrint()}).observe(hero);
for(const ev of ['visibilitychange','jiake:introstart','jiake:introend'])document.addEventListener(ev,timePrint);
reduced.addEventListener('change',timePrint);
sync.push(namePrint);
selectPrint(0);alignObjects();
const camera=$('.hero-real-toggle');
camera.innerHTML='<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4"/></svg>';
$('.hero-badge').replaceChildren(camera);
const journal=$('.hero-now',right);
$('.work-card-content',projects.find(p=>p.name==='Lessonfold').node).append(journal);
journal.classList.add('ink-journal');
$('.hero-photo-motto').remove();
const cameraArt=camera.innerHTML;
const syncCamera=()=>{
 const photo=camera.getAttribute('aria-pressed')==='true';
 camera.title=camera.getAttribute('aria-label')||'Photo';
 camera.innerHTML=photo?'<svg width="22" height="22" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg>':cameraArt;
};
new MutationObserver(syncCamera).observe(camera,{attributes:true,attributeFilter:['aria-label','aria-pressed']});syncCamera();
// Old links to individual monitor slides now open the complete article.
const requestedProject=projects.findIndex(p=>p.btn.dataset.projectKey===params.get('project'));
if(requestedProject>=0&&requested==='portrait'&&!location.hash){
 const openLinkedCase=()=>{
  showWorks('all');origin=projects[requestedProject].btn;
  window.scrollTo({top:scrollY+work.getBoundingClientRect().top-nav.getBoundingClientRect().bottom,behavior:'instant'});
  renderCase(requestedProject);
 };
 if(root.classList.contains('intro-playing'))document.addEventListener('jiake:introend',openLinkedCase,{once:true});
 else requestAnimationFrame(openLinkedCase);
}
function stepCase(d){
 renderCase(view[(view.indexOf(current)+d+view.length)%view.length]);
}
onClick($('.bd-prev',dialog),()=>stepCase(-1));onClick($('.bd-next',dialog),()=>stepCase(1));
onClick($('.bd-dismiss',dialog),()=>dialog.close());
onClick(dialog,e=>{if(e.target===dialog)dialog.close()});
dialog.addEventListener('close',()=>{
 putBack();cardsRoot.replaceChildren();
 origin?.focus({preventScroll:true});origin=null;
});
function arrows(el,step){
 el.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}});
}
arrows(dialog,stepCase);swipable(cardsRoot,stepCase);
/* Keep all the original map controls. A postcard is a shortcut into the same map. */
const travel=$('#journey'),filtersPanel=$('.atlas-filter-panel');
const book=make('div','bd-book','<div class="bd-photo" tabindex="0"></div><div class="bd-paper"><div class="bd-top">'+label('album')+'<span></span></div><div class="bd-memory" aria-live="polite"><h3></h3><p></p></div><div class="bd-bottom">'+button('previous','arrow','bd-prev')+button('next','arrow','bd-next')+'<button type="button" class="bd-locate">'+icon('map')+label('onMap')+'</button></div></div>');
filtersPanel.before(book);
const places=['Xianxiang · Ningbo','Rigi','Budapest','Tromsø'];
const photos=cards.map(([file],i)=>{
 const shot=make('img','bd-shot');shot.loading='lazy';shot.src=dir+file+'.webp';shot.alt='';$('.bd-photo').append(shot);return shot;
});
let slide=0;
function turn(step){
 slide=(slide+step+cards.length)%cards.length;
 const [,city,desc]=cards[slide];
 photos.forEach((el,i)=>{el.classList.toggle('bd-visible',i===slide);el.alt=i===slide?tr(city):''});
 $('.bd-top span:last-child',book).textContent='0'+(slide+1)+' / 04';
 $('.bd-memory h3',book).textContent=tr(city);$('.bd-memory p',book).textContent=tr(desc);
 $('.bd-photo',book).setAttribute('aria-label',t('album')+' · '+tr(city));
}
sync.push(()=>turn(0));
onClick($('.bd-prev',book),()=>turn(-1));onClick($('.bd-next',book),()=>turn(1));
arrows(book,turn);swipable(book,turn);
const locate=$('.bd-locate',book);
onClick(locate,()=>{
 filtersPanel.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
 const place=places[slide];let tries=0;
 const select=()=>{
  if(!window._refreshJourneyMaps||!$('.leaflet-container',travel)){if(++tries<50)setTimeout(select,100);return}
  const existing=all('[data-atlas-stop]',travel).find(el=>el.dataset.atlasStop===place);if(existing){existing.click();return}
  const target=make('button','');target.hidden=true;target.dataset.atlasStop=place;
  travel.append(target);target.click();target.remove();
 };
 select();
});
document.addEventListener('jiake:languagechange',translate);
translate();root.classList.add('bay-ready');
// The site's navigation observer writes --nav-height in its callback. Keep changes
// to the page flow in the next frame so WebKit never has to resize body mid-pass.
function syncOrigin(){
 const offset=nav.offsetHeight+'px';
 if(hero.style.getPropertyValue('--bd-offset')!==offset)hero.style.setProperty('--bd-offset',offset);
}
syncOrigin();
new ResizeObserver(()=>requestAnimationFrame(syncOrigin)).observe(nav);
})();
