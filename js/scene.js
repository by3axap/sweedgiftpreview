// 3D-сцена: коробка падает в зимнее окружение и открывается при прокрутке.
(function(){
var API=window.GiftScene={};
var clamp=function(x){return x<0?0:x>1?1:x};
var smooth=function(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
var mix=function(a,b,t){return a+(b-a)*t};
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

var FOV=16.46;
var END={pos:[-0.391430,0.724468,1.711861],yaw:-0.22891873,pitch:0.262,roll:0.00207796};
var START={aim:[0.07,0.16,-0.32],yaw:-0.50,pitch:0.30,dist:5.4};
var FALL=0.80,SETTLE=0.85,FALL_HEIGHT=1.55;
var WHEEL_LENGTH=2400,TOUCH_LENGTH=560; // пальцем хватает одного-двух движений, остаток докатывается сам
var OPEN_FROM=.26,OPEN_TO=1;
var FLAPS={Hinge_front:-20,Hinge_back:10,Hinge_side_l:-14,Hinge_side_r:-24};

// телефон: меньше памяти на текстуры и тени, иначе Safari начинает подвисать и отключает 3D в играх
var PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=600;
var canvas=document.getElementById('gl');
var R=new THREE.WebGLRenderer({canvas:canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));
R.toneMapping=THREE.ACESFilmicToneMapping;
R.toneMappingExposure=1.12;
R.shadowMap.enabled=true;
R.shadowMap.type=THREE.PCFSoftShadowMap;
R.shadowMap.autoUpdate=false; // тени обновляются, только когда коробка движется или открывается

var S=new THREE.Scene();
S.fog=new THREE.Fog(0xf4f2ee, 6.2, 15.0);

// студия для отражений: тёмная комната, тёплое окно слева, холодное справа, полоса сверху
function studio(){
 var s=new THREE.Scene(),room=new THREE.Mesh(new THREE.SphereGeometry(10,32,16),new THREE.MeshBasicMaterial({color:0x8fa3c4,side:THREE.BackSide}));
 s.add(room);
 function panel(x,y,z,w,h,r,g,b){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.material.color.setRGB(r,g,b);m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m)}
 panel(-6,4,3,5,5,9,7.6,5.6);panel(6.5,2,-1,2.2,6,3.2,4.4,6.4);panel(0,7.5,-1,7,2,4,4.2,4.6);panel(0,-7,0,14,14,.5,.56,.7);
 return s;
}
var pm=new THREE.PMREMGenerator(R);
S.environment=pm.fromScene(studio(),.03).texture;
S.environmentIntensity=.58;

var cam=new THREE.PerspectiveCamera(FOV,16/9,.05,60);
S.add(cam);

var canvasC=document.getElementById('glCandies');
var R2=new THREE.WebGLRenderer({canvas:canvasC,antialias:true,alpha:true,powerPreference:'high-performance'});
R2.setPixelRatio(Math.min(devicePixelRatio||1,2));
R2.toneMapping=THREE.ACESFilmicToneMapping;
R2.toneMappingExposure=1.05;
R2.setClearColor(0x000000,0);
var S2=new THREE.Scene();
var cam2=new THREE.PerspectiveCamera(FOV,16/9,.05,60);
S2.add(cam2);
S2.environment=new THREE.PMREMGenerator(R2).fromScene(studio(),.02).texture;S2.environmentIntensity=.62;
var hemi2=new THREE.HemisphereLight(0xdfeaff,0x8fa6cc,.42);S2.add(hemi2);
var sun2=new THREE.DirectionalLight(0xffe6c0,3.3);sun2.position.set(-2.7,2.5,1.35);S2.add(sun2);
var fill2=new THREE.DirectionalLight(0xbfd6ff,0.35);fill2.position.set(2.4,.8,2.0);S2.add(fill2);
var rim2=new THREE.DirectionalLight(0xd4e4ff,1.7);rim2.position.set(2.2,1.6,-2.6);S2.add(rim2);
var r2Cleared=false;


var hemi=new THREE.HemisphereLight(0xcfe0ff, 0x9fb6dc, .55);S.add(hemi);
var sun=new THREE.DirectionalLight(0xffe7c2, 2.45);
sun.position.set(-2.75, 2.15, 1.05);
sun.castShadow=true;
sun.shadow.mapSize.setScalar(PHONE?1024:2048);
sun.shadow.radius=PHONE?1.8:3.5;
sun.shadow.bias=-.0004;
sun.shadow.normalBias=.004;
var sc=sun.shadow.camera;
sc.left=-2.2;sc.right=2.2;sc.top=1.8;sc.bottom=-1.4;sc.near=.4;sc.far=10;
S.add(sun);

var fill=new THREE.DirectionalLight(0xcfe5ff, 0.55);
fill.position.set(2.4, 1.5, 2.0);
S.add(fill);
// контровой свет: светлая кромка справа отделяет коробку и ёлки от фона
var rim=new THREE.DirectionalLight(0xdce9ff, .9);
rim.position.set(2.6, 1.7, -2.8);
S.add(rim);

// Вечерние фонари, тёплый свет окон домика и мягкая подсветка коробки
var lamp1Light=new THREE.PointLight(0xffa83e, 0, 3.8, 1.55);
lamp1Light.position.set(1.138, 0.553, 0.154);S.add(lamp1Light);
var lamp2Light=new THREE.PointLight(0xffa236, 0, 3.0, 1.55);
lamp2Light.position.set(1.607, 0.334, -0.755);S.add(lamp2Light);
var cabinLight=new THREE.PointLight(0xff9430, 0, 3.4, 1.45);
cabinLight.position.set(-0.050, 0.34, -1.42);S.add(cabinLight);
var boxWarmLight=new THREE.PointLight(0xffc886, 0, 2.4, 1.5);
boxWarmLight.position.set(0.32, 0.42, 0.15);S.add(boxWarmLight);

var gc=document.createElement('canvas');gc.width=gc.height=128;var gx=gc.getContext('2d');
var gg=gx.createRadialGradient(64,64,2,64,64,62);
gg.addColorStop(0,'rgba(255,244,210,1)');
gg.addColorStop(0.22,'rgba(255,198,108,0.82)');
gg.addColorStop(0.55,'rgba(255,148,54,0.28)');
gg.addColorStop(1,'rgba(255,120,30,0)');
gx.fillStyle=gg;gx.fillRect(0,0,128,128);
var glowTex=new THREE.CanvasTexture(gc);
function makeGlow(x,y,z,sc){
 var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:0xffd496,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
 sp.position.set(x,y,z);sp.scale.set(sc,sc,1);sp.renderOrder=4;S.add(sp);return sp;
}
var lamp1Glow=makeGlow(1.138, 0.553, 0.154, 0.62);
var lamp2Glow=makeGlow(1.607, 0.334, -0.755, 0.44);
var cabinGlow=makeGlow(-0.050, 0.34, -1.48, 0.72);

var drop=new THREE.Group();S.add(drop);
var envGroup=new THREE.Group();S.add(envGroup);
var mixer=null,openLen=1,hinges=[],candies=null,ready=false,readyAt=0;
var snowU={uHit:{value:0},uTime:{value:0},uNight:{value:0}};
var envMats=[];
var loadedBox=false,loadedEnv=false,loadedCandy=false;

function decodeBase64(b64){var s=atob(b64),n=s.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=s.charCodeAt(i);return a.buffer}

function rippleSnow(m){
 m.onBeforeCompile=function(sh){
  sh.uniforms.uHit=snowU.uHit;sh.uniforms.uTime=snowU.uTime;sh.uniforms.uNight=snowU.uNight;
  sh.vertexShader='uniform float uHit;uniform float uTime;\n'+sh.vertexShader.replace('#include <project_vertex>',
   'if(uHit>0.0){vec4 wp=modelMatrix*vec4(transformed,1.0);float d=length((wp.xz-vec2(0.07,-0.32))*vec2(.8,1.15));'+
   'float w=uHit*exp(-d*4.2)*sin(clamp(uTime*15.0-d*16.0,0.0,18.85))*smoothstep(-0.16,-0.06,wp.y);'+
   'transformed.y+=w*.03/length(modelMatrix[1].xyz);}\n#include <project_vertex>');
  sh.fragmentShader='uniform float uNight;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n'+
   'if(uNight>0.001){float wm=smoothstep(0.10,0.28,diffuseColor.r-diffuseColor.b)*smoothstep(0.42,0.76,diffuseColor.r)*smoothstep(0.32,0.64,diffuseColor.g);'+
   'totalEmissiveRadiance+=vec3(2.4,1.45,0.45)*wm*uNight;}');
 };
}

function checkReady(){
 if(!loadedBox||!loadedEnv||!loadedCandy||ready)return;
 resize();
 ready=true;
 // первый кадр обеих сцен рисуем под котом: шейдеры собираются до того, как что-то поедет
 // открытая коробка с конфетами, затем начальное положение
 elapsed=FALL+SETTLE;current=1;draw(0);
 elapsed=-1;current=0;draw(0);
 readyAt=now();
 document.body.classList.add('scene-ready');
 if(API.onReady)API.onReady();
 loadCandies();
}

function buildBox(gltf){
 var g=gltf.scene;S.add(g);g.updateMatrixWorld(true);
 var boxObj=g.getObjectByName('TUMAN_Box');
 candies=g.getObjectByName('Candies');
 g.traverse(function(o){
  if(!o.isMesh)return;
  o.frustumCulled=false;
  var mats=Array.isArray(o.material)?o.material:[o.material],name=(mats[0]&&mats[0].name)||'';
  var isSnow=(name.indexOf('Cotton')===0 || name.indexOf('Fluff')>=0 || (o.name||'').indexOf('Cotton')>=0 || (o.name||'').indexOf('Fluff')>=0);
  if(isSnow){o.visible=false;o.castShadow=false;o.receiveShadow=false;return;}
  o.receiveShadow=true;o.castShadow=true;
  mats.forEach(function(m){if(m.map)m.map.anisotropy=R.capabilities.getMaxAnisotropy();});
 });
 drop.attach(boxObj);drop.attach(candies);
 mixer=new THREE.AnimationMixer(g.parent);
 var clip=gltf.animations.find(function(c){return c.name==='Open'});openLen=clip.duration;
 mixer.clipAction(clip,S).setLoop(THREE.LoopOnce).play().clampWhenFinished=true;
 Object.keys(FLAPS).forEach(function(n){hinges.push({node:S.getObjectByName(n),angle:FLAPS[n]*Math.PI/180})});
 setOpen(0);drop.position.set(0.07,FALL_HEIGHT,-0.32);
 loadedBox=true;
 checkReady();
}

function buildEnv(gltf){
 var g=gltf.scene;
 g.traverse(function(o){
  if(!o.isMesh)return;
  o.frustumCulled=false;o.receiveShadow=true;o.castShadow=true;
  var mats=Array.isArray(o.material)?o.material:[o.material];
  mats.forEach(function(m){
   if(m.map)m.map.anisotropy=R.capabilities.getMaxAnisotropy();
   if(typeof m.roughness==='number')m.roughness=Math.max(m.roughness,0.85);
   if(typeof m.metalness==='number')m.metalness=Math.min(m.metalness,0.08);
   if(m.emissive){m.emissive.setRGB(0.03,0.04,0.06);envMats.push(m);}
   rippleSnow(m);
  });
 });
 var ENV_SCALE=4.6;
 g.scale.setScalar(ENV_SCALE);
 envGroup.add(g);
 envGroup.position.set(0.32, -0.80, -0.90);
 envGroup.rotation.y = -0.34;
 loadedEnv=true;
 checkReady();
}

var X=new THREE.Vector3(1,0,0),qa=new THREE.Quaternion(),lastOpen=-1;
function setOpen(k){
 if(k===lastOpen)return;lastOpen=k;
 hinges.forEach(function(h){if(h.base)h.node.quaternion.copy(h.base)});
 mixer.setTime(Math.min(k*openLen,openLen-1e-4));
 hinges.forEach(function(h){h.base=(h.base||new THREE.Quaternion()).copy(h.node.quaternion)});
 var w=smooth(.5,1,k);
 if(w>0)hinges.forEach(function(h){h.node.quaternion.multiply(qa.setFromAxisAngle(X,h.angle*w))});
 candies.visible=k>.02;
}

var loader=new THREE.GLTFLoader();loader.setMeshoptDecoder(THREE.MeshoptDecoder);
loader.register(function(p){p.textureLoader=new THREE.TextureLoader(p.options.manager);return{name:'img-textures'}});
function fail(e){console.error('Сцена не загрузилась',e);if(API.onFail)API.onFail(e)}

try{
 var bufBox=decodeBase64(window.GIFT_MODEL);window.GIFT_MODEL=null;
 loader.parse(bufBox,'',buildBox,fail);
 var bufEnv=decodeBase64(window.ENV_MODEL);window.ENV_MODEL=null;
 loader.parse(bufEnv,'',buildEnv,fail);
}catch(e){fail(e)}

// ---------- 3D-конфеты: десктоп-орбита + мобильная свайп-карусель ----------
var CANDY_ORDER=['pchelka','mms','maska','santa','bounty','batonchik','sibir','tyanuchka','sufle'];
var CANDY_SIZE={pchelka:.162,mms:.175,maska:.162,santa:.186,bounty:.166,batonchik:.158,sibir:.162,tyanuchka:.158,sufle:.148};
var orbitGroup=new THREE.Group();orbitGroup.visible=false;S2.add(orbitGroup);
var candyItems=[],candyById={},candyMeshes=[],candiesLoaded=0,candiesMissing=0;
var orbitAngle=0,orbitSpeedCur=.20,orbitScrollVel=0,candySpinBoost=0;
var hoverCandyId=null;
var MOB_Y=.268,MOB_SC=1.6,mobY=null; // высота и размер конфеты на телефоне; mobY: где её центр на экране, px
var mobileIndex=0,mobilePos=0,mobileSwipeOffset=0;
var raycaster=new THREE.Raycaster(),ptrNdc=new THREE.Vector2();

function isMobileMode(){return innerWidth<=680||(innerHeight>innerWidth&&innerWidth<=900)}

function boostCandyMaterial(m){
 if(m.map){
  m.map.anisotropy=R2.capabilities.getMaxAnisotropy();
  m.map.colorSpace=THREE.SRGBColorSpace;
  try{R2.initTexture(m.map)}catch(e){}
 }
 if(typeof m.roughness==='number')m.roughness=.28;
 if(typeof m.metalness==='number')m.metalness=.08;
 if(typeof m.envMapIntensity==='number')m.envMapIntensity=1.22;
 m.customProgramCacheKey=function(){return 'candy-sat-v1'};
 m.onBeforeCompile=function(sh){
  sh.fragmentShader=sh.fragmentShader.replace(
   '#include <map_fragment>',
   '#include <map_fragment>\n'+
   'float _clum=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));\n'+
   'diffuseColor.rgb=max(vec3(0.0),mix(vec3(_clum),diffuseColor.rgb,1.46));\n'+
   'diffuseColor.rgb=pow(diffuseColor.rgb,vec3(0.94));'
  ).replace(
   '#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n'+
   'totalEmissiveRadiance+=diffuseColor.rgb*0.05;'
  );
 };
 m.needsUpdate=true;
}

// Конфеты лежат отдельными файлами и загружаются после коробки, чтобы первый экран не ждал их.
function loadCandies(){
 var total=CANDY_ORDER.length,first=CANDY_ORDER[0];
 CANDY_ORDER.forEach(function(id){
  if(id===first)return; // первая уже здесь: на ней заранее собран шейдер конфет
  var s=document.createElement('script');s.async=false;s.src='js/candies/'+id+'.js?v=20261224gh34';
  s.onload=s.onerror=function(){arrived[id]=true;s.remove()};
  document.body.appendChild(s);
 });
 // Разбираем по одной и только в спокойные моменты: до падения коробки или когда никто не прокручивает.
 // Если коробка уже открывается, ждать нельзя, но и тогда между конфетами есть пауза.
 (function next(i,at){
  if(i>=total)return;
  var t=performance.now(),calm=elapsed<0||(elapsed>=FALL+SETTLE&&(current>.5||Math.abs(target-current)<.002));
  if(!arrived[CANDY_ORDER[i]]||paused||!calm||(elapsed>=0&&t-at<120)){requestAnimationFrame(function(){next(i,at)});return}
  parseCandy(i,function(){next(i+1,performance.now())});
 })(1,0);
}
var arrived={};
function pendingCandies(){ // уже скачаны, но ещё не разобраны
 return candiesLoaded+candiesMissing<CANDY_ORDER.length&&Object.keys(arrived).length+1>candiesLoaded+candiesMissing;
}
// Распаковка картинки идёт в фоне, на основном потоке остаётся только передача в видеокарту
function unpack(map,done){
 var img=map&&map.image;
 if(!img||!window.createImageBitmap||!(img instanceof HTMLImageElement)){done();return}
 createImageBitmap(img,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).then(function(b){
  if(PHONE&&b.width>1024){var c=document.createElement('canvas');c.width=1024;c.height=Math.round(b.height*1024/b.width);var x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(b,0,0,c.width,c.height);b.close();b=c}
  map.image=b;map.needsUpdate=true;done()},done);
}
function parseCandy(idx,done){
  var total=CANDY_ORDER.length,id=CANDY_ORDER[idx],data=window.CANDY_MODELS||{},b64=data[id];delete data[id];
  if(!b64){candiesMissing++;done();return}
  var buf=decodeBase64(b64);
  loader.parse(buf,'',function(gltf){
   var root=gltf.scene,map=null;
   root.traverse(function(o){if(o.isMesh&&o.material.map)map=o.material.map});
   unpack(map,function(){
   root.updateMatrixWorld(true);
   var box=new THREE.Box3().setFromObject(root);
   var size=new THREE.Vector3(),center=new THREE.Vector3();
   box.getSize(size);box.getCenter(center);
   var maxD=Math.max(size.x,size.y,size.z)||1;
   var targetSz=CANDY_SIZE[id]||.16;
   var sc=targetSz/maxD;
   root.position.sub(center);
   var inner=new THREE.Group();
   inner.add(root);
   inner.scale.setScalar(sc);
   root.traverse(function(o){
    if(!o.isMesh)return;
    o.frustumCulled=false;
    o.castShadow=false;
    o.receiveShadow=false;
    o.userData.candyId=id;
    candyMeshes.push(o);
    var mats=Array.isArray(o.material)?o.material:[o.material];
    mats.forEach(boostCandyMaterial);
   });
   var slot=new THREE.Group();
   slot.position.set(0.07,0.05,-0.32);
   slot.scale.setScalar(.0001);
   slot.add(inner);
   orbitGroup.add(slot);
   var sgn=(idx%2===0)?1:-1;
   var item={upright:size.y>size.x,lean:sgn*(size.y>size.x?.05:.12),spin:0,age:0,w:1,
    id:id,idx:idx,slot:slot,inner:inner,radius:targetSz*.56,
    appear:0,hoverSc:1,late:current>.5, // догрузилась при открытой коробке: вылетает плавно
    angleOffset:(idx/total)*Math.PI*2,
    vrx:sgn*(.20+(idx%3)*.07),
    vry:(idx%3===1?-1:1)*(.42+(idx%4)*.08),
    vrz:-sgn*(.14+((idx+1)%3)*.05),
    bobF:.85+(idx%4)*.18,bobPh:idx*1.37
   };
   candyItems.push(item);
   candyById[id]=item;
   candiesLoaded++;
   try{R2.compile(S2,cam2)}catch(e){}
   done();
   });
  },function(e){console.error('Candy load error:',id,e);candiesMissing++;done()});
}

var _e=new THREE.Euler(),_q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_u=new THREE.Vector3();
// Поворот конфеты относительно положения «этикеткой к камере»
function faceCamera(it,x,y,z,order){
 _u.setFromMatrixColumn(cam.matrixWorld,1);
 it.inner.quaternion.setFromRotationMatrix(_m.lookAt(cam.position,it.slot.position,_u)).multiply(_q.setFromEuler(_e.set(x,y,z,order)));
}
// Компьютер: сначала конфета показывает этикетку, примерно через секунду начинает плавно раскручиваться
function spinUp(it,shown,dt){
 it.age=shown?it.age+dt:0;
 return smooth(.9,2.6,it.age)*dt;
}

var mobC=new THREE.Vector3(),mobR=new THREE.Vector3();
function stepCandies(dt){
 var mob=isMobileMode();
 var openK=smooth(.78,.99,current);
 var wantOpen=current>.82?1:0;

 // Затухание импульса прокрутки для орбиты и собственного вращения конфет
 orbitScrollVel*=Math.exp(-dt*4.2);
 candySpinBoost*=Math.exp(-dt*4.0);
 var baseSpeed=(hoverCandyId&&wantOpen&&!mob)?0.035:0.20;
 orbitSpeedCur+=(baseSpeed-orbitSpeedCur)*(1-Math.exp(-dt*5.5));
 orbitAngle+=dt*(orbitSpeedCur+orbitScrollVel);

 // Плавная интерполяция позиции мобильной карусели
 var diff=mobileIndex-mobilePos;
 mobilePos+=diff*(1-Math.exp(-dt*10.5));
 if(Math.abs(diff)<.001)mobilePos=mobileIndex;

 var cx=0.07,cz=-0.32;
 var N=CANDY_ORDER.length;
 if(mob){ // центр кадра в координатах сцены
  mobC.set(cx-0.02,MOB_Y,cz+0.12).project(cam);
  mobC.x=0;if(mobY!==null)mobC.y=1-2*mobY/innerHeight;
  mobC.unproject(cam);mobR.setFromMatrixColumn(cam.matrixWorld,0);
 }

 var anyVis=false;
 for(var i=0;i<candyItems.length;i++){
  var it=candyItems[i];
  var goal=wantOpen?1:0;
  var rate=wantOpen?(4.2+(it.idx%3)*.4):8.5;
  it.appear+=(goal-it.appear)*(1-Math.exp(-dt*rate));
  if(!wantOpen)it.late=false;
  var visK=it.late?it.appear:Math.max(it.appear,openK);
  if(visK<.002){
   it.appear=0;it.spin=it.age=0;it.w=1;
   it.slot.scale.setScalar(.0001);
   it.slot.position.set(cx,0.05,cz);
   continue;
  }
  anyVis=true;
  var e=1-Math.pow(1-Math.min(1,visK),3);

  if(mob){
   // Телефон: одна крупная конфета в центре, свайп влево/вправо выкатывает следующую/предыдущую
   var rel=it.idx-(mobilePos+mobileSwipeOffset);
   rel=((rel+N*100+N/2)%N)-N/2;
   var absR=Math.abs(rel);
   if(absR>1.45){
    it.spin=it.age=0;it.w=1;
    it.slot.scale.setScalar(.0001);
    continue;
   }
   var centerFade=Math.max(0,1-absR*.82);
   var mx=mobC.x+mobR.x*rel*0.34;
   var my=mobC.y+mobR.y*rel*0.34+Math.sin(clock*it.bobF+it.bobPh)*.013-absR*0.035;
   var mz=mobC.z+mobR.z*rel*0.34-absR*0.18;
   var arc=Math.sin(e*Math.PI)*.05;
   it.slot.position.set(
    mix(cx,mx,e),
    mix(0.05,my,e)+arc,
    mix(cz,mz,e)
   );
   var scMob=Math.max(.0001,e*(MOB_SC*centerFade+0.001));
   it.slot.scale.setScalar(scMob);
   if(e>.6&&absR<=.5)it.spin+=dt; // без паузы: вылетает этикеткой и сразу медленно вертится
   if(absR>.5){ // ушла с экрана: незаметно возвращается к этикетке, чтобы следующий свайп снова показал её
    it.w*=Math.exp(-dt*9);
    if(it.w<.01){it.spin=0;it.w=1}
   }else it.w=it.spin?Math.min(1,it.w+dt*3):1;
   var roll=it.spin*.55%(Math.PI*2),sway=Math.sin(it.spin*.5)*.35;
   if(roll>Math.PI)roll-=Math.PI*2;
   roll*=it.w;sway*=it.w;
   // невесомость: наклон и покачивание как у плавающего предмета, при вылете конфета доворачивается к зрителю
   var lean=(it.id==='santa'?.36:.16)+Math.sin(it.spin*.62)*.16*it.w,nod=Math.sin(it.spin*.8)*.24*it.w;
   if(it.upright)faceCamera(it,nod,roll+sway*.4-rel*1.1,lean,'ZXY');else faceCamera(it,roll,sway-rel*1.1,lean,'ZYX');
  }else{
   // Десктоп: экваториальная орбита над коробкой + вращение вокруг своих осей
   var cy=0.245,rx=0.365,rz=0.265,tilt=0.105;
   var a=orbitAngle+it.angleOffset;
   var ox=Math.cos(a)*rx;
   var oz=Math.sin(a)*rz;
   var oy=-Math.sin(a)*rz*tilt+Math.sin(clock*it.bobF+it.bobPh)*.016;
   var arcD=Math.sin(e*Math.PI)*.065;
   it.slot.position.set(
    mix(cx,cx+ox,e),
    mix(0.05,cy+oy,e)+arcD,
    mix(cz,cz+oz,e)
   );
   var hGoal=(hoverCandyId===it.id&&wantOpen)?1.18:1.0;
   it.hoverSc+=(hGoal-it.hoverSc)*(1-Math.exp(-dt*10));
   var scDesk=Math.max(.0001,e*it.hoverSc);
   it.slot.scale.setScalar(scDesk);
   it.spin+=spinUp(it,e>.95,dt)*(1+candySpinBoost*2.4);
   faceCamera(it,it.spin*it.vrx,it.spin*it.vry,it.lean+it.spin*it.vrz,'XYZ');
  }
 }
 orbitGroup.visible=anyVis;
}

API.isMobile=isMobileMode;
API.setHoverCandy=function(id){hoverCandyId=id||null};
API.getMobileCandyId=function(){
 var N=CANDY_ORDER.length;
 return CANDY_ORDER[((mobileIndex%N)+N)%N];
};
API.getMobileIndex=function(){
 var N=CANDY_ORDER.length;
 return ((mobileIndex%N)+N)%N;
};
API.getCandyCount=function(){return CANDY_ORDER.length};
API.stepMobileCandy=function(delta){
 mobileIndex+=delta;
 mobileSwipeOffset=0;
 if(API.onMobileCandyChange)API.onMobileCandyChange(API.getMobileCandyId(),API.getMobileIndex());
};
// радиус конфеты на телефоне, верх открытой коробки на экране и насколько конфета сейчас сдвинута свайпом
API.getMobileAnchor=function(){
 var c=new THREE.Vector3(0.05,MOB_Y,-0.20),p=c.clone().project(cam),q=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(.09*MOB_SC).add(c).project(cam),t=new THREE.Vector3(0.07,.13,-0.45).project(cam);
 return {r:Math.abs(q.x-p.x)*.5*innerWidth,box:(-t.y*.5+.5)*innerHeight,away:Math.abs(mobileIndex-mobilePos-mobileSwipeOffset)};
};
API.setMobileY=function(px){mobY=px};
API.setMobileSwipeOffset=function(off){mobileSwipeOffset=off};
API.spinOrbit=function(amount){
 orbitScrollVel=Math.max(-3.2,Math.min(3.2,orbitScrollVel+amount*4.8));
 candySpinBoost=Math.max(-4.5,Math.min(4.5,candySpinBoost+amount*5.6));
};

var _p0=new THREE.Vector3(),_p1=new THREE.Vector3(),_right=new THREE.Vector3(),_up=new THREE.Vector3();
API.getCandyRect=function(id){
 var it=candyById[id];
 if(!it||it.slot.scale.x<.02)return null;
 it.slot.getWorldPosition(_p0);
 _p1.copy(_p0).project(cam);
 var sx=(_p1.x*.5+.5)*innerWidth;
 var sy=(-_p1.y*.5+.5)*innerHeight;
 var scMul=it.slot.scale.x;
 _right.setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(it.radius*scMul);
 _up.setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(it.radius*scMul);
 var pr=_p1.copy(_p0).add(_right).project(cam);
 var rxPx=Math.abs((pr.x*.5+.5)*innerWidth-sx);
 var pu=_p1.copy(_p0).add(_up).project(cam);
 var ryPx=Math.abs((-_p1.y*.5+.5)*innerHeight-sy);
 var hw=Math.max(32,rxPx),hh=Math.max(32,ryPx);
 return {left:sx-hw,top:sy-hh,right:sx+hw,bottom:sy+hh,width:hw*2,height:hh*2};
};

API.pickCandy=function(clientX,clientY){
 if(!ready||current<.84||!candyItems.length)return null;
 // На телефоне выбираем активную центральную конфету по удобной зоне тапа
 if(isMobileMode()){
  var mid=API.getMobileCandyId(),mr=API.getCandyRect(mid);
  if(mr){
   var pad=34;
   if(clientX>=mr.left-pad&&clientX<=mr.right+pad&&clientY>=mr.top-pad&&clientY<=mr.bottom+pad)return mid;
  }
  return null;
 }
 // На десктопе: сначала точный Raycaster по 3D-мешам
 ptrNdc.x=(clientX/innerWidth)*2-1;
 ptrNdc.y=-(clientY/innerHeight)*2+1;
 raycaster.setFromCamera(ptrNdc,cam);
 var hits=raycaster.intersectObjects(candyMeshes,false);
 for(var i=0;i<hits.length;i++){
  var id=hits[i].object.userData.candyId;
  if(id&&candyById[id]&&candyById[id].slot.scale.x>.2)return id;
 }
 // Фолбэк по экранной близости (чтобы тонкие конфеты ребром тоже ловились безотказно)
 var bestId=null,bestDist=1e9,bestZ=1e9;
 for(var j=0;j<candyItems.length;j++){
  var it=candyItems[j];
  if(it.slot.scale.x<.2)continue;
  var r=API.getCandyRect(it.id);
  if(!r)continue;
  var cxp=(r.left+r.right)*.5,cyp=(r.top+r.bottom)*.5;
  var rad=Math.max(r.width,r.height)*.5+12;
  var d=Math.hypot(clientX-cxp,clientY-cyp);
  if(d<=rad){
   it.slot.getWorldPosition(_p0);
   var zDist=_p0.distanceTo(cam.position);
   if(zDist<bestZ||(Math.abs(zDist-bestZ)<.08&&d<bestDist)){
    bestZ=zDist;bestDist=d;bestId=it.id;
   }
  }
 }
 return bestId;
};


function basis(yaw,pitch){return new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))}
var endPos=new THREE.Vector3().fromArray(END.pos),endFwd=basis(END.yaw,END.pitch);
var endDist=new THREE.Vector3(0.07,.16,-0.32).sub(endPos).dot(endFwd),endAim=endPos.clone().addScaledVector(endFwd,endDist);
var startAim=new THREE.Vector3().fromArray(START.aim),aim=new THREE.Vector3();
function placeCamera(t){
 var yaw=mix(START.yaw,END.yaw,t),pitch=mix(START.pitch,END.pitch,t);
 var dist=Math.exp(mix(Math.log(START.dist),Math.log(endDist),t));
 var a=(1/dist-1/START.dist)/(1/endDist-1/START.dist);
 aim.lerpVectors(startAim,endAim,a);
 cam.position.copy(aim).addScaledVector(basis(yaw,pitch),-dist);
 cam.rotation.set(-pitch,yaw,END.roll*t,'YXZ');
}
function resize(){
 if(paused&&PHONE)return;
 force=3;
 var w=innerWidth,h=innerHeight,L=window.giftLayout(),k=L.u*L.s;
 R.setSize(w,h,false);
 cam.setViewOffset(1920*k,1080*k,-(L.ox+L.tx*L.u),-(L.oy+L.ty*L.u),w,h);
 R2.setSize(w,h,false);
 cam2.setViewOffset(1920*k,1080*k,-(L.ox+L.tx*L.u),-(L.oy+L.ty*L.u),w,h);
 fitFlakes();
}
addEventListener('resize',function(){resize();draw(0)});

