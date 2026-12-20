import * as T from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { banner, canLabel, sidePanel, surface, box, text, sans, star } from './story-machine-art.js?v=1';

// The cabinet shells and joystick in the original shop share an atlas mesh
// with the street props. Remove only triangles inside their two footprints.
function retireCabinets(objects){
  const old=objects.miscJoined,geo=old.geometry,position=geo.attributes.position,indices=geo.index.array;
  const p=new T.Vector3(),inside=new Uint8Array(position.count),keep=[];
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(old.matrixWorld);
    inside[i]=p.y<.51&&p.z>1.32&&p.x>-1.21&&p.x<2.07;
  }
  for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2];
    if(!inside[a]||!inside[b]||!inside[c])keep.push(a,b,c);
  }
  geo.setIndex(keep);
  for(const name of ['graphicsJoined','arcadeRim','arcadeToken','vendingMachineLight'])objects[name].removeFromParent();
}

// All solid parts of a cabinet share one draw call. Projection-dependent
// highlights slide over the lacquer as the visitor orbits the room.
function lacquer(){
  return new T.ShaderMaterial({
    vertexColors:true,
    uniforms:{lit:{value:0}},
    vertexShader:`
      varying vec3 tint, N, P;
      void main(){
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;tint=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec3 tint,N,P;
      uniform float lit;
      void main(){
        vec3 n=normalize(N), v=normalize(cameraPosition-P),r=reflect(-v,n);
        float sky=max(dot(n,normalize(vec3(-.55,.8,.59))),0.);
        float f=pow(1.-max(0.,dot(v,n)),3.);
        float strip=pow(max(dot(r,normalize(vec3(-.45,.52,.84))),0.),42.);
        float rim=pow(max(dot(r,normalize(vec3(.95,.28,.11))),0.),14.);
        float bounce=1.-smoothstep(.0,1.3,abs(P.x-.08));
        float occlusion=smoothstep(-2.83,-1.77,P.y)*.6+.4;
        vec3 outgoing=tint*(vec3(.31,.38,.55)+vec3(1.12,1.,.84)*sky);
        outgoing+=tint*vec3(.87,.38,.16)*max(0.,-n.x);
        outgoing+=tint*vec3(.19,.76,.89)*max(0.,n.x);
        outgoing+=tint*vec3(.16,.63,.72)*bounce*.42;
        outgoing+=.44*strip*vec3(1.,.92,.73)+.23*rim*vec3(.42,.94,1.);
        outgoing+=f*vec3(.14,.22,.25);
        outgoing*=occlusion*(.65+.35*smoothstep(1.44,2.78,P.z));
        outgoing+=lit*tint*.27;
        gl_FragColor=vec4(outgoing,1.);
        #include <colorspace_fragment>
      }`
  });
}

