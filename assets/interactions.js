(() => {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const progress = document.createElement('div');
  progress.className = 'scroll-progress'; progress.setAttribute('aria-hidden','true'); document.body.prepend(progress);
  const topLink = document.createElement('a');
  topLink.href='#hero';topLink.className='back-to-top';topLink.textContent='↑';topLink.setAttribute('aria-label','返回顶部 / Back to top');document.body.append(topLink);
  let scrollFrame = 0;
  function updateScroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1,scrollY/max) : 0})`;
    topLink.classList.toggle('is-visible',scrollY>600);
    scrollFrame=0;
  }
  window.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll);},{passive:true});
  window.addEventListener('resize',updateScroll);updateScroll();


  // Brief tactile feedback on buttons; pointer effects are desktop-only.
  document.querySelectorAll('.btn-primary,.journal-filter').forEach(el=>{
    el.addEventListener('pointerdown',e=>{
      if(motion.matches)return;
      const rect=el.getBoundingClientRect(),size=Math.max(rect.width,rect.height)*2;
      const wave=document.createElement('span');wave.className='tap-wave';wave.style.cssText=`width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px`;
      el.append(wave);wave.addEventListener('animationend',()=>wave.remove(),{once:true});
    });
  });
  document.querySelectorAll('.btn-primary').forEach(button=>{
    button.addEventListener('pointermove',e=>{if(motion.matches||!finePointer.matches)return;const r=button.getBoundingClientRect();button.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.08}px,${(e.clientY-r.top-r.height/2)*.08}px)`;});
    button.addEventListener('pointerleave',()=>button.style.transform='');
  });
  const counters=new Map([...document.querySelectorAll('.stat-num')].map(el=>[el,{final:Number(el.textContent.trim()),frame:0,timer:0}]));
  function restoreCounter(el){const data=counters.get(el);clearTimeout(data.timer);cancelAnimationFrame(data.frame);el.textContent=data.final;el.classList.remove('is-counting');}
  const counterObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    const el=entry.target,data=counters.get(el);restoreCounter(el);
    if(entry.intersectionRatio<.65||motion.matches||document.hidden||!Number.isFinite(data.final))return;
    el.textContent='0';el.classList.add('is-counting');let start;
    function count(time){
      if(motion.matches||document.hidden){restoreCounter(el);return;}
      start??=time;const fraction=Math.min(1,(time-start)/1200);
      el.textContent=Math.round(data.final*(1-Math.pow(1-fraction,2)));
      if(fraction<1)data.frame=requestAnimationFrame(count);else restoreCounter(el);
    }
    // Let the enclosing card become visible before its small numbers settle.
    data.timer=setTimeout(()=>{data.frame=requestAnimationFrame(count);},220);
  }),{threshold:.65});
  counters.forEach((_,el)=>counterObserver.observe(el));
  motion.addEventListener('change',()=>counters.forEach((_,el)=>restoreCounter(el)));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)counters.forEach((_,el)=>restoreCounter(el));});

  // Accessible existing life panels: keyboard opening and focus containment.
  document.querySelectorAll('.life-card[onclick]').forEach(card=>{
    card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-haspopup','dialog');
    card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}});
  });
  document.querySelectorAll('.life-modal').forEach(panel=>{panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label',panel.querySelector('.modal-title')?.textContent.trim()||'详情 / Details');});
  document.addEventListener('keydown',e=>{
    const panel=document.querySelector('.life-modal.open');if(!panel||e.key!=='Tab')return;
    const items=[...panel.querySelectorAll('button,a[href],input,textarea,[tabindex="0"]')].filter(el=>el.getClientRects().length);
    const first=items[0],last=items[items.length-1];
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  });

})();