var fc=document.createElement('canvas');fc.width=fc.height=64;var fx=fc.getContext('2d'),fg=fx.createRadialGradient(32,32,1,32,32,31);
fg.addColorStop(0,'rgba(255,255,255,1)');fg.addColorStop(.3,'rgba(255,255,255,.85)');fg.addColorStop(1,'rgba(255,255,255,0)');
fx.fillStyle=fg;fx.fillRect(0,0,64,64);var flakeTex=new THREE.CanvasTexture(fc);
// Падающий снег рисуется на своём лёгком холсте: большая 3D-сцена под ним может не перерисовываться
var snowC=document.getElementById('snow'),snowX=snowC.getContext('2d'),fall=[];
function makeFall(count,px,opacity,speed){
 for(var i=0,d=[];i<count;i++)d.push({x:Math.random()*2-1,y:Math.random()*2-1,v:speed*(.7+Math.random()*.6),ph:Math.random()*6.28,f:.4+Math.random()*.8});
 fall.push({d:d,px:px,a:opacity});
}
makeFall(150,5,.75,.085);makeFall(46,10,.6,.13);
var snowK=1;
function fitFlakes(){snowK=Math.min(devicePixelRatio||1,1.5);snowC.width=innerWidth*snowK;snowC.height=innerHeight*snowK}
function stepFall(dt,t){
 var w=snowC.width,h=snowC.height;snowX.clearRect(0,0,w,h);
 fall.forEach(function(l){
  var q=l.px*snowK;snowX.globalAlpha=l.a;
  for(var i=0;i<l.d.length;i++){var f=l.d[i];f.y-=f.v*dt*2;if(f.y<-1){f.y=1;f.x=Math.random()*2-1}
   snowX.drawImage(fc,((f.x+Math.sin(t*f.f+f.ph)*.015)*1.05+1)*.5*w-q/2,(1-f.y*1.05)*.5*h-q/2,q,q)}
 });
}
var PN=170,pg=new THREE.BufferGeometry(),pp=new Float32Array(PN*3),pv=[];
for(var i=0;i<PN;i++){var a=Math.random()*6.283,v=.12+Math.random()*.42;pv.push([Math.cos(a)*v,.16+Math.random()*.42,Math.sin(a)*v*.7,Math.cos(a)*.15,Math.sin(a)*.075])}
pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
var pmat=new THREE.PointsMaterial({color:0xffffff,map:flakeTex,size:.03,transparent:true,opacity:0,depthWrite:false,toneMapped:false});
var puff=new THREE.Points(pg,pmat);puff.visible=false;puff.frustumCulled=false;puff.renderOrder=4;S.add(puff);
function stepPuff(q){
 if(q<0||q>1.1){puff.visible=false;return}
 puff.visible=true;pmat.opacity=.95*Math.pow(1-q/1.1,1.3);
 var drag=(1-Math.exp(-3*q))/3*1.6;
 for(var i=0;i<PN;i++){var p=pv[i];pp[i*3]=0.07+p[3]+p[0]*drag;pp[i*3+1]=-.04+p[1]*drag-.32*q*q;pp[i*3+2]=-0.32+p[4]+.02+p[2]*drag}
 pg.attributes.position.needsUpdate=true;
}