function body(parent,id,cx,bloom){
  const vertices=[],normals=[],tints=[],color=new T.Color();
  const group=new T.Group();group.position.x=cx;parent.add(group);
  function add(g,x,y,z,paint){
    g.translate(x,y,z);
    const {position:p,normal:n}=g.attributes;
    color.set(paint);
    for(let i=0;i<(g.index?.count||p.count);i++){
      const j=g.index?g.index.getX(i):i;
      vertices.push(p.getX(j),p.getY(j),p.getZ(j));
      normals.push(n.getX(j),n.getY(j),n.getZ(j));
      tints.push(color.r,color.g,color.b);
    }
    g.dispose();
  }
  function block(x,y,z,w,h,d,ink,r=.014,angle=0){
    const geo=r?new RoundedBoxGeometry(w,h,d,r>.05?3:1,r):new T.BoxGeometry(w,h,d);
    add(geo.rotateX(angle),x,y,z,ink);
  }
  function disc(x,y,z,r,h,ink,up=false){
    const geo=new T.CylinderGeometry(r,r,h,r>.07?32:16);
    if(!up)geo.rotateX(Math.PI/2);
    add(geo,x,y,z,ink);
  }
  function mounted(geo,material,x,y,z,glowing=false){
    const mesh=new T.Mesh(geo,material);
    mesh.userData.section=id;mesh.position.set(x,y,z);group.add(mesh);
    if(glowing)bloom.add(mesh);return mesh;
  }
  function lamp(x,y,z,w,h,ink){
    return mounted(new RoundedBoxGeometry(w,h,.018,1,.009),new T.MeshBasicMaterial({color:ink}),x,y,z,true);
  }
  function panel(image,x,y,z,w,h,turn=0){
    const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const face=mounted(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}),x,y,z);
    face.rotation.y=turn;return face;
  }
  function legs(w){
    block(0,-2.694,2.19,w-.13,.118,1.22,'#0d2033',.045);
    for(const x of [-1,1])for(const z of [1.77,2.61]){
      disc(x*(w*.5-.19),-2.751,z,.107,.11,'#0b172b',true);
      disc(x*(w*.5-.19),-2.713,z,.108,.026,'#7b8a8f',true);
    }
    const shadow=surface(128,128),g=shadow.createRadialGradient(64,64,24,64,64,64);
    g.addColorStop(0,'#020514ef');g.addColorStop(1,'#02051400');box(shadow,0,0,128,128,g);
    const plane=panel(shadow.canvas,0,-2.79,2.29,w*1.56,2.48);
    plane.rotation.x=-Math.PI/2;plane.material.transparent=true;plane.material.depthWrite=false;
    plane.raycast=()=>{};
  }
  function finish(){
    const geo=new T.BufferGeometry();
    for(const [name,values] of [['position',vertices],['normal',normals],['color',tints]])geo.setAttribute(name,new T.Float32BufferAttribute(values,3));
    const mesh=mounted(geo,lacquer(),0,0,0);
    return {group,mesh};
  }
  return {add,block,disc,lamp,panel,legs,finish};
}
const dark='#081226',steel='#8199a4',brass='#e4a358',ivory='#ffe5a5';

function arcade(parent,bloom){
  const {add,block,disc,lamp,panel,legs,finish}=body(parent,'wechat',-.84,bloom);
  const red='#c13835',wine='#661e32';
  legs(1.73);
  block(0,-1.17,2.03,1.67,2.99,1.06,wine,.095);
  // Routed side cheeks, recessed screen, overhanging light box.
  for(const s of [-1,1]){
    const outline=new T.Shape();
    const path=[[1.52,-2.66],[2.8,-2.66],[2.8,-2.18],[3.22,-1.99],[3.24,-1.69],[2.84,-1.48],[2.84,-.29],[3,.02],[2.93,.31],[1.54,.31]];
    path.forEach(([z,y],i)=>outline[i?'lineTo':'moveTo'](z,y));outline.closePath();
    const cheek=new T.ExtrudeGeometry(outline,{depth:.092,bevelThickness:.021,bevelSize:.021,bevelSegments:3});
    add(cheek.rotateY(-Math.PI/2),s*.797+.046,0,0,red);
    panel(sidePanel(true),s*.866,-1.18,2.135,1.13,2.79,s*Math.PI/2);
    const line=path.slice(0,-1).map(([z,y])=>new T.Vector3(s*.813,y,z+.022));
    add(new T.TubeGeometry(new T.CatmullRomCurve3(line,false,'catmullrom',.09),80,.019,7),0,0,0,ivory);
    lamp(s*.816,-.887,2.883,.019,1.11,'#ff9e53');
  }
  block(0,.045,2.637,1.57,.528,.662,'#69233b',.052);
  block(0,.068,2.956,1.551,.405,.088,brass,.04);
  block(0,.068,3.002,1.518,.372,.032,dark,.028);
  panel(banner('wechat'),0,.067,3.021,1.465,.303);
  block(0,-.874,2.58,1.534,1.439,.27,'#251c34',.09);
  block(0,-.887,2.7,1.463,1.31,.068,brass,.037);
  block(0,-.887,2.73,1.439,1.291,.056,dark,.026);
  block(0,-1.548,2.662,1.518,.118,.188,red,.017);
  // Rolled edge and the two-player colour stripe on the slanted deck.
  block(0,-1.836,2.88,1.56,.341,.704,'#3c2134',.042);
  block(0,-1.654,2.955,1.533,.107,.571,dark,.031,.16);
  block(0,-1.79,3.227,1.55,.116,.05,red,.018);
  block(0,-1.868,3.23,1.55,.027,.032,brass,.009);
  for(const x of [-.68,.68])disc(x,-1.791,3.259,.022,.011,steel);
  const joy=-.444;
  disc(joy,-1.598,2.975,.155,.048,dark,true);disc(joy,-1.572,2.975,.121,.021,steel,true);
  disc(joy,-1.556,2.975,.1,.03,dark,true);disc(joy,-1.456,2.975,.027,.2,'#ddd4ba',true);
  add(new T.SphereGeometry(.105,28,18),joy,-1.35,2.975,'#ff4232');
  for(let row=0;row<2;row++)for(let i=0;i<3;i++){
    const x=.139+i*.194-row*.055,y=-1.583-.028*row,z=2.859+row*.182;
    disc(x,y,z,.091,.065,dark,true);disc(x,y+.025,z,.079,.032,steel,true);
    disc(x,y+.043,z,.069,.041,['#ff4340','#ffc248','#50ece7'][i],true);
    disc(x,y+.064,z,.053,.007,['#ff6b53','#ffda7d','#6cffe4'][i],true);
  }
  block(0,-2.27,2.655,1.524,.768,.307,wine,.03);
  block(0,-2.326,2.814,.619,.53,.092,dark,.039);
  for(const s of [-1,1]){
    block(s*.131,-2.245,2.866,.169,.214,.06,'#60343b');
    lamp(s*.131,-2.225,2.907,.108,.137,'#ff4722');
    block(s*.131,-2.225,2.927,.024,.094,.021,'#381329',.004);
    block(s*.131,-2.452,2.864,.146,.093,.046,'#293243');
    for(let i=0;i<6;i++)block(s*.533,-2.247-.046*i,2.81,.271,.021,.02,dark,.009);
  }
  return finish();
}

