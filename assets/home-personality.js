(() => {
  const names = { zh: 'Jiake Zhu', en: 'Jack Zhu', fr: 'Jake Zhu', es: 'Jacobo Zhu' };
  const copy = {
    zh: { title:'微信与公众号', close:'关闭', personal:'个人微信', id:'微信号', account:'公众号', search:'在微信搜索这个名称，关注我的写作。', read:'读公众号文章 ↗', copy:'复制', copyId:'复制微信号', copyAccount:'复制公众号名称', copied:'已复制', select:'请选中并复制', intro:'私信联系我，或读读我最近在想什么。' },
    en: { title:'WeChat & writing', close:'Close', personal:'Personal WeChat', id:'WeChat ID', account:'Official account', search:'Search this name in WeChat to follow my writing.', read:'Read my essays ↗', copy:'Copy', copyId:'Copy WeChat ID', copyAccount:'Copy account name', copied:'Copied', select:'Select and copy the text', intro:'Get in touch, or read what I have been thinking about.' },
    fr: { title:'WeChat & écriture', close:'Fermer', personal:'WeChat personnel', id:'Identifiant WeChat', account:'Compte officiel', search:'Recherchez ce nom sur WeChat pour suivre mes écrits.', read:'Lire mes articles ↗', copy:'Copier', copyId:'Copier l’identifiant WeChat', copyAccount:'Copier le nom du compte', copied:'Copié', select:'Sélectionnez et copiez le texte', intro:'Contactez-moi, ou découvrez mes réflexions du moment.' },
    es: { title:'WeChat y mis textos', close:'Cerrar', personal:'WeChat personal', id:'ID de WeChat', account:'Cuenta oficial', search:'Busca este nombre en WeChat para seguir mis textos.', read:'Leer mis artículos ↗', copy:'Copiar', copyId:'Copiar ID de WeChat', copyAccount:'Copiar nombre de la cuenta', copied:'Copiado', select:'Selecciona y copia el texto', intro:'Ponte en contacto o descubre mis últimas reflexiones.' }
  };
  let language = document.documentElement.lang;
  const lines = [...document.querySelectorAll('[data-hero-line]')];
  const roleBlock = document.querySelector('.hero-tagline');
  let active = 0, previous = -1, timer;
  function presentRole() {
    roleBlock.dataset.kind = lines[active].dataset.kind;
    roleBlock.dataset.tone = lines[active].dataset.tone;
  }
  const dialog = document.createElement('dialog');
  dialog.id = 'wechat-contact';
  dialog.className = 'contact-dialog';
  dialog.setAttribute('aria-labelledby', 'contact-title');
  dialog.innerHTML = `<div class="contact-dialog-top"><h2 id="contact-title" data-contact-text="title"></h2><button class="contact-close" type="button">×</button></div>
    <p class="contact-intro" data-contact-text="intro"></p>
    <section class="contact-card"><p class="contact-card-label" data-contact-text="personal"></p>
      <label><span data-contact-text="id"></span><input id="contact-wechat-id" type="text" value="Acoolcopper" readonly></label>
      <button class="contact-copy" type="button" data-copy-from="contact-wechat-id" data-copy-label="copyId"></button>
    </section>
    <section class="contact-card contact-account"><img src="images/web/6e20cca2315e-160.webp" width="68" height="68" alt="" loading="lazy"><div><p class="contact-card-label" data-contact-text="account"></p>
      <input id="contact-account-name" class="contact-account-input" type="text" value="小朱还在想" readonly aria-label="小朱还在想"><p class="contact-signature">Start small and cast wide</p></div>
      <p class="contact-search" data-contact-text="search"></p>
      <div class="contact-account-actions"><button class="contact-copy" type="button" data-copy-from="contact-account-name" data-copy-label="copyAccount"></button><a href="story/index.html#wechat" data-contact-text="read"></a></div>
    </section><p class="contact-copy-status" role="status" aria-live="polite"></p>`;
  document.body.append(dialog);
  let returnFocus;
  function localize() {
    const t = copy[language] || copy.en;
    dialog.querySelectorAll('[data-contact-text]').forEach(el => { el.textContent = t[el.dataset.contactText]; });
    dialog.querySelector('.contact-close').setAttribute('aria-label', t.close);
    dialog.querySelectorAll('.contact-copy').forEach(button => {
      button.textContent = t.copy;
      button.setAttribute('aria-label', t[button.dataset.copyLabel]);
    });
    const name = names[language] || names.en;
    document.querySelectorAll('[data-local-name]').forEach(el => {
      el.textContent = name;
    });
    document.querySelectorAll('a[href]').forEach(link => {
      const target = new URL(link.href);
      if(target.origin === location.origin && /\/(story|journal)\//.test(target.pathname)) {
        target.searchParams.set('lang',language);
        link.href=target.href;
      }
    });
    presentRole();
    document.title = name;
  }
  document.querySelectorAll('[data-open-wechat]').forEach(link => link.addEventListener('click', e => {
    e.preventDefault();
    returnFocus = link;
    dialog.querySelector('.contact-copy-status').textContent = '';
    dialog.showModal();
    document.documentElement.classList.add('contact-open');
  }));
  dialog.querySelector('.contact-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('contact-open');
    returnFocus?.focus({ preventScroll:true });
  });
  dialog.querySelectorAll('.contact-copy').forEach(button => button.addEventListener('click', async () => {
    const input = dialog.querySelector(`#${button.dataset.copyFrom}`);
    const t = copy[language] || copy.en;
    let copied = false;
    try { await navigator.clipboard.writeText(input.value); copied = true; }
    catch (_) { input.focus(); input.select(); try { copied = document.execCommand('copy'); } catch (_) {} }
    dialog.querySelector('.contact-copy-status').textContent = copied ? t.copied : t.select;
  }));
  document.addEventListener('jiake:languagechange', e => { language = e.detail.language; localize(); });
  localize();

  function displayLines() {
    lines.forEach((line, index) => {
      line.classList.toggle('is-active', index === active);
      line.classList.toggle('is-exiting', index === previous && index !== active);
      line.setAttribute('aria-hidden', String(index !== active));
    });
    presentRole();
  }
  function advance() {
    previous = active;
    active = (active + 1) % lines.length;
    displayLines();
  }
  const symbols = {
    cloud:'<path d="M8 24a6 6 0 0 1-1-12 9 9 0 0 1 17-.3A6.4 6.4 0 0 1 24 24Z"/><path d="m11 18 5-5 5 5m-5-5v10"/>',
    builder:'<path d="M4 6h24v20H4zM4 11h24m-19 5 4 3-4 3m8 0h5"/>',
    teacher:'<path d="M2 12 16 5l14 7-14 7zM7 15v8q9 6 18 0v-8M29 13v10"/>',
    language:'<path d="M17 20H9l-5 4V6h19v5M10 12h6"/><path d="M16 14h13v13l-4-3h-9z"/>',
    connector:'<circle cx="16" cy="16" r="13"/><ellipse cx="16" cy="16" rx="6" ry="13"/><path d="M4 12h24M4 20h24"/>',
    explorer:'<circle cx="16" cy="16" r="13"/><path d="m23 9-4 10-10 4 4-10zM13 13l6 6"/>',
    dayone:'<path d="M3 21h26M7 26h18M16 3v4M4 9l3 3M28 9l-3 3M8 21a8 8 0 0 1 16 0"/>',
    romantic:'<path d="M13 4Q14 16 24 17 14 18 13 29 12 18 2 17 12 16 13 4ZM25 3v9m-4-4h8"/>'
  };
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const roleWindow=roleBlock.querySelector('.hero-role-window');
  const next=document.createElement('button'),pause=document.createElement('button');
  next.type=pause.type='button';next.className='role-next';pause.className='role-pause';
  roleBlock.append(next,pause);
  lines.forEach(line=>{
    line.querySelector('.hero-role-icon').innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+symbols[line.dataset.tone]+'</svg>';
    for(const text of line.querySelectorAll('.il')){
      const parts=text.classList.contains('zh')&&!line.dataset.latin&&line.dataset.kind==='role'?[...text.textContent]:text.textContent.split(/(\s+)/);
      text.replaceChildren(...parts.map((part,i)=>{
        if(!part.trim())return document.createTextNode(part);
        const span=document.createElement('span');
        span.textContent=part;span.style.setProperty('--n',i);return span;
      }));
    }
  });
  let paused=reduced.matches,seen=false;
  function sizeRole(){
    const label=lines[active].querySelector('.il.'+language)||lines[active].querySelector('.il.show');
    const width=label.getBoundingClientRect().right-roleBlock.getBoundingClientRect().left;
    if(width>0)roleBlock.style.setProperty('--role-edge',Math.ceil(width)+'px');
  }
  // Only long translations need fitting. Measure once per layout, never during the transition.
  function fitRoles(){
    const space=roleWindow.clientWidth;
    if(!space)return;
    lines.forEach(line=>line.style.removeProperty('--role-fit'));
    const factors=lines.map(line=>{
      const label=line.querySelector('.il.'+language);
      if(!label||!label.offsetWidth)return 1;
      const icon=line.querySelector('.hero-role-icon');
      const natural=label.offsetWidth+icon.offsetWidth+parseFloat(getComputedStyle(line).columnGap);
      return Math.min(1,(space-28)/(natural+2));
    });
    lines.forEach((line,i)=>line.style.setProperty('--role-fit',factors[i]));
    sizeRole();
  }
  function labels(){
    const list={zh:['下一个身份','暂停轮播','继续轮播'],en:['Next role','Pause','Resume'],fr:['Rôle suivant','Pause','Reprendre'],es:['Siguiente rol','Pausar','Continuar']}[language]||[];
    next.setAttribute('aria-label',list[0]);pause.setAttribute('aria-label',list[paused?2:1]);
    pause.classList.toggle('paused',paused);
    sizeRole();
  }
  function runCycle(){
    clearInterval(timer);
    if(paused||!seen||document.hidden||document.documentElement.classList.contains('intro-playing')||roleBlock.closest('[inert]'))return;
    timer=setInterval(()=>{advance();sizeRole()},1800);
  }
  next.onclick=()=>{advance();sizeRole();runCycle()};
  pause.onclick=()=>{paused=!paused;labels();runCycle()};
  reduced.addEventListener('change',()=>{paused=reduced.matches;labels();runCycle()});
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;runCycle()}).observe(roleWindow);
  new ResizeObserver(fitRoles).observe(roleWindow);
  new MutationObserver(runCycle).observe(roleBlock.closest('.hero-left'),{attributes:true,attributeFilter:['inert']});
  document.fonts.ready.then(fitRoles);
  document.addEventListener('jiake:languagechange',()=>requestAnimationFrame(fitRoles));
  document.addEventListener('jiake:languagechange',labels);
  for(const e of ['visibilitychange','jiake:introstart','jiake:introend'])document.addEventListener(e,runCycle);
  displayLines();labels();runCycle();
})();