var target=0,current=0,introDone=false,paused=false,landed=false;
var nightTarget=0,nightVal=0;
var cDayHemiS=new THREE.Color(0xcfe0ff),cNightHemiS=new THREE.Color(0x456ba8);
var cDayHemiG=new THREE.Color(0x9fb6dc),cNightHemiG=new THREE.Color(0x182644);
var cDaySun=new THREE.Color(0xffe0b0),cNightSun=new THREE.Color(0x8eb4ff);
var cDayFill=new THREE.Color(0xcfe5ff),cNightFill=new THREE.Color(0x3a5aa0);
var cDayFog=new THREE.Color(0xf4f2ee),cNightFog=new THREE.Color(0x13213e);
API.setNight=function(v){nightTarget=v?1:0};
API.progress=function(){return current};
API.introDone=function(){return introDone};
API.setPaused=function(v){if(paused===v)return;if(paused&&!v){last=now();paused=false;requestAnimationFrame(loop)}else paused=v;
 if(PHONE&&v){R.setSize(2,2,false);R2.setSize(2,2,false);snowC.width=snowC.height=2} // пока открыта игра, память сцены нужна ей
 else if(PHONE&&!v&&ready){resize();force=3;draw(0)}};
function push(d){
 if(!introDone||document.body.classList.contains('modal-open'))return;
 if(!isMobileMode()&&target>=.99&&d>0){
  API.spinOrbit(d*1.8);
  return;
 }
 var prev=target;
 target=clamp(target+d);
 if(!isMobileMode()&&target>.70){
  API.spinOrbit((target-prev)*1.4);
 }
}
addEventListener('wheel',function(e){
 if(e.ctrlKey)return;if(e.cancelable)e.preventDefault();
 var d=e.deltaY*(e.deltaMode===1?40:e.deltaMode===2?innerHeight:1);
 push(Math.max(-260,Math.min(260,d))/WHEEL_LENGTH);
},{passive:false});
var tVel=0,tT=0,glide=null; // скорость пальца и место, куда докатится сцена
var tStartX=null,tStartY=null,ty=null,tAxis=null,tMoved=false;
addEventListener('touchstart',function(e){
 glide=null;tVel=0;tT=e.timeStamp/1000;
 if(e.touches.length===1){
  tStartX=e.touches[0].clientX;
  tStartY=ty=e.touches[0].clientY;
  tAxis=null;tMoved=false;
 }else{
  tStartX=tStartY=ty=tAxis=null;
 }
},{passive:true});
addEventListener('touchmove',function(e){
 if(ty===null||e.touches.length!==1)return;
 if(document.body.classList.contains('modal-open'))return;
 var x=e.touches[0].clientX,y=e.touches[0].clientY;
 var dx=x-tStartX,dy=y-tStartY;
 if(!tAxis&&Math.hypot(dx,dy)>10){
  tMoved=true;
  tAxis=(isMobileMode()&&current>.86&&Math.abs(dx)>Math.abs(dy)*1.1)?'x':'y';
 }
 if(tAxis==='x'){
  if(e.cancelable)e.preventDefault();
  API.setMobileSwipeOffset(-dx/Math.max(220,innerWidth*.62));
 }else if(tAxis==='y'){
  if(e.cancelable)e.preventDefault();
  push((ty-y)/TOUCH_LENGTH);
  var tt=e.timeStamp/1000,dtv=Math.max(.004,tt-tT);tVel+=((ty-y)/TOUCH_LENGTH/dtv-tVel)*Math.min(1,dtv*22);tT=tt;
  ty=y;
 }
},{passive:false});
addEventListener('touchend',function(e){
 if(tAxis==='x'){
  var x=(e.changedTouches&&e.changedTouches[0])?e.changedTouches[0].clientX:tStartX;
  var dx=x-tStartX;
  if(dx<-36)API.stepMobileCandy(1);
  else if(dx>36)API.stepMobileCandy(-1);
  else API.setMobileSwipeOffset(0);
 }else if(tAxis==='y'&&introDone&&!document.body.classList.contains('modal-open')){
  var v=e.timeStamp/1000-tT>.12?0:Math.max(-3.5,Math.min(3.5,tVel)),to=clamp(target+v*.3);
  if(v>=0&&to>.5)to=1;else if(v<0&&to<.4)to=0; // за серединой сцена доезжает до конца сама
  glide=to;
 }
 tStartX=tStartY=ty=tAxis=null;
},{passive:true});
addEventListener('keydown',function(e){
 if(e.target.closest&&e.target.closest('button,a,input'))if(e.key===' '||e.key==='Enter')return;
 var d={ArrowDown:.1,PageDown:.3,' ':.3,ArrowUp:-.1,PageUp:-.3,End:1,Home:-1}[e.key];
 if(d&&!document.body.classList.contains('modal-open')){e.preventDefault();push(d)}
});