function dispenser(parent,bloom){
  const {block,disc,lamp,panel,legs,finish}=body(parent,'journal',1.084,bloom);
  const aqua='#209ea0',cream='#ffeabb',mint='#81ded1',blue='#17405b';
  legs(1.889);
  block(0,-1.153,2.172,1.883,3.066,1.324,aqua,.119);
  block(0,-1.143,2.778,1.885,3.008,.256,cream,.114);
  block(0,-1.168,2.882,1.808,2.841,.128,blue,.055);
  for(const s of [-1,1]){
    panel(sidePanel(false),s*.943,-1.171,2.144,1.021,2.79,s*Math.PI/2);
    lamp(s*.871,-.934,2.95,.02,1.906,'#54ffe1');
  }
  block(0,.067,2.946,1.677,.32,.052,'#0e313d',.026);
  panel(banner('journal'),0,.068,2.974,1.601,.288);
  block(0,-1.021,2.943,1.654,1.879,.084,mint,.045);
  block(0,-1.021,2.972,1.591,1.836,.071,dark,.037);
  block(0,-2.278,2.921,1.79,.63,.132,aqua,.052);
  // Recessed retrieval door with an illuminated lip, coin reader and keypad.
  block(-.193,-2.23,3.0,1.034,.312,.064,mint,.028);
  block(-.193,-2.23,3.035,.983,.27,.041,dark,.018);
  block(-.193,-2.243,3.053,.876,.158,.016,'#13384b',.008);
  lamp(-.193,-2.137,3.069,.89,.018,'#79f6dd');
  block(-.193,-2.341,3.062,.964,.026,.063,steel,.012);
  for(let i=0;i<3;i++)block(-.193,-2.438-i*.044,2.99,.954,.018,.02,'#154054',.008);
  block(.549,-2.275,2.999,.337,.527,.051,dark,.033);
  disc(.536,-2.116,3.047,.087,.043,steel);
  block(.536,-2.116,3.077,.018,.117,.012,dark,.005);
  lamp(.55,-2.224,3.05,.188,.016,'#ffbd44');
  for(let i=0;i<9;i++)block(.472+(i%3)*.077,-2.297-Math.floor(i/3)*.071,3.052,.054,.046,.042,i===8?'#ffa15f':steel,.009);
  const part=finish();
  // The rolling can sits behind a real sill. Reuse the menu artwork for its wrap.
  const roll=new T.Group();part.group.add(roll);roll.visible=false;
  roll.position.set(-.193,-2.246,3.069);roll.rotation.z=-Math.PI/2;
  const wrap=new T.MeshBasicMaterial();
  const barrel=new T.Mesh(new T.CylinderGeometry(.086,.086,.311,44,1,true),wrap);
  barrel.userData.section='journal';roll.add(barrel);
  for(const s of [-1,1]){
    const cap=new T.Mesh(new T.CylinderGeometry(.082,.082,.015,32),new T.MeshBasicMaterial({color:steel}));
    cap.position.y=s*.156;cap.userData.section='journal';roll.add(cap);
  }
  const labels=new Map();
  let started=0;
  part.deliver=index=>{
    roll.visible=index!==null;
    if(!roll.visible)return;
    if(!labels.has(index)){
      const tx=new T.CanvasTexture(canLabel(index));tx.colorSpace=T.SRGBColorSpace;
      labels.set(index,tx);
    }
    wrap.map=labels.get(index);wrap.needsUpdate=true;started=performance.now();
    roll.position.x=-.193;roll.rotation.x=-Math.PI/2;
  };
  part.tick=now=>{
    if(!roll.visible||!started)return;
    const t=T.MathUtils.clamp((now-started)/650,0,1);
    roll.position.x=-.193-.24*(1-t)**3;
    roll.position.y=-2.246+.025*Math.abs(Math.sin(2*Math.PI*t))*(1-t);
    roll.rotation.x=-Math.PI/2+(1-t)**3*3;
    if(t===1)started=0;
  };
  return part;
}
// Calibrated to the shop floor (world y = -2.8). Terminal hit areas and
// the focus camera use these same screen meshes, including on narrow phones.
export function installMachines(scene,objects,bloom){
  retireCabinets(objects);
  const rear=new T.Group();scene.add(rear);
  const books=arcade(rear,bloom),projects=dispenser(rear,bloom);
  function screen(name,x,y,z,w,h){
    const mesh=objects[name];mesh.removeFromParent();mesh.geometry.dispose();
    mesh.geometry=new T.PlaneGeometry(w,h);mesh.geometry.computeBoundingBox();
    mesh.quaternion.identity();mesh.scale.setScalar(1);mesh.position.set(x,y,z);
    mesh.userData.flatScreen=true;rear.add(mesh);
  }
  screen('arcadeScreen',-.84,-.887,2.765,1.34,1.178);
  screen('vendingMachineScreen',1.084,-1.021,3.013,1.505,1.764);
  screen('sideScreen',.073,1.073,1.794,4.205,1.074);
  screen('bigScreen',.686,3.816,.56,2.946,1.814);

  // A brass raceway and warm incandescent lights around the arcade marquee.
  const rail=body(rear,'wechat',.073,bloom);
  rail.block(0,1.073,1.716,4.397,1.238,.122,'#131d34',.057);
  for(const s of [-1,1]){
    rail.block(0,1.073+s*.573,1.773,4.31,.054,.062,brass);
    rail.block(s*2.14,1.073,1.77,.051,1.17,.059,brass);
  }
  const casework=rail.finish();
  const lamps=new T.InstancedMesh(new T.SphereGeometry(.022,10,6),new T.MeshBasicMaterial({color:'#ffc06b'}),52);
  for(let i=0;i<52;i++)lamps.setMatrixAt(i,new T.Matrix4().makeTranslation(-2.075+(i%26)*.166,1.073+(i<26?.573:-.573),1.815));
  lamps.userData.section='wechat';casework.group.add(lamps);bloom.add(lamps);
  const tv=body(rear,'growth',0,bloom);
  tv.block(.684,3.816,.444,3.127,2.013,.176,'#38576b',.078);
  tv.block(.684,3.816,.52,3.021,1.899,.072,'#091327',.034);
  tv.lamp(2.042,2.874,.577,.114,.016,'#74ffc7');
  // Chamfered frames, brass clips, speaker cones and illuminated standby dots.
  for(const key of ['smallScreen1','smallScreen2','smallScreen3','smallScreen4','smallScreen5','tallScreen']){
    const bounds=new T.Box3().setFromObject(objects[key]),size=bounds.getSize(new T.Vector3());
    const {x,y}=bounds.getCenter(new T.Vector3()),z=bounds.max.z;
    for(const sign of [-1,1]){
      tv.block(x+sign*(size.x/2+.026),y,z,.055,size.y+.118,.075,'#35556c',.015);
      tv.block(x,y+sign*(size.y/2+.034),z,size.x+.045,.067,.074,'#223245',.015);
    }
    tv.lamp(x+size.x*.37,y-size.y*.5-.04,z+.042,.056,.021,key.endsWith('2')?'#ff7958':'#ffcf6c');
    for(let i=0;i<4;i++)tv.block(x-size.x*.39+i*.055,y-size.y*.5-.04,z+.048,.027,.023,.019,steel,.006);
  }
  tv.block(1.46,5.75,.906,.89,1.225,.165,'#253246',.063);
  tv.block(1.46,5.75,.988,.8,1.124,.055,'#111e31',.029);
  for(const [y,r] of [[5.91,.323],[5.397,.128]]){
    tv.disc(1.46,y,1.024,r,.05,brass);
    tv.disc(1.46,y,1.048,r*.91,.052,'#050d23');
    tv.disc(1.46,y,1.069,r*.75,.034,'#344458');
    tv.disc(1.46,y,1.085,r*.41,.029,'#0e1421');
    tv.add(new T.SphereGeometry(r*.29,20,14),1.46,y,1.09,'#34445b');
  }
  tv.lamp(1.73,5.373,1.041,.04,.022,'#ff9657');
  for(const s of [-1,1])tv.block(.684+s*1.518,3.81,.55,.02,1.85,.04,brass,.007);
  tv.finish();
  // A matching star on the street-facing back of the chalkboard.
  const chalk=surface(256,384);box(chalk,0,0,256,384,'#0d3237');
  chalk.strokeStyle='#e9b968';chalk.lineWidth=5;
  chalk.beginPath();chalk.roundRect(10,10,236,364,18);chalk.stroke();
  star(chalk,128,123,69,'#ffd072');star(chalk,73,64,22,'#ff9c6f');
  text(chalk,'OPEN',128,242,sans(56),'#fff4d4',220);
  text(chalk,'←',128,305,sans(64),'#98dfce',125);
  const back=new T.CanvasTexture(chalk.canvas);
  back.colorSpace=T.SRGBColorSpace;back.anisotropy=4;
  const open=new T.Mesh(new T.PlaneGeometry(.826,1.186),new T.MeshBasicMaterial({map:back,side:T.DoubleSide}));
  open.rotation.order='YXZ';open.rotation.set(-.2,1.139,0);open.position.set(-2.239,-1.9,2.258);
  rear.add(open);
  rear.updateMatrixWorld(true);
  const gold=new T.Color('#ffb751'),ivoryBulb=new T.Color('#fffbd5');
  let lastStep=-1;
  return {rear,deliver:projects.deliver,tick(now){
    projects.tick(now);
    const step=Math.floor(now/130)%13;
    if(lastStep===step)return;
    lastStep=step;
    for(let i=0;i<52;i++)lamps.setColorAt(i,((i<26?i:51-i)%13===step)?ivoryBulb:gold);
    lamps.instanceColor.needsUpdate=true;
  },hover(id){
    projects.mesh.material.uniforms.lit.value=Number(id==='journal');
    books.mesh.material.uniforms.lit.value=Number(id==='wechat');
  }};
}
