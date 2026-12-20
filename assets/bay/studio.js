// Local layers over the original home. The picture is still, the sea and air are drawn separately.
(()=>{
'use strict';
const $=s=>document.querySelector(s), root=document.documentElement;
const hero=$('#hero'),art=$('.bd-bay'),invite=$('#leave-a-note'),note=$('.guestbook-invite-link');
if(!art||!note)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const t=(...s)=>s[Math.max(0,['en','zh','fr','es'].indexOf(root.lang))];
art.insertAdjacentHTML('beforeend','<canvas class="bay-wind" aria-hidden="true"></canvas><div class="air-mail"><svg viewBox="0 0 350 110" aria-hidden="true" class="air-trail"><path d="M2 84C79 119 179 36 128 33C74 30 152 148 281 35" stroke="currentColor" stroke-linecap="round" stroke-dasharray="4 7" stroke-width="1.7" fill="none"/></svg><a class="paper-flight"><svg class="air-plane" aria-hidden="true" viewBox="0 0 76 59" fill="none" stroke-linejoin="round"><path fill="#ffeecc" stroke="#b44930" stroke-width="1.4" d="M3 19 73 4 28 50 23 32Z"/><path fill="#bb351c" d="m22 31 51-27-44 47z"/><path fill="#ff8755" d="M29 50 35 33 73 4Z"/><path fill="#ffe5b5" stroke="#c74322" stroke-width="1.2" d="m31 35 42-31-14 51z"/><path fill="#e75425" d="m3 19 70-15L23 31zM31 35 73 4 58 49Z"/><path d="M7 19 71 5 30 34" stroke="#fff7e7" stroke-width="1.5"/></svg><span></span></a></div>');
const mail=$('.air-mail'),plane=$('.paper-flight'),wind=$('.bay-wind'),ctx=wind.getContext('2d'),player=$('.music-dock');
invite.insertAdjacentHTML('afterbegin','<div class="mail-picture"><img alt="" src="assets/bay/letter.webp" loading="lazy"><i>Shenzhen Bay</i></div><div class="mail-words"><span class="mail-no"></span><h2></h2></div>');
$('.mail-words').append($('.guestbook-invite-copy'),note);
function translate(){
 plane.href=note.href;plane.querySelector('span').textContent=t('Write me a postcard','写张明信片','Écrire une carte','Escríbeme una postal');
 $('.mail-no').textContent=t('09 / NOTES','09 / 留言','09 / MESSAGES','09 / MENSAJES');
 $('.mail-words h2').textContent=t('A note for me','给我留句话','Un petit mot','Déjame una nota');
}
function gate(){mail.hidden=invite.hidden;plane.href=note.href}
gate();translate();
new MutationObserver(gate).observe(invite,{attributes:true,attributeFilter:['hidden']});
new MutationObserver(gate).observe(note,{attributes:true,attributeFilter:['href']});
document.addEventListener('jiake:languagechange',translate);
new MutationObserver(translate).observe(root,{attributes:true,attributeFilter:['lang']});
plane.addEventListener('click',e=>{
 if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduced.matches||e.defaultPrevented)return;
 e.preventDefault();if(plane.classList.contains('sent'))return;
 plane.classList.add('sent');setTimeout(()=>{plane.classList.remove('sent');location.assign(plane.href)},440);
});
let w=0,h=0,compact=false,last=0,visible=false,frame=0,elapsed=0,windX=0,windY=0,tx=0,ty=0,emitted=-500,previousBeat=-1,beat=0;
let ripples=[],sparks=[],phase=0;
const petals=Array.from({length:16},(_,i)=>({a:i*2.4,b:(i*7%17)/17,c:(i*13%19)/19}));
function size(){
 w=art.clientWidth;h=art.clientHeight;compact=w<=740;
 const d=Math.min(window.devicePixelRatio,1.6);
 wind.width=Math.round(w*d);wind.height=Math.round(h*d);
 ctx?.setTransform(d,0,0,d,0,0);
}
function drops(x,y,n,water){
 if(water)ripples.push({x,y,t:elapsed});
 for(let i=0;i<n;i++){
  const angle=Math.random()*Math.PI*2,v=12+Math.random()*47;
  sparks.push({x,y,dx:Math.cos(angle)*v,dy:Math.sin(angle)*v-26,r:2.2+Math.random()*6,life:.42+Math.random()*.67,t:elapsed,water});
 }
 if(sparks.length>95)sparks.splice(0,sparks.length-95);
}
function track(e){
 if(!visible||reduced.matches||art.inert)return;
 const box=art.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top,u=x/w,v=y/h;
 tx=(u-.5)*2;ty=(v-.5)*2;
 if(e.target.closest('button,a'))return;
 const water=compact?u<.58&&v>.77&&v<.88:u<.33&&v>.65&&v<.9;
 const press=e.type==='pointerdown';
 if(press||elapsed-emitted>(water?.137:.072)){
  if(water||press||v<.63)drops(x,y,press?16:water?5:1,water);emitted=elapsed;
 }
}
hero.addEventListener('pointermove',track,{passive:true});hero.addEventListener('pointerdown',track,{passive:true});
hero.addEventListener('pointerleave',()=>{tx=ty=0});
function star(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(x,y-r);
 for(let i=1;i<8;i++){const a=i*Math.PI/4,d=i%2?.22*r:r;ctx.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d)}
 ctx.closePath();ctx.fill()
}
function loop(now){
 frame=0;
 if(!visible||document.hidden||art.inert||reduced.matches||!ctx)return;
 if(now-last<28){frame=requestAnimationFrame(loop);return}
 const dt=Math.min(.05,(now-last)/1000);last=now;elapsed+=dt;
 const day=root.dataset.theme==='light',music=player.dataset.state==='playing',clock=music?$('.music-native')?.currentTime||0:0;
 windX+=(tx-windX)*.083;windY+=(ty-windY)*.083;
 phase+=dt*(music?1.48:1);
 const t=phase;
 const env=window.SUNFLOWER_ENVELOPE;
 const songBeat=Math.max(0,clock-(env?.offset||0))*(env?.bpm||90)/60;
 const tick=Math.floor(songBeat);
 const bass=env&&music?Math.max(0,'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'.indexOf(env.bass[Math.floor(clock*env.fps)])/63):0;
 if(music&&tick!==previousBeat){
  const x=w*(compact?.085:.055)+(tick%5)*w*.04,y=h*((compact?.819:.764)+Math.sin(tick*4)*.032);
  drops(x,y,5+Math.round(bass*7),true);beat=1;
 }
 previousBeat=music?tick:-1;beat=Math.max(0,beat-dt*2);
 if(!mail.matches(':hover,:focus-within')){
  mail.style.setProperty('--flight','translate3d('+((windX*13+Math.sin(t*.73)*15)*(compact?.57:1))+'px,'+((windY*9+Math.cos(t*1.28)*7)*(compact?.67:1))+'px,0) rotate('+(Math.sin(t*.99)*3+windY*3)+'deg)');
 }
 ctx.clearRect(0,0,w,h);
 // The head position follows the same cover crop as the illustration hotspots.
 if(music){
  const head=$('.bd-hit-wave');
  const originX=head.offsetLeft-(compact?.065:.045)*w, originY=head.offsetTop+.025*h;
  for(let i=0;i<3;i++){
   const a=((songBeat+i*1.23)%3.69)/3.69;
   const x=originX-a*w*(compact?.14:.077)+Math.sin(a*10+i)*7;
   const y=originY-a*h*(compact?.16:.215);
   ctx.save();ctx.translate(x,y);ctx.rotate(.25*Math.sin(t*2+i));ctx.globalAlpha=.93*Math.sin(a*Math.PI);
   ctx.font='bold '+Math.round((compact?17:23)+5*bass)+'px Georgia, serif';
   ctx.fillStyle=day?'#843416':'#ffdf90';ctx.shadowColor=day?'#fff6d5':'#fc8940';ctx.shadowBlur=5;
   ctx.fillText(i%2?'♫':'♪',0,0);ctx.restore();
  }
 }
 for(const p of petals){
  const xx=(p.b-t*(.018+p.c*.018)+100)%1;
  const x=w*xx+windX*41,y=h*(.05+(.84*(1-xx)+p.c)% .84)+Math.sin(t*1.4+p.a)*15+windY*13;
  if((!compact&&x<w*.375&&y<h*.59)||(compact&&y<h*.39))continue;
  ctx.globalAlpha=Math.min(1,Math.min(xx,1-xx)*9)*(.55+.25*Math.sin(p.a+t*1.6));
  if(day){
   ctx.beginPath();ctx.ellipse(x,y,2.5+4*p.c,1.25+Math.cos(p.a+t*4),-.56+Math.sin(t*1.9+p.a),0,Math.PI*2);
   ctx.fillStyle=p.c>.7?'#fffde6':p.c<.35?'#ef8136':'#ffd75b';ctx.fill();
  }else star(x,y,2+p.c*4+beat*2,'#fff1be');
 }
 ripples=ripples.filter(r=>elapsed-r.t<1.55);
 for(const r of ripples){
  const a=(elapsed-r.t)/1.55;
  ctx.strokeStyle=day?'#fffce7':'#8af4ff';ctx.lineWidth=1.7;ctx.globalAlpha=.94*(1-a);
  for(const factor of [1,.67]){
   const radius=(5+Math.sqrt(a)*(compact?34:69))*factor;
   ctx.beginPath();ctx.ellipse(r.x,r.y,radius,radius*.235,0,0,Math.PI*2);ctx.stroke()
  }
 }
 sparks=sparks.filter(s=>elapsed-s.t<s.life);
 for(const s of sparks){
  const a=(elapsed-s.t)/s.life;
  ctx.globalAlpha=(1-a)*.95;star(s.x+s.dx*a,s.y+s.dy*a+a*a*28,s.r*(1-a*.64),s.water?'#fffcec':day?'#ed7935':'#ffe6a1')
 }
 ctx.globalAlpha=1;frame=requestAnimationFrame(loop);
}
function wake(){
 cancelAnimationFrame(frame);frame=0;
 if(!visible||document.hidden||art.inert||reduced.matches){ctx?.clearRect(0,0,w,h);return}
 last=performance.now();frame=requestAnimationFrame(loop);
}
new ResizeObserver(size).observe(art);size();
new IntersectionObserver(([e])=>{visible=e.isIntersecting;art.classList.toggle('asleep',!visible);wake()}).observe(hero);
new MutationObserver(wake).observe(art,{attributes:true,attributeFilter:['inert']});
reduced.addEventListener('change',wake);document.addEventListener('visibilitychange',wake);
const title=$('.hero-name');
title.addEventListener('pointerenter',()=>{
 if(reduced.matches||art.inert)return;
 const start=title.getBoundingClientRect(),box=art.getBoundingClientRect();
 drops(start.right-box.left-12,start.bottom-box.top-34,15,false)
});
for(const el of document.querySelectorAll('#story>a,#leave-a-note,.hero-actions .btn-primary,.bd-change')){
 el.addEventListener('pointermove',e=>{
  if(reduced.matches||e.pointerType!=='mouse')return;
  const b=el.getBoundingClientRect();el.style.setProperty('--mx',((e.clientX-b.left)/b.width-.5).toFixed(2));el.style.setProperty('--my',((e.clientY-b.top)/b.height-.5).toFixed(2));
 });
 el.addEventListener('pointerleave',()=>{el.style.removeProperty('--mx');el.style.removeProperty('--my')})
}
})();