function now(){return performance.now()/1000}
var last=now(),clock=0,elapsed=-1;
function pose(){
 var SINK=-0.145;
 var y=SINK,rx=0,rz=0;
 if(elapsed<0)y=FALL_HEIGHT;
 else if(elapsed<FALL){var f=elapsed/FALL;y=FALL_HEIGHT*(1-f*f)+SINK*f*f;rx=.10*Math.sin(f*4)*(1-f);rz=.20*Math.sin(f*4.6)*(1-f)}
 else if(elapsed<FALL+SETTLE){var b=elapsed-FALL,e=Math.exp(-5.8*b);y=SINK+.028*e*Math.sin(8*b);rx=.026*Math.sin(b*12)*e;rz=.042*Math.sin(b*11)*e}
 drop.visible=elapsed>=0;drop.position.set(0.07,y,-0.32);drop.rotation.set(rx,0,rz);
 var q=elapsed-FALL;
 snowU.uTime.value=Math.max(0,q);snowU.uHit.value=q>0&&q<1.3?Math.exp(-2.2*q):0;
 stepPuff(q);
 var p=current;
 placeCamera(smooth(0,1,p));
 setOpen(clamp((p-OPEN_FROM)/(OPEN_TO-OPEN_FROM)));
}
var nightThings=[lamp1Light,lamp2Light,cabinLight,boxWarmLight,lamp1Glow,lamp2Glow,cabinGlow];
function applyNight(n){
 if(nightThings[0].visible!==n>0)nightThings.forEach(function(o){o.visible=n>0}); // днём не тратим на них кадр
 snowU.uNight.value=n;
 hemi.color.copy(cDayHemiS).lerp(cNightHemiS,n);
 hemi.groundColor.copy(cDayHemiG).lerp(cNightHemiG,n);
 hemi.intensity=mix(.55,0.50,n);
 sun.color.copy(cDaySun).lerp(cNightSun,n);
 sun.intensity=mix(3.8,0.68,n);
 fill.color.copy(cDayFill).lerp(cNightFill,n);
 fill.intensity=mix(.28,0.32,n);
 rim.intensity=mix(.9,.35,n);
 S.fog.color.copy(cDayFog).lerp(cNightFog,n);
 S.fog.near=mix(6.2,5.2,n);S.fog.far=mix(15.0,13.5,n);
 S.environmentIntensity=mix(.30,0.16,n);
 R.toneMappingExposure=mix(1.12,0.95,n);
 var fl=1+0.045*Math.sin(clock*4.3)+0.025*Math.sin(clock*10.7);
 lamp1Light.intensity=3.4*n*fl;
 lamp2Light.intensity=1.9*n*(1+0.04*Math.sin(clock*5.1+1.2));
 cabinLight.intensity=2.8*n*(1+0.03*Math.sin(clock*3.4+2.1));
 boxWarmLight.intensity=0.68*n;
 lamp1Glow.material.opacity=0.92*n*fl;
 lamp2Glow.material.opacity=0.80*n;
 cabinGlow.material.opacity=0.62*n;
 for(var i=0;i<envMats.length;i++)envMats[i].emissive.setRGB(mix(0.03,0.008,n),mix(0.04,0.014,n),mix(0.06,0.032,n));
}
var shadowKey='',sceneKey='',force=3; // force: сколько кадров рисовать в любом случае
function draw(dt){if(!ready)return;stepFall(dt,clock);pose();
 var key=[drop.visible,drop.position.y,drop.rotation.x,drop.rotation.z,lastOpen,nightVal].join();
 var full=[key,current,nightVal>0?clock:0,puff.visible?clock:0,snowU.uHit.value].join();
 if(key!==shadowKey){shadowKey=key;R.shadowMap.needsUpdate=true}
 stepCandies(dt);applyNight(nightVal);
 // коробка и пейзаж рисуются, только пока что-то движется; дальше кадр просто остаётся на экране
 if(full!==sceneKey||force>0){sceneKey=full;if(force>0)force--;R.render(S,cam)}
 if(orbitGroup.visible){cam2.position.copy(cam.position);cam2.rotation.copy(cam.rotation);cam2.updateMatrixWorld();R2.render(S2,cam2);r2Cleared=false;}else if(!r2Cleared){R2.clear();r2Cleared=true;}}
