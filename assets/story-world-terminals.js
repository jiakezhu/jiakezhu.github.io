import { surface, text, box, shade, star, sans, cabinetMenu, detail, essayList, slotRects, menuBack, collection, detailBack, detailOpen, essayRect, essayReturn } from './story-machine-art.js?v=1';
import * as T from './vendor/three.module.min.js';

// The shop and its keyboard overlay share the same device layouts.
export async function createStoryTerminals({camera,canvas,objects,materials,deliver,onExit,onRead,onEffect,reduced}) {
  const projects=await fetch(new URL('./story-projects.json?v=5',import.meta.url)).then(r=>r.json());
  // The comic lives behind About me, not in the vending machine; its edition link comes from the Story cover.
  const comicHref=document.querySelector('#growth .story-cover')?.getAttribute('href') || './comic/index.html';
  const images=await Promise.all(projects.map(project=>new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>resolve(null);image.src=new URL(project.image,document.baseURI).href;})));
  const lang=()=>['zh','en','fr','es'].includes(document.documentElement.lang)?document.documentElement.lang:'en';
  const labels={zh:{back:'返回',open:'进入作品',about:'关于我',skills:'语言与工具',experience:'我的经历',read:'阅读成长漫画',essays:'小朱还在想'},en:{back:'Go Back',open:'Open Project',about:'About',skills:'Skills',experience:'Experience',read:'Read my illustrated story',essays:'WeChat essays'},fr:{back:'Retour',open:'Ouvrir',about:'À propos',skills:'Compétences',experience:'Parcours',read:'Lire mon récit illustré',essays:'Essais WeChat'},es:{back:'Volver',open:'Abrir',about:'Sobre mí',skills:'Habilidades',experience:'Trayectoria',read:'Leer mi historia ilustrada',essays:'Ensayos WeChat'}};
  const profile={
    zh:{about:['你好，我是朱佳科。','我在腾讯云做大客户经理，主要跟传媒 AIGC 和 AI Native 团队打交道。此前在字节跳动参与 AI 人才招募，也做过法语外贸、中法文化交流和中芬项目。\n\n本科读法语与跨境电商，硕士读国际商务，也在巴黎一大交流学习国际法。现在把语言、商业和技术连在一起，构建销售、语言学习与效率工具。Always Day One.'],skills:['语言，也是工具。','中文是母语。英语 IELTS 7.5，法语 DALF C1，西班牙语 A2–B1。\n\n我用 AI 构建销售、语言学习、教育和效率工具。你可以在旁边的售货机里试试我的六个项目。'],experience:['走过不同的行业。','腾讯云 · 大客户经理\n字节跳动 / TikTok · 全球人才招募\n成都法盟 · 中法文化交流\nMarket Union · 法语外贸\nMingle Advisors · 中芬项目\n\n宁波 → 杭州 → 成都 → 巴黎，故事还在继续。']},
    en:{about:["Hi, I’m Jiake.",'I manage key accounts at Tencent Cloud, mainly working with media AIGC and AI-native teams. Previously, I recruited AI talent at ByteDance and worked in French-speaking trade, Sino-French cultural exchange and Sino-Finnish projects.\n\nI studied French and Cross-border E-commerce, then International Business, and spent an exchange year studying International Law at Paris 1. Today I connect languages, business and technology by building AI tools. Always Day One.'],skills:['Languages & tools.','Chinese · Native\nEnglish · IELTS 7.5\nFrench · DALF C1\nSpanish · A2–B1\n\nI build AI tools for sales, language learning, education and daily life. Explore six of them in the vending machine.'],experience:['Across industries.','Tencent Cloud · Key Accounts\nByteDance / TikTok · Global Talent Acquisition\nAlliance Française · Cultural exchange\nMarket Union · French-speaking export sales\nMingle Advisors · Sino-Finnish projects\n\nNingbo → Hangzhou → Chengdu → Paris.']},
    fr:{about:['Bonjour, moi c’est Jiake.','Je suis responsable grands comptes chez Tencent Cloud, auprès d’équipes médias AIGC et de start-up spécialisées en IA. Mon parcours passe aussi par le recrutement de talents IA chez ByteDance, le commerce francophone et les échanges sino-français et sino-finlandais.\n\nJ’ai étudié le français, le commerce électronique transfrontalier et le commerce international, puis le droit international en échange à Paris 1. Aujourd’hui, je relie langues, business et technologie pour créer des outils IA. Always Day One.'],skills:['Langues & outils.','Chinois · Langue maternelle\nAnglais · IELTS 7.5\nFrançais · DALF C1\nEspagnol · A2–B1\n\nJe crée des outils IA pour la vente, l’apprentissage des langues, l’éducation et la vie quotidienne. Six projets sont dans le distributeur.'],experience:['Un parcours pluriel.','Tencent Cloud · Grands comptes\nByteDance / TikTok · Recrutement international\nAlliance Française · Échanges culturels\nMarket Union · Commerce francophone\nMingle Advisors · Projets sino-finlandais\n\nNingbo → Hangzhou → Chengdu → Paris.']},
    es:{about:['Hola, soy Jiake.','Gestiono grandes cuentas en Tencent Cloud, sobre todo de equipos de medios AIGC y startups nativas de IA. Antes participé en la contratación de talento de IA en ByteDance y trabajé en comercio francófono e intercambios sino-franceses y sino-finlandeses.\n\nEstudié francés, comercio electrónico transfronterizo y negocios internacionales, además de Derecho Internacional en un intercambio en París 1. Hoy conecto idiomas, negocio y tecnología para crear herramientas de IA. Always Day One.'],skills:['Idiomas y herramientas.','Chino · Lengua materna\nInglés · IELTS 7.5\nFrancés · DALF C1\nEspañol · A2–B1\n\nCreo herramientas de IA para ventas, idiomas, educación y vida cotidiana. Seis proyectos están en la máquina expendedora.'],experience:['Entre industrias.','Tencent Cloud · Grandes cuentas\nByteDance / TikTok · Talento internacional\nAlliance Française · Intercambio cultural\nMarket Union · Comercio francófono\nMingle Advisors · Proyectos sino-finlandeses\n\nNingbo → Hangzhou → Chengdu → París.']}
  };
  // Use the same geometry for the artwork and the transparent interactive controls.
  const socialRect=i=>[.063+i*.064,.859,.056,.095];
  const profileNav=i=>[.32+i*.214,.032,.207,.1];
  const profileBack=[.034,.032,.184,.1],comicRect=[.076,.75,.65,.09];
  const socialLinks=['https://x.com/jkzhusolo','https://www.linkedin.com/in/Jack-zhujiake-career/','https://github.com/jiakezhu',null,'mailto:zjksolo@foxmail.com'];
  const socialIcons=[
    new Path2D('M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.748l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z'),
    new Path2D('M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM6 4a2 2 0 1 1-4 0 2 2 0 0 1 4 0z'),
    new Path2D('M12 .297C5.37.297 0 5.67 0 12.297c0 5.303 3.438 9.8 8.205 11.387.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.387-1.333-1.756-1.333-1.756-1.09-.745.083-.729.083-.729 1.205.085 1.84 1.237 1.84 1.237 1.07 1.834 2.809 1.305 3.495.998.108-.776.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.931 0-1.31.465-2.381 1.235-3.221-.135-.303-.54-1.524.105-3.176 0 0 1.005-.322 3.3 1.23a11.495 11.495 0 0 1 3.003-.405c1.02.005 2.047.138 3.003.405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.874.12 3.176.765.84 1.23 1.911 1.23 3.221 0 4.61-2.805 5.625-5.475 5.921.435.375.81 1.096.81 2.221 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12z')
  ];
  function drawSocialIcon(ctx,index) {
    const [x,y,w,h]=socialRect(index),size=39;
    ctx.save();ctx.translate((x+w/2)*1536-size/2,(y+h/2)*945-size/2);ctx.scale(size/24,size/24);
    ctx.fillStyle='#f7faf9';ctx.strokeStyle='#f7faf9';ctx.lineJoin='round';ctx.lineCap='round';
    if(index<3)ctx.fill(socialIcons[index]);
    else if(index===3){
      // Two speech bubbles remain distinct at the size used on the 3D screen.
      ctx.beginPath();ctx.ellipse(9.3,9.5,8.3,6.8,0,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(3.3,14);ctx.lineTo(2.7,17.3);ctx.lineTo(7.2,15);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#101010';ctx.lineWidth=1.1;ctx.beginPath();ctx.ellipse(15.8,15,7.1,5.9,0,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(19.7,19.1);ctx.lineTo(21.1,21.7);ctx.lineTo(16.7,20.6);ctx.closePath();ctx.fill();
      ctx.fillStyle='#101010';for(const [cx,cy] of [[6.4,8.5],[11.3,8.5],[13.5,14.2],[17.9,14.2]]){ctx.beginPath();ctx.arc(cx,cy,.85,0,Math.PI*2);ctx.fill();}
    }else{
      ctx.lineWidth=1.9;ctx.stroke(new Path2D('M3 5h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm-.5 1 9.5 7 9.5-7'));
    }
    ctx.restore();
  }
  const overlay=document.createElement('div');overlay.className='world-terminal-overlay';overlay.hidden=true;overlay.setAttribute('aria-label','Interactive device');document.querySelector('.world-stage').append(overlay);
  let device=null,page=null,buttons=[],transitions=[],selected=0,contentDirty=false;
  const textureCache=new Map(),savedImages={};
  for(const name of ['vendingMachineScreen','bigScreen','arcadeScreen'])savedImages[name]=materials[name].uniforms.imageA.value;
  const font=(ctx,size,weight=400)=>{ctx.font=`${weight} ${size}px Nunito,"Jiake Rounded","PingFang SC",sans-serif`;};
  function wrapped(ctx,text,x,y,width,lineHeight,maxLines=30,paint=true) {
    const segments=String(text).split('\n'),lines=[];
    for(const paragraph of segments){if(!paragraph){lines.push('');continue;}const parts=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(lang(),{granularity:'word'}).segment(paragraph)].map(part=>part.segment):(paragraph.match(/[A-Za-z0-9]+|\s+|./gu)||[]);let line='';for(const part of parts){if(line&&ctx.measureText(line+part).width>width){lines.push(line.trimEnd());line=part.trimStart();}else line+=part;}if(line)lines.push(line);}
    if(!paint)return lines.length;
    const visible=lines.slice(0,maxLines);if(lines.length>maxLines)visible[visible.length-1]=visible.at(-1).replace(/.{0,3}$/,'…');visible.forEach((line,i)=>ctx.fillText(line,x,y+i*lineHeight));return visible.length;
  }
  const cardRects=projects.map((project,i)=>({project,rect:slotRects[i]}));
  const copy=()=>({...labels[lang()],collection:({en:'Journal',zh:'项目与日常',fr:'Journal',es:'Diario'})[lang()]});
  function aboutCanvas(tab='about') {
    const ctx=surface(1536,945),content=profile[lang()][tab],l=labels[lang()];
    box(ctx,0,0,1536,945,shade(ctx,0,945,'#192b49','#102137','#10152f'));
    for(let i=0;i<945;i+=7)box(ctx,0,i,1536,1.2,'#03092430');
    const nav=(rect,label,active)=>{
      const [u,v,w,h]=rect;
      if(active)box(ctx,u*1536,v*945,w*1536,h*945,'#ffcd92',47);
      text(ctx,label,(u+w*.5)*1536,(v+h*.5)*945,sans(39),active?'#18243a':'#c5dedf',w*1536-22);
    };
    nav(profileBack,'← '+l.back,false);
    ['about','skills','experience'].forEach((id,i)=>nav(profileNav(i),l[id],id===tab));
    box(ctx,76,153,1384,2,'#96cfce6b');
    star(ctx,1324,246,39,'#ffb876');star(ctx,1384,224,20,'#a5ebdf');
    text(ctx,content[0],124,256,sans(75,900),'#ffedc3',1130,'left');
    ctx.fillStyle='#deeeed';
    let bodySize=41,leading,limit;
    while(bodySize>=26){
      font(ctx,bodySize,500);leading=Math.ceil(bodySize*1.29);limit=Math.floor(353/leading)+1;
      if(wrapped(ctx,content[1],126,356,1250,leading,100,false)<=limit)break;
      bodySize--;
    }
    wrapped(ctx,content[1],126,356,1250,leading,limit);
    if(tab==='experience')text(ctx,l.read+' ↗',126,751,sans(36),'#93e4dd',970,'left');
    box(ctx,76,797,1384,2,'#96cfce6b');
    for(let i=0;i<socialLinks.length;i++)drawSocialIcon(ctx,i);
    text(ctx,'Jiake Zhu',1406,861,'italic bold 54px Georgia,serif','#ffcd92',410,'right');
    return ctx.canvas;
  }
  function texture(key,draw){if(!textureCache.has(key)){const tx=new T.CanvasTexture(draw());tx.flipY=false;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;textureCache.set(key,tx);}return textureCache.get(key);}
  function display(name,key,draw) {contentDirty=true;const material=materials[name],next=texture(lang()+key,draw);transitions=transitions.filter(t=>t.material!==material);if(reduced.matches){material.uniforms.imageA.value=next;material.uniforms.imageB.value=next;material.uniforms.progress.value=0;}else{material.uniforms.imageB.value=next;material.uniforms.progress.value=0;transitions.push({material,start:performance.now()});}}
  function setButtons(items,description='') {
    buttons=items;overlay.replaceChildren();if(description){const text=document.createElement('p');text.className='world-device-transcript';text.textContent=description;overlay.append(text);}
    for(const item of items){const el=document.createElement(item.href?'a':'button');if(item.href){el.href=item.href;el.target='_blank';el.rel='noopener';}else el.type='button';el.className='world-device-hit';el.setAttribute('aria-label',item.label);if(item.title)el.title=item.title;el.textContent=item.label;el.dataset.terminalAction=item.action||item.label;if(item.project)el.dataset.projectId=item.project;
      Object.assign(el.style,{left:item.rect[0]*100+'%',top:item.rect[1]*100+'%',width:item.rect[2]*100+'%',height:item.rect[3]*100+'%'});
      el.addEventListener('pointerenter',()=>onEffect?.('click'));el.addEventListener('click',event=>{if(!item.href)event.preventDefault();onEffect?.('bloop');item.run?.();});overlay.append(el);}
  }
  const localizedHref=href=>{const url=new URL(href,document.baseURI);if(url.origin===location.origin)url.searchParams.set('lang',lang());return url.href;};
  // The physical screen stays intact; a text view makes the same profile readable on a phone.
  const profileReaderCopy={
    zh:{read:'阅读简介',close:'返回小店屏幕',name:'朱佳科',socials:'联系方式与公众号',wechat:'公众号 · 小朱还在想',email:'邮件'},
    en:{read:'Read profile',close:'Back to the screen',name:'Jiake Zhu',socials:'Contact and writing',wechat:'WeChat essays',email:'Email'},
    fr:{read:'Lire le profil',close:'Retour à l’écran',name:'Jiake Zhu',socials:'Contact et écrits',wechat:'Essais WeChat',email:'E-mail'},
    es:{read:'Leer perfil',close:'Volver a la pantalla',name:'Jiake Zhu',socials:'Contacto y escritura',wechat:'Ensayos WeChat',email:'Correo'}
  };
  const profileOpen=document.createElement('button');profileOpen.type='button';profileOpen.className='world-profile-open';profileOpen.hidden=true;
  profileOpen.setAttribute('aria-haspopup','dialog');profileOpen.setAttribute('aria-controls','world-profile-reader');document.body.append(profileOpen);
  const profileReader=document.createElement('dialog');profileReader.id='world-profile-reader';profileReader.className='world-profile-reader';profileReader.setAttribute('aria-labelledby','world-profile-title');
  const profileHeader=document.createElement('header'),profileName=document.createElement('p'),profileClose=document.createElement('button');profileClose.type='button';profileClose.textContent='×';
  profileHeader.append(profileName,profileClose);
  const profileTabs=document.createElement('nav');profileTabs.className='world-profile-tabs';
  const profileTitle=document.createElement('h2');profileTitle.id='world-profile-title';
  const profileBody=document.createElement('div');profileBody.className='world-profile-body';
  const profileComic=document.createElement('a');profileComic.className='world-profile-comic';
  const profileSocials=document.createElement('nav');profileSocials.className='world-profile-socials';
  const profileSocialItems=socialLinks.map((href,i)=>{
    const el=document.createElement(href?'a':'button');
    if(href){el.href=href;el.target='_blank';el.rel='noopener';}else{el.type='button';el.addEventListener('click',()=>{profileReader.close();onRead?.('wechat');});}
    profileSocials.append(el);return el;
  });
  profileReader.append(profileHeader,profileTabs,profileTitle,profileBody,profileComic,profileSocials);document.body.append(profileReader);
  const readableTabs=['about','skills','experience'].map(id=>{
    const button=document.createElement('button');button.type='button';button.addEventListener('click',()=>{onEffect?.('bloop');about(id);});profileTabs.append(button);return {id,button};
  });
  function readableProfile(tab){
    const text=profile[lang()][tab],copy=profileReaderCopy[lang()];profileOpen.textContent=copy.read;profileName.textContent=copy.name+' / '+labels[lang()].about;
    profileClose.setAttribute('aria-label',copy.close);profileTabs.setAttribute('aria-label',labels[lang()].about);
    readableTabs.forEach(({id,button})=>{button.textContent=labels[lang()][id];button.setAttribute('aria-pressed',String(id===tab));});
    profileTitle.textContent=text[0];profileBody.replaceChildren(...text[1].split('\n\n').map(part=>{const p=document.createElement('p');p.textContent=part;return p;}));
    profileComic.hidden=tab!=='experience';profileComic.textContent=labels[lang()].read+' ↗';profileComic.href=localizedHref(comicHref);
    profileSocials.setAttribute('aria-label',copy.socials);profileSocialItems.forEach((el,i)=>{el.textContent=['X','LinkedIn','GitHub',copy.wechat,copy.email][i];});
  }
  profileOpen.addEventListener('click',()=>{onEffect?.('bloop');profileReader.showModal();});
  profileClose.addEventListener('click',()=>profileReader.close());
  profileReader.addEventListener('click',event=>{if(event.target===profileReader){const r=profileReader.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)profileReader.close();}});
  profileReader.addEventListener('close',()=>{if(!profileOpen.hidden)profileOpen.focus({preventScroll:true});});
  function vending(index=null) {
    deliver(index);
    device='journal';page=index===null?'menu':'detail';selected=index??0;document.body.dataset.terminal=index===null?'vending-menu':'vending-'+projects[index].id;
    if(index===null){display('vendingMachineScreen','vending-menu',()=>cabinetMenu(projects,copy()));setButtons([...cardRects.map(({project,rect},i)=>({rect,label:project.title,project:project.id,action:'project-'+project.id,run:()=>vending(i)})),{rect:collection,label:copy().collection,action:'collection',run:()=>onRead?.('journal')},{rect:menuBack,label:labels[lang()].back,action:'back',run:()=>onExit?.()}]);}
    else {const project=projects[index];display('vendingMachineScreen','vending-'+index,()=>detail(project,images[index],index,copy(),lang(),wrapped));setButtons([{rect:detailBack,label:labels[lang()].back,action:'back',run:()=>vending()},{rect:detailOpen,label:labels[lang()].open+' · '+project.title,action:'enter',...(project.href?{href:localizedHref(project.href)}:{run:()=>onRead?.('journal')})}],project.title+' — '+(project.description[lang()]||project.description.en));}
  }
  function about(tab='about') {
    device='growth';page=tab;document.body.dataset.terminal='about-'+tab;display('bigScreen','about-'+tab,()=>aboutCanvas(tab));
    profileOpen.hidden=false;readableProfile(tab);
    const items=[{rect:profileBack,label:labels[lang()].back,action:'back',run:()=>onExit?.()},...['about','skills','experience'].map((id,i)=>({rect:profileNav(i),label:labels[lang()][id],action:id,run:()=>about(id)}))];
    socialLinks.forEach((href,i)=>{const label=['X','LinkedIn','GitHub',labels[lang()].essays,'Email'][i];items.push({rect:socialRect(i),label,title:label,action:'social-'+i,...(href?{href}:{run:()=>onRead?.('wechat')})});});
    if(tab==='experience')items.push({rect:comicRect,label:labels[lang()].read,action:'comic',href:localizedHref(comicHref)});setButtons(items,profile[lang()][tab].join(' '));
  }
  function essays() {
    device='wechat';page='essays';document.body.dataset.terminal='essays';
    const titles=[...document.querySelectorAll('.wechat-article-card h3')].map(h=>h.textContent);
    display('arcadeScreen','essays',()=>essayList(titles,copy(),wrapped));
    const cards=[...document.querySelectorAll('.wechat-article-card')];setButtons([...cards.map((card,i)=>({rect:essayRect(i),label:card.querySelector('h3')?.textContent||'WeChat essay',action:'essay-'+i,href:card.href})),{rect:essayReturn,label:labels[lang()].back,action:'back',run:()=>onExit?.()}]);
  }
  function open(id) {if(id!=='journal')deliver(null);if(id!=='growth'){profileOpen.hidden=true;if(profileReader.open)profileReader.close();}overlay.hidden=!id;document.body.classList.toggle('world-terminal-open',Boolean(id));if(id==='journal')vending();else if(id==='growth')about();else if(id==='wechat')essays();else{device=null;page=null;document.body.removeAttribute('data-terminal');for(const [name,image] of Object.entries(savedImages)){materials[name].uniforms.imageA.value=image;materials[name].uniforms.imageB.value=image;materials[name].uniforms.progress.value=0;}transitions=[];}}
  function point(u,v) {
    const mesh=objects[device==='journal'?'vendingMachineScreen':device==='growth'?'bigScreen':'arcadeScreen'];const b=mesh.geometry.boundingBox;
    const local=new T.Vector3(T.MathUtils.lerp(b.min.x,b.max.x,u),T.MathUtils.lerp(b.max.y,b.min.y,v),b.max.z);
    local.applyMatrix4(mesh.matrixWorld).project(camera);return {x:(local.x+1)*canvas.clientWidth/2,y:(1-local.y)*canvas.clientHeight/2};
  }
  function tick(now,moving) {
    const changed=contentDirty||transitions.length>0;contentDirty=false;
    for(const item of transitions){const k=Math.min(1,(now-item.start)/220);item.material.uniforms.progress.value=k;if(k===1){item.material.uniforms.imageA.value=item.material.uniforms.imageB.value;item.material.uniforms.progress.value=0;}}
    transitions=transitions.filter(item=>now-item.start<220);
    if(!device)return changed;overlay.inert=moving;overlay.style.visibility=moving?'hidden':'visible';const corners=[point(0,0),point(1,0),point(0,1),point(1,1)],left=Math.min(...corners.map(p=>p.x)),top=Math.min(...corners.map(p=>p.y)),right=Math.max(...corners.map(p=>p.x)),bottom=Math.max(...corners.map(p=>p.y));
    Object.assign(overlay.style,{left:left+'px',top:top+'px',width:right-left+'px',height:bottom-top+'px'});return changed;
  }
  return {open,tick,back(){if(device==='journal'&&page==='detail'){onEffect?.('bloop');vending();return true;}return false;},refresh(){if(device==='journal')vending(page==='detail'?selected:null);else if(device==='growth')about(page);else if(device==='wechat')essays();}};
}
