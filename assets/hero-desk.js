/* A quiet coding desk: original typing arms, a head-only greeting and eyelid-only blink. */
(() => {
  const scene=document.querySelector('.desk-scene'),wrap=scene?.closest('.hero-img-wrap');
  if(!scene||!wrap)return;
  const root=document.documentElement,$=selector=>scene.querySelector(selector);
  const stage=$('.dk-stage'),room=$('.dk-room'),props=$('.dk-personal-props'),cat=$('.dk-cat'),greeting=$('.dk-wave');
  const motion=matchMedia('(prefers-reduced-motion: reduce)'),rig=window.HeroDeskMotion?.create(scene);
  const keyLights=[...scene.querySelectorAll('.dk-key-light')],base='images/web/desk/';
  const toggle=wrap.querySelector('.hero-real-toggle'),photo=wrap.querySelector('.hero-photo');
  const COPY={
    en:{hello:'Hi there! 👋',scene:'Jiake at his desk beside a ginger kitten',greet:'Say hello to Jiake',cat:'Let the cat blink',flower:'A little sunshine',photo:'Show the real photo',drawing:'Return to the illustration'},
    zh:{hello:'嗨，你好！👋',scene:'佳科和书桌旁的小猫',greet:'和佳科打个招呼',cat:'让小猫眨眨眼',flower:'一点阳光',photo:'看看真人照片',drawing:'回到桌面插画'},
    fr:{hello:'Coucou ! 👋',scene:'Jiake à son bureau avec son chat',greet:'Dire bonjour à Jiake',cat:'Faire cligner les yeux du chat',flower:'Un peu de soleil',photo:'Voir la vraie photo',drawing:'Revenir à l’illustration'},
    es:{hello:'¡Hola! 👋',scene:'Jiake en su escritorio con su gato',greet:'Saludar a Jiake',cat:'Hacer parpadear al gato',flower:'Un poco de sol',photo:'Ver la foto real',drawing:'Volver a la ilustración'}
  };
  // This layer sits behind the room's existing click targets at the 1024px art scale.
  const kitten=document.createElement('div');
  kitten.setAttribute('aria-hidden','true');
  kitten.className='desk-kitten';
  kitten.innerHTML='<img src="assets/bay/kitten.webp" alt="" width="840" height="560" draggable="false"><i class="kit-lid left"></i><i class="kit-lid right"></i>';
  stage.append(kitten);
  const cache=new Map();
  let activeTheme='night',themeTicket=0,nextKey=0,selectedAt=performance.now();
  let timer=0,visible=true,turned=false,turnTimer=0,blinkTimer=0,lightTimer=0,keyCount=0;
  let nextBlink=performance.now()+9000;
  const copy=()=>COPY[root.lang]||COPY.en;

  function preload(src){
    if(!cache.has(src))cache.set(src,window.JIAKE_HOME_MEDIA?window.JIAKE_HOME_MEDIA.load(src).then(value=>{if(!value)cache.delete(src);return value;}):new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(src);image.onerror=()=>{cache.delete(src);resolve(null);};image.src=src;}));
    return cache.get(src);
  }
  async function syncTheme(){
    const own=++themeTicket,theme=root.dataset.theme==='light'?'day':'night';
    if(theme===activeTheme&&cat.getAttribute('src')&&greeting.getAttribute('src')&&props?.dataset.ready)return;
    const backgrounds=preload(base+theme+'.webp');
    const details=Promise.all([preload(base+'cat-'+theme+'.webp?v=2'),preload(base+'wave-'+theme+'.webp?v=2'),preload(base+'personal-'+theme+'.webp')]);
    const background=await backgrounds;
    if(own!==themeTicket||!background)return;
    // The main illustration appears without waiting for cat, greeting, or prop textures.
    room.src=background;activeTheme=theme;scene.dataset.theme=theme;
    const [eyes,head,personal]=await details;
    if(own!==themeTicket)return;
    if(eyes&&head)await rig?.setSources({room:background,cat:eyes,wave:head});
    if(own!==themeTicket)return;
    room.src=background;if(props){props.hidden=!personal;if(personal){props.querySelectorAll('img').forEach(img=>img.src=personal);props.dataset.ready='true';}}if(eyes)cat.src=eyes;if(head)greeting.src=head;
    activeTheme=theme;scene.dataset.theme=theme;
    rig?.setState({theme,turned,blinking:scene.classList.contains('is-blinking')});
  }
  function labels(){
    const c=copy();scene.setAttribute('aria-label',c.scene);$('.dk-bubble').textContent=c.hello;
    $('.dk-wave-hit').setAttribute('aria-label',c.greet);$('.dk-cat-hit').setAttribute('aria-label',c.cat);$('.dk-flower-hit').setAttribute('aria-label',c.flower);
    toggle?.setAttribute('aria-label',wrap.classList.contains('is-real')?c.drawing:c.photo);
  }
  function setTurned(on,ms=0){
    clearTimeout(turnTimer);turned=on;rig?.setState({turned:on});
    if(!on)scene.classList.remove('is-turned');
    else syncTheme().then(async()=>{try{await greeting.decode();}catch{}if(turned&&greeting.naturalWidth)scene.classList.add('is-turned');});
    if(on&&ms)turnTimer=setTimeout(()=>setTurned(false),ms);
  }
  function sayHello(){setTurned(true,1200);}
  async function blink(){
    if(!kitten.querySelector('img').naturalWidth)return;
    clearTimeout(blinkTimer);scene.classList.add('is-blinking');
    blinkTimer=setTimeout(()=>{scene.classList.remove('is-blinking');},245);
  }
  function lightFlower(){
    clearTimeout(lightTimer);scene.classList.add('is-flower-lit');lightTimer=setTimeout(()=>scene.classList.remove('is-flower-lit'),900);
    document.dispatchEvent(new CustomEvent('verse:egg',{detail:{id:'sunflower'}}));
  }
  function tick(){
    const now=performance.now(),audio=document.querySelector('audio.music-native'),env=window.SUNFLOWER_ENVELOPE;
    const live=audio&&!audio.paused&&!audio.muted&&audio.volume>0&&audio.readyState>2;
    const beat=live?Math.max(0,audio.currentTime-(env?.offset||0))/(60/90):now/1000/(60/90);
    const typing=!turned&&(now-selectedAt)%4100<2300;
    rig?.setState({beat,typing});
    if(typing&&now>=nextKey){
      const key=rig?.press(now)??(keyCount++%4),light=keyLights[key];
      if(light){light.classList.remove('is-pressed');void light.getBoundingClientRect();light.classList.add('is-pressed');}
      nextKey=now+85+Math.random()*130;
    }
    if(now>nextBlink){blink();nextBlink=now+9000+Math.random()*6000;}
  }
  function wake(){
    clearInterval(timer);timer=0;const active=visible&&!scene.closest('.hero-right').inert&&!document.hidden&&!motion.matches&&!wrap.classList.contains('is-real')&&!root.classList.contains('intro-playing');
    scene.classList.toggle('is-active',active);rig?.setActive(active);if(active){selectedAt=performance.now();timer=setInterval(tick,70);}
  }
  new ResizeObserver(()=>stage.style.setProperty('--dk-scale',Math.max(scene.clientWidth,scene.clientHeight)/1024)).observe(scene);
  const hello=$('.dk-wave-hit');hello.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')sayHello();});hello.addEventListener('click',sayHello);hello.addEventListener('focus',()=>{if(hello.matches(':focus-visible'))sayHello();});
  $('.dk-cat-hit').addEventListener('click',blink);$('.dk-flower-hit').addEventListener('click',lightFlower);
  toggle?.addEventListener('click',async()=>{
    if(!wrap.classList.contains('is-real')&&photo?.dataset.src&&window.JIAKE_HOME_MEDIA){
      toggle.disabled=true;
      const loaded=await window.JIAKE_HOME_MEDIA.load(photo.dataset.src);
      toggle.disabled=false;
      if(!loaded)return;
      photo.src=loaded;delete photo.dataset.src;
    }else if(photo?.dataset.src){photo.srcset=photo.dataset.srcset||'';photo.src=photo.dataset.src;delete photo.dataset.src;}
    const real=wrap.classList.toggle('is-real');toggle.setAttribute('aria-pressed',String(real));photo?.setAttribute('aria-hidden',String(!real));scene.inert=real;setTurned(false);labels();wake();
  });
  new MutationObserver(records=>{if(records.some(record=>record.attributeName==='data-theme'))syncTheme();labels();}).observe(root,{attributes:true,attributeFilter:['lang','data-theme']});
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;wake();}).observe(scene);
  document.addEventListener('visibilitychange',wake);document.addEventListener('jiake:introstart',wake);document.addEventListener('jiake:introend',wake);motion.addEventListener('change',()=>{clearTimeout(blinkTimer);scene.classList.remove('is-blinking');rig?.setState({blinking:false,typing:false});wake();});
  new MutationObserver(wake).observe(scene.closest('.hero-right'),{attributes:true,attributeFilter:['inert']});
  labels();syncTheme();wake();
})();
