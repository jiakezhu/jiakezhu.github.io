// Painted glass and silk-screen artwork for the rear of Story Corner.
// Each image is drawn once. The 3D scene owns lighting, glass and reflections.
const tau=2*Math.PI;
export function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d');
}
function gradient(c,x,y,X,Y,colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((ink,i)=>g.addColorStop(i/(colors.length-1),ink));return g;
}
export const shade=(c,y,h,...colors)=>gradient(c,0,y,0,y+h,colors);
export function box(c,x,y,w,h,ink,r=0){
  c.fillStyle=ink;if(!r){c.fillRect(x,y,w,h);return;}
  c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function dot(c,x,y,r,ink){
  c.fillStyle=ink;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
export function text(c,what,x,y,font,ink,max,align='center'){
  c.font=font;c.textBaseline='middle';c.textAlign=align;c.fillStyle=ink;c.fillText(what,x,y,max);
}
export const sans=(size,bold=800)=>bold+' '+size+'px "Nunito Guest",Nunito,"PingFang SC",sans-serif';
export function star(c,x,y,r,ink){
  c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=ink;
  c.fill(new Path2D('M0 -1 Q.1 -.1 .82 0 Q.1 .1 0 1 Q-.1 .1 -.82 0 Q-.1 -.1 0 -1'));c.restore();
}
function border(c,w,h,ink,d,r=22){
  c.lineWidth=5;c.strokeStyle=ink;c.beginPath();c.roundRect(d,d,w-2*d,h-2*d,r);c.stroke();
}
function tube(c,draw,ink){
  c.save();c.shadowColor=ink;
  for(const blur of [54,18,0]){c.shadowBlur=blur;draw();}
  c.restore();
}
function seed(n){
  return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};
}
function lines(c,w,h,step=6){
  for(let y=0;y<h;y+=step)box(c,0,y,w,1.3,'#110b2730');
}
// Two views of the same bay. The arcade renders the sunset at 256 x 225.
export function skyline(arcade=false){
  const w=arcade?256:640,h=arcade?225:392,c=surface(w,h),rnd=seed(146),horizon=Math.floor(h*.73);
  box(c,0,0,w,horizon,shade(c,0,horizon,...(arcade?
    ['#0f103d','#412370','#bc416d','#ff7741','#ffdc6b']:
    ['#08173e','#194374','#4979a3','#e09381','#ffc47f'])));
  for(let i=0;i<100;i++)dot(c,rnd()*w,rnd()*h*.48,.4+rnd()*w/530,'#fff9ca');
  for(let i=0;i<8;i++)star(c,rnd()*w,rnd()*h*.42,1+rnd()*w/90,'#fffadf');
  const sx=w*(arcade?.5:.72),sy=h*.54,r=w*(arcade?.227:.115);
  c.save();c.shadowColor='#ff7539';c.shadowBlur=r*.49;
  dot(c,sx,sy,r,shade(c,sy-r,2*r,'#fffcc0','#ffcb5b','#ff5856'));c.restore();
  if(arcade)for(let i=0;i<9;i++)box(c,sx-r,sy-13+i*8,2*r,1+i*.32,'#cb435f');
  for(let i=0;i<18;i++)box(c,Math.floor(rnd()*w),Math.floor(h*(.31+rnd()*.28)),Math.floor(w*(.05+rnd()*.25)),1+rnd()*2,'#ffc6ae55');
  for(let layer=0;layer<3;layer++){
    for(let x=0;x<w;){
      const b=Math.floor((.012+rnd()*.047)*w),y=Math.floor(horizon-(.05+rnd()*.29)*h*(.85-.19*layer)*(.5+Math.abs(sx-x)/w));
      const ink=(arcade?['#a44771','#372655','#101337']:['#895273','#28395e','#0a1b38'])[layer];
      box(c,x,y,b,horizon-y,ink);
      if(rnd()>.6)box(c,x+b*.28,y-5,b*.4,6,ink);
      for(let k=x+2;k<x+b-2;k+=4)for(let j=y+3;j<horizon;j+=5)if(rnd()>.69)box(c,k,j,2,2,rnd()>.45?'#ffca75':'#90dbea');
      x+=b+1;
    }
  }
  for(const [x,y] of (arcade?[[34,77],[214,90]]:[[531,110],[567,154],[61,171]])){
    const b=w*.038;box(c,x,y,b,horizon-y,'#0e2146');box(c,x+3,y-8,b-5,9,'#1a2447');
    box(c,x+b*.56,y-23,1.5,23,'#1a2447');dot(c,x+b*.56,y-24,1.7,'#ff7361');
    for(let j=y+4;j<horizon;j+=6)box(c,x+2,j,b-5,1.5,j%4?'#6ad5ee':'#ffc978');
  }
  box(c,0,horizon,w,h-horizon,shade(c,horizon,h-horizon,'#2d4974','#0f2447','#0a122e'));
  for(let i=0;i<460;i++){
    const x=rnd()*w,y=horizon+rnd()*(h-horizon);
    box(c,x,y,rnd()*w*.063,1+rnd(),Math.abs(x-sx)<rnd()*r?'#ffba6dcc':rnd()>.52?'#e68bc968':'#6fc9ff70');
  }
  const f=surface(arcade?1024:1536,arcade?900:945),W=f.canvas.width,H=f.canvas.height;
  f.imageSmoothingEnabled=!arcade;f.drawImage(c.canvas,0,0,W,H);
  if(arcade){
    text(f,'1P',60,62,'bold 38px monospace','#ffc674',160,'left');
    text(f,'★  000650',960,62,'bold 38px monospace','#ffea92',300,'right');
    box(f,132,691,760,136,'#070d2cd9',22);
    text(f,'▶ PRESS START',512,763,'bold 80px monospace','#ffde83',710);
  }else{
    f.shadowColor='#091e44';f.shadowBlur=20;f.shadowOffsetY=7;
    text(f,'Jiake Zhu',628,345,'italic bold 256px Georgia,serif','#fff3cf',1140);
    f.shadowBlur=0;f.shadowOffsetY=0;star(f,1210,250,71,'#fff3cf');
    text(f,'S T O R Y    C O R N E R',610,530,sans(50),'#ffffe5',905);
  }
  lines(f,W,H,arcade?5:7);
  return f.canvas;
}
export function marquee(){
  const w=1920,h=490,c=surface(w,h);
  box(c,0,0,w,h,shade(c,0,h,'#1e314d','#08162c','#16102a'));
  for(let y=0;y<h;y+=14)box(c,0,y,w,2,'#718ab222');
  tube(c,()=>border(c,w,h,'#fa9375',26,55),'#fb3655');
  border(c,w,h,'#882f46',44,42);
  for(const x of [142,1778]){
    tube(c,()=>star(c,x,234,86,'#ffe68f'),'#ff691b');
    star(c,x+(x<500?52:-52),149,24,'#fdfff9');
    star(c,x+(x<500?-32:32),339,22,'#9eedff');
  }
  c.save();c.translate(958,236);c.rotate(-.035);
  c.font='italic bold 207px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
  const title='Always Day One';
  c.lineJoin='round';c.strokeStyle='#702133';c.lineWidth=19;c.strokeText(title,0,9,1380);
  tube(c,()=>{c.fillStyle='#ffba74';c.fillText(title,0,0,1380);},'#ff5728');
  c.fillStyle='#fff4cb';c.fillText(title,0,-4,1380);
  c.strokeStyle='#7ef9fa';c.lineWidth=9;c.lineCap='round';
  tube(c,()=>c.stroke(new Path2D('M-612 127 Q-267 108 120 145 M290 147 Q443 136 610 155')),'#12bccc');
  c.restore();return c.canvas;
}
export function banner(kind){
  const red=kind==='wechat',w=1200,h=red?240:216,c=surface(w,h);
  box(c,0,0,w,h,shade(c,0,h,...(red?['#711a37','#df4735','#8b1727']:['#136d7a','#0da4a2','#12607a'])));
  border(c,w,h,red?'#ffb555':'#86fff1',11,18);
  for(const sign of [-1,1]){
    c.save();c.translate(600,h/2);c.scale(sign,1);
    for(let i=0;i<3;i++)box(c,red?302:387,-37+i*30,(red?195:125)-i*23,16,['#fffabb','#ffcd55','#ff8c47'][i],7);
    star(c,red?521:540,0,red?47:30,'#fff6c8');c.restore();
  }
  const label=red?'ESSAYS':'AI PROJECTS';
  const font=red?'italic 1000 167px Arial Black,Arial,sans-serif':'900 134px Arial Black,Arial,sans-serif';
  text(c,label,600,h/2+17,font,red?'#6b1b30':'#074154',red?535:713);
  text(c,label,600,h/2+4,font,red?'#fff19f':'#fff9da',red?535:713);
  return c.canvas;
}
// A wrap for the curved side panel of each cabinet.
export function sidePanel(red){
  const w=512,h=1024,c=surface(w,h);
  box(c,0,0,w,h,shade(c,0,h,...(red?['#792531','#311b39','#110f28']:['#247f89','#146172','#0b2a47'])));
  c.save();c.translate(256,476);c.rotate(-.66);
  for(let i=0;i<4;i++)box(c,-720,130+i*47,1440,35,(red?['#e34738','#ff8341','#ffcf5b','#fff4b4']:['#38ddc2','#b7ffe2','#f6db8c','#fa8051'])[i]);
  c.restore();
  dot(c,256,310,154,red?'#ffde70':'#faecb4');
  if(red){
    for(let i=0;i<8;i++)box(c,100,308+i*20,312,3+i,'#ac3342');
    star(c,355,114,37,'#fff6c8');
  }else{
    c.save();c.translate(256,310);c.rotate(-.37);
    c.strokeStyle='#fe8b55';c.lineWidth=26;
    c.beginPath();c.ellipse(0,0,246,63,0,0,Math.PI);c.stroke();c.restore();
    star(c,118,132,45,'#fff7e7');star(c,405,423,31,'#ffbf71');
  }
  for(let i=0;i<6;i++)box(c,74,872+i*17,364,8,'#07081b99',4);
  return c.canvas;
}

const drinks=[
  ['#fe6532','#b62337','#ffe597'],['#12bdb1','#115075','#fff6be'],
  ['#ffd941','#ec7418','#84203c'],['#fcf0c5','#cf7139','#286388'],
  ['#ff8dc8','#ad225c','#fff2c4'],['#7585ff','#402890','#ffda6b']
];
function can(c,index,x,y,scale=1){
  const [light,dark,accent]=drinks[index%drinks.length];
  c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
  const metal=gradient(c,-83,0,83,0,['#506775','#f5fffb','#91a6ab','#f3fff3','#708997']);
  box(c,-72,-138,144,275,metal,18);
  box(c,-73,-142,146,9,metal,5);box(c,-73,131,146,10,metal,4);
  c.beginPath();c.roundRect(-83,-127,166,258,21);c.clip();
  box(c,-83,-127,166,258,shade(c,-127,258,dark,light,light,dark));
  for(let i=0;i<4;i++){
    c.lineWidth=8;c.strokeStyle=[accent,'#fffced',accent,dark][i];
    c.beginPath();c.moveTo(-93,78+i*14);c.bezierCurveTo(-32,112+i*14,30,28+i*14,95,62+i*14);c.stroke();
  }
  c.fillStyle=accent;c.strokeStyle=accent;c.lineWidth=7;
  const path=d=>c.fill(new Path2D(d));
  if(index===0){
    path('M-65 -15 L66 -64 L19 40 L-8 9 Z');
    c.fillStyle='#fff';path('M-65 -15 L66 -64 L-8 9 L-22 34 L-25 3 Z');
    c.fillStyle='#1f5799';path('M-25 3 L66 -64 L-8 9 L-22 34 Z');
  }else if(index===1){
    c.beginPath();c.arc(0,-12,53,0,tau);c.stroke();c.beginPath();c.ellipse(0,-12,23,53,0,0,tau);c.stroke();
    c.stroke(new Path2D('M-53 -12H53M-42 -40H42M-42 16H42'));dot(c,38,-51,15,'#ff7634');
  }else if(index===2){
    path('M-62 -16 L0 -72 L62 -16 H45 V37 H-45 V-16 Z');box(c,-13,-6,26,44,light,5);
    star(c,50,-67,15,'#fffde4');
  }else if(index===3){
    path('M-60 -54 Q-22 -58 -5 -32 V43 Q-32 23 -60 28Z M5 -32 Q22 -58 60 -54 V28 Q32 23 5 43Z');
    c.fillStyle='#f34a38';path('M26 -43 L42 -48 V-5 L34 -12 L26 -3Z');
  }else if(index===4){
    box(c,-58,-62,103,74,accent,24);path('M-36 4 L-37 35 L-7 9Z');
    for(let i=-1;i<=1;i++)dot(c,-6+i*23,-26,8,dark);
    box(c,5,2,54,31,'#253c8a',15);c.fillStyle='#253c8a';path('M25 25 L48 44 V22Z');
  }else{
    dot(c,0,-8,43,accent);c.strokeStyle='#ff714c';c.lineWidth=11;
    c.beginPath();c.ellipse(0,-7,69,19,-.45,0,Math.PI);c.stroke();star(c,43,-62,17,'#fff');
  }
  for(const [a,b] of [[-60,-88],[37,40],[14,-94]])star(c,a,b,7,'#fff');
  box(c,-84,-129,168,262,gradient(c,-83,0,83,0,['#110c3388','#14083422','#fff9','#fff0','#fff1','#1006294d','#fff2']));
  box(c,-61,-120,8,230,'#fffffc49',4);c.restore();
}
export const slotRects=Array.from({length:6},(_,i)=>[.03+i%3*.317,.034+Math.floor(i/3)*.413,.306,.387]);
export const menuBack=[.04,.871,.31,.098],collection=[.38,.871,.58,.098];
export const detailBack=[.055,.828,.34,.116],detailOpen=[.42,.828,.525,.116];
function glass(c,w,h){
  const shade=gradient(c,0,0,w,h,['#c3faff47','#deffff00','#d2fafe0a','#e7fffc17','#bdebff0b']);
  box(c,0,0,w,h,shade);c.fillStyle='#ebffff10';c.fill(new Path2D('M0 0H425L0 600ZM480 0H552L0 745V650Z'));
}
function action(c,rect,title,primary){
  const [x,y,w,h]=rect.map((n,i)=>n*(i%2?1200:1024));
  box(c,x,y,w,h,primary?'#b4fce0':'#214650',22);
  text(c,title,x+w/2,y+h/2+2,sans(46),primary?'#103b42':'#e0fff2',w-44);
}
export function cabinetMenu(projects,copy,attract=false){
  const c=surface(1024,1200);
  box(c,0,0,1024,1200,'#061d32');
  for(let row=0;row<2;row++){
    const y=attract?row*595+8:row*496+12;
    const h=attract?580:482;
    box(c,16,y,992,h,shade(c,y,h,'#0f3d47','#418889','#3d888f','#10313c','#021822'),18);
    c.save();c.shadowColor='#6ffcff';c.shadowBlur=35;
    box(c,44,y+8,936,13,'#dafff3',8);c.restore();
    box(c,20,y+h-100,984,98,shade(c,y+h-100,98,'#b1d5c3','#f9f4d3','#d0d4b4'),12);
    for(let col=0;col<3;col++){
      const i=row*3+col,x=186+col*325;
      box(c,x-128,y+h-149,256,42,'#04142188',21);
      can(c,i,x,y+(attract?232:187),attract?1.39:1.03);
      box(c,x-88,y+h-142,176,33,'#092830',16);box(c,x-58,y+h-136,116,18,'#79ffd6',9);
      if(col)box(c,x-161,y+h-89,3,75,'#1c435650');
      text(c,attract?'0'+(i+1):projects[i].title,x,y+h-48,sans(attract?65:41,900),'#052c3c',299);
    }
  }
  glass(c,1024,1200);
  if(!attract){
    action(c,menuBack,'← '+copy.back,false);
    action(c,collection,copy.collection+' ↗',true);
  }
  return c.canvas;
}
export function detail(project,image,index,copy,language,wrap){
  const c=surface(1024,1200);
  box(c,0,0,1024,1200,shade(c,0,1200,'#164950','#0b2433','#061726'));
  text(c,'Nº 0'+(index+1),59,83,sans(47),'#a5ebc9',200,'left');
  text(c,'AI PROJECTS',960,83,sans(42),'#a5ebc9',530,'right');
  box(c,56,154,912,452,'#051c29',22);
  if(image){
    c.save();c.beginPath();c.roundRect(56,154,912,452,22);c.clip();
    const ratio=Math.max(912/image.width,452/image.height);
    c.drawImage(image,512-image.width*ratio/2,380-image.height*ratio/2,image.width*ratio,image.height*ratio);
    c.restore();
  }else can(c,index,512,380,1.4);
  text(c,project.title,63,710,sans(86),'#fff2cc',910,'left');
  c.font=sans(48,600);c.textAlign='left';c.fillStyle='#d8e9e4';
  // Balance wrapped captions so the last word does not sit alone on a line.
  const caption=project.description[language]||project.description.en;
  const lines=wrap(c,caption,0,0,880,59,3,false);
  let width=880;
  if(lines>1){
    while(width>500&&wrap(c,caption,0,0,width-40,59,3,false)===lines)width-=40;
  }
  wrap(c,caption,66,818,width,59,3);
  action(c,detailBack,'← '+copy.back,false);action(c,detailOpen,copy.open+' ↗',true);
  return c.canvas;
}
export const essayRect=i=>[.054,(213+i*239)/900,.892,219/900];
export const essayReturn=[.29,.81,.45,.167];
export function essayList(titles,copy,wrap){
  const c=surface(1024,900);box(c,0,0,1024,900,shade(c,0,900,'#221733','#3e2143','#170e28'));
  for(let y=0;y<900;y+=33)box(c,0,y,1024,2,'#ffb9870d');
  text(c,copy.essays,64,112,sans(76,900),'#ffe4a3',770,'left');
  for(let i=0;i<3;i++)star(c,839+i*47,111,25-i*4,'#ff8d73');
  titles.forEach((title,i)=>{
    const y=213+i*239;
    box(c,56,y,912,219,'#0f0b22',17);box(c,59,y,906,210,i?'#15394e':'#763946',16);
    box(c,59,y,12,210,i?'#65d8e4':'#fea150',6);
    text(c,'0'+(i+1),144,y+105,'bold 54px monospace',i?'#80f4ff':'#ffcf83',104);
    c.font=sans(47,700);c.textAlign='left';c.textBaseline='middle';c.fillStyle='#fff5e9';
    const count=wrap(c,title,0,0,644,61,3,false);
    wrap(c,title,228,y+108-(Math.min(count,3)-1)*30,644,61,3);
    text(c,'↗',900,y+103,sans(62),'#ffe1a2',70);
  });
  text(c,'← '+copy.back,512,802,sans(52),'#ffdd9b',412);
  lines(c,1024,900);return c.canvas;
}

// A horizontal roll of the selected can for the dispensing hatch.
export function canLabel(index){
  const c=surface(512,256);
  box(c,0,0,512,256,drinks[index][1]);
  for(const x of [128,384])can(c,index,x,128,1.12);
  return c.canvas;
}