document.addEventListener('visibilitychange',function(){force=3});
function loop(){
 if(paused||API.manual)return;requestAnimationFrame(loop);
 var t=now(),dt=Math.min(.05,t-last);last=t;clock+=dt;
 if(!ready)return;
 if(reduce)elapsed=FALL+SETTLE;
 else if(elapsed>=0||(t-readyAt>.75&&!(pendingCandies()&&t-readyAt<2)))elapsed=elapsed<0?0:elapsed+dt;
 step(dt);draw(dt);
}
function step(dt){
 if(!landed&&elapsed>=FALL){landed=true;if(API.onLanded)API.onLanded()}
 if(!introDone&&elapsed>=FALL+SETTLE*.6)introDone=true;
 if(glide!==null){target+=(glide-target)*(1-Math.exp(-dt*4.5));if(Math.abs(glide-target)<.002){target=glide;glide=null}}
 current+=(target-current)*(1-Math.exp(-dt*(isMobileMode()?7:5.2)));
 if(Math.abs(target-current)<.0006)current=target;
 nightVal+=(nightTarget-nightVal)*(1-Math.exp(-dt*3.4));
 if(Math.abs(nightTarget-nightVal)<.0005)nightVal=nightTarget;
}
API.set=function(el,p){API.manual=true;elapsed=el;target=current=p;landed=el>=FALL;introDone=el>=FALL+SETTLE*.6;if(landed&&API.onLanded)API.onLanded();draw(0)};
parseCandy(0,function(){loadedCandy=true;checkReady()});
loop();

})();

