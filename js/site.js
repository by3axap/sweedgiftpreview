// Логотип, 3D-конфеты, окно с названием и запуск игр.
(function(){
var $=function(id){return document.getElementById(id)};
var body=document.body,scene=window.GiftScene,tip=$('tip'),tipText=$('tipText'),tipCta=$('tipCta'),tipBtn=$('tipBtn');
var glCanvas=$('gl');
var candyBtnById={};
[].slice.call(document.querySelectorAll('.candy')).forEach(function(c){candyBtnById[c.dataset.id]=c});

// коробка упала: сверху появляется логотип «Сладкий подарок»
scene.onLanded=function(){$('logo').classList.add('in')};
scene.onFail=function(){if($('load'))$('load').textContent='Не получилось загрузить 3D-сцену. Обновите страницу.'};

// кот больше не нужен: анимация не должна крутиться под сценой
scene.onReady=function(){setTimeout(function(){$('load').remove()},700)};
// прокрутка дошла до раскрытия: конфеты активны; при возврате назад прячутся
var open=false;
(function tick(){
 requestAnimationFrame(tick);
 var p=scene.progress();
 if(!open&&p>.90){
  open=true;body.classList.add('open');
 }else if(open&&p<.84){
  open=false;body.classList.remove('open');hideTip(true);
 }
 if(scene.isMobile())mobTip();
 else if(activeId&&tip&&tip.classList.contains('on'))placeById(activeId);
})();

// ---------- окно с названием (десктоп, следит за 3D-конфетой на орбите) ----------
var activeId=null,timer=null,hoveringTip=false;
// эмодзи кнопок подгружаем заранее, чтобы они не мигали
setTimeout(function(){Object.keys(candyBtnById).forEach(function(id){new Image().src='img/emoji/'+id+'.webp'})},1200);
function fillTip(id){
 var c=candyBtnById[id];
 tipText.textContent=c.dataset.name;$('tipSub').textContent=c.dataset.text;
 tipCta.textContent=c.dataset.cta;$('tipEmo').src='img/emoji/'+id+'.webp';
}
// телефон: плашка текущей конфеты; при свайпе гаснет и появляется уже с новой
var mobId=null;
function mobTip(){
 var on=open&&!body.classList.contains('modal-open');
 tip.classList.toggle('on',on);
 if(!on){if(mobId){mobId=null;tip.style.cssText=''}return}
 var id=scene.getMobileCandyId(),a=scene.getMobileAnchor();
 if(id!==mobId){mobId=activeId=id;fillTip(id);tip.classList.remove('below')}
 var k=Math.max(0,1-a.away*2.4);
 tip.style.opacity=k;tip.style.pointerEvents=k>.6?'auto':'none';
 // конфета чуть выше центра экрана: на полпути между ним и серединой пустого места от логотипа до коробки
 scene.setMobileY((innerHeight/2+($('logo').getBoundingClientRect().bottom+a.box)/2)/2);
 // подпись поверх коробки над жёлтой плашкой; остаётся там же, когда плашку закрыли
 tip.style.left=Math.round((innerWidth-tip.offsetWidth)/2)+'px';
 tip.style.top=note.offsetTop-10-tip.offsetHeight+'px';
}
function placeById(id){
 if(!tip)return;
 var r=scene.getCandyRect?scene.getCandyRect(id):null;
 if(!r)return;
 var tw=tip.offsetWidth,th=tip.offsetHeight,gap=12;
 var x=Math.max(10,Math.min(innerWidth-tw-10,r.left+r.width/2-tw/2));
 var y=r.top-th-gap,below=y<10;
 if(below)y=Math.min(innerHeight-th-10,r.bottom+gap);
 tip.classList.toggle('below',below);tip.style.left=x+'px';tip.style.top=y+'px';
}
function showTip(id){
 clearTimeout(timer);
 if(!open||body.classList.contains('modal-open'))return;
 if(scene.isMobile&&scene.isMobile())return;
 var c=candyBtnById[id];if(!c||!tip)return;
 activeId=id;
 if(scene.setHoverCandy)scene.setHoverCandy(id);
 fillTip(id);
 placeById(id);tip.classList.add('on');
 if(window.GiftMarquee)GiftMarquee.hold(tipBtn);
}
function hideTip(now){
 clearTimeout(timer);
 if(scene.isMobile()&&open)return; // на телефоне плашкой управляет mobTip
 var go=function(){
  if(tip)tip.classList.remove('on');
  if(window.GiftMarquee)GiftMarquee.hold(null);
  activeId=null;
  if(scene.setHoverCandy)scene.setHoverCandy(null);
  if(glCanvas)document.body.style.cursor='';
 };
 if(now===true)go();else timer=setTimeout(function(){if(!hoveringTip)go()},220);
}

var lastHoverId=null,downX=0,downY=0,downTime=0;
if(glCanvas){
 window.addEventListener('pointermove',function(e){
  if(e.target&&e.target.closest&&e.target.closest('#tip,#app,#noteSig,#noteClose,#logoLink'))return;
  if(e.pointerType==='touch'||!open||body.classList.contains('modal-open'))return;
  if(scene.isMobile&&scene.isMobile())return;
  var id=scene.pickCandy?scene.pickCandy(e.clientX,e.clientY):null;
  document.body.style.cursor=id?'pointer':'';
  if(id!==lastHoverId){
   lastHoverId=id;
   if(id)showTip(id);
   else if(!hoveringTip)hideTip();
  }
 });
 glCanvas.addEventListener('pointerleave',function(){
  lastHoverId=null;
  document.body.style.cursor='';
  if(!hoveringTip)hideTip();
 });
 window.addEventListener('pointerdown',function(e){
  if(e.target&&e.target.closest&&e.target.closest('#tip,#app,#noteSig,#noteClose,#logoLink'))return;
  downX=e.clientX;downY=e.clientY;downTime=performance.now();
 });
 window.addEventListener('pointerup',function(e){
  if(e.target&&e.target.closest&&e.target.closest('#tip,#app,#noteSig,#noteClose,#logoLink'))return;
  if(!open||body.classList.contains('modal-open'))return;
  // Игнорируем свайп/перетаскивание
  if(Math.hypot(e.clientX-downX,e.clientY-downY)>14)return;
  if(performance.now()-downTime>550)return;
  var id=scene.pickCandy?scene.pickCandy(e.clientX,e.clientY):null;
  if(!id){hideTip(true);return;}
  e.stopPropagation();
  openGame(id);
 });
}
if(tip){
 tip.addEventListener('pointerenter',function(){hoveringTip=true;clearTimeout(timer)});
 tip.addEventListener('pointerleave',function(e){hoveringTip=false;if(e.pointerType!=='touch')hideTip()});
}
if(tip)tip.addEventListener('click',function(e){if(scene.isMobile()&&activeId){e.stopPropagation();openGame(activeId)}});
if(tipBtn)tipBtn.addEventListener('click',function(e){e.stopPropagation();if(activeId)openGame(activeId)});
document.addEventListener('click',function(e){if(tip&&!tip.contains(e.target)&&e.target!==glCanvas)hideTip(true)});
addEventListener('resize',function(){if(activeId)placeById(activeId)});

// ---------- айфон: размеры страницы возвращаются сами ----------
// Safari увеличивает страницу при вводе текста и щипке, сдвигает её под клавиатуру и не всегда сообщает
// новый размер после системного меню. Здесь масштаб возвращается к обычному, а вёрстка считается заново.
var meta=document.querySelector('meta[name=viewport]'),metaText=meta.content,seenW=innerWidth,seenH=innerHeight,zoomTry=0;
addEventListener('resize',function(){seenW=innerWidth;seenH=innerHeight});
function settle(){
 var a=document.activeElement,v=window.visualViewport,playing=app&&app.classList.contains('on');
 if(!playing&&a&&a!==body&&a.blur&&a.tagName==='IFRAME')a.blur();
 if(!playing&&(scrollX||scrollY||document.documentElement.scrollTop||body.scrollTop)){scrollTo(0,0);document.documentElement.scrollTop=body.scrollTop=0}
 if(v&&v.scale>1.01&&!playing&&zoomTry<6){ // новое значение meta заставляет Safari пересчитать масштаб
  zoomTry++;meta.content=metaText+', minimum-scale=1'+(zoomTry%2?'':'.0');
  setTimeout(function(){meta.content=metaText;settle()},260);return}
 if(v&&v.scale<=1.01)zoomTry=0;
 if(innerWidth!==seenW||innerHeight!==seenH)dispatchEvent(new Event('resize'));
}
['focus','pageshow','orientationchange'].forEach(function(n){addEventListener(n,function(){setTimeout(settle,120);setTimeout(settle,700)})});
document.addEventListener('visibilitychange',function(){if(!document.hidden){setTimeout(settle,120);setTimeout(settle,700)}});
if(window.visualViewport){var vt=0;visualViewport.addEventListener('resize',function(){clearTimeout(vt);vt=setTimeout(settle,250)})}
document.addEventListener('gesturestart',function(e){e.preventDefault()},{passive:false});
document.addEventListener('touchmove',function(e){if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});

// ---------- игра на весь экран ----------
var WAIT={santa:1,sibir:1},ready=false; // игры с долгой загрузкой 3D
var app=$('app'),closeBtn=$('appClose'),frame=null,cleanup=null,pauseTimer=null;
function openGame(id){
 var c=candyBtnById[id];if(!c||!app||app.classList.contains('on'))return;
 clearTimeout(cleanup);if(frame){try{frame.contentWindow.postMessage('gift:bye','*')}catch(e){}var old=frame;setTimeout(function(){old.remove()},60)}
 var r=scene.getCandyRect?scene.getCandyRect(id):null;
 app.style.setProperty('--cx',(r?(r.left+r.width/2):innerWidth/2)+'px');
 app.style.setProperty('--cy',(r?(r.top+r.height/2):innerHeight/2)+'px');
 frame=document.createElement('iframe');frame.name='gift-game';frame.title=c.dataset.title;
 frame.setAttribute('allow','camera *; microphone *; fullscreen; autoplay; clipboard-write; web-share; gyroscope; accelerometer');
 var f=frame,opened=performance.now();ready=false;
 // кот виден минимум один полный цикл; тяжёлые игры сами сообщают, что готовы (gift:ready)
 f.onload=function(){(function wait(){
  if(f!==frame)return;
  var t=performance.now()-opened;
  if(t<1800||(WAIT[id]&&!ready&&t<15000)){setTimeout(wait,60);return}
  f.classList.add('ready');f.contentWindow.postMessage('gift:go','*');
  if(app.classList.contains('on')){f.focus();try{f.contentWindow.focus()}catch(e){}}
 })()};
 f.src=c.dataset.app+'?v=20261224end31';app.classList.remove('end');app.classList.toggle('card',id==='maska'||id==='sufle');setHash(id);app.insertBefore(f,closeBtn);
 app.setAttribute('aria-label',c.dataset.title);app.setAttribute('aria-hidden','false');
 hideTip(true);body.classList.add('modal-open');
 app.offsetWidth;app.classList.add('on');
 clearTimeout(pauseTimer);pauseTimer=setTimeout(function(){scene.setPaused(true)},800);
}
// ссылка на конкретную игру: адрес сайта + #bounty, #santa и т. д.
function setHash(id){try{history.replaceState(null,'',id?'#'+id:location.pathname+location.search)}catch(e){}}
function openFromHash(){var id=location.hash.slice(1);if(candyBtnById[id])openGame(id)}
addEventListener('hashchange',openFromHash);
setTimeout(openFromHash,0);
// превью Claude перезагружает страницу после разрешения камеры: возвращаемся в ту же игру
setTimeout(function(){try{var v=(sessionStorage.getItem('gift-cam')||'').split(' ');sessionStorage.removeItem('gift-cam');
 if(!location.hash&&candyBtnById[v[0]]&&Date.now()-v[1]<120000)openGame(v[0])}catch(e){}},0);
function closeGame(){
 if(!app||!app.classList.contains('on'))return;
 clearTimeout(pauseTimer);scene.setPaused(false);
 if(frame)try{frame.contentWindow.postMessage('gift:blur','*')}catch(e){}
 [0,350,900,1600].forEach(function(t){setTimeout(settle,t)});
 setHash('');app.classList.remove('on');app.setAttribute('aria-hidden','true');body.classList.remove('modal-open');
 var f=frame;setTimeout(function(){try{f.contentWindow.postMessage('gift:bye','*')}catch(e){}},460); // игра отдаёт видеопамять и камеру
 cleanup=setTimeout(function(){if(f)f.remove();if(frame===f)frame=null},620);
 window.focus();
}
if(closeBtn)closeBtn.addEventListener('click',function(e){e.stopPropagation();closeGame()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(app&&app.classList.contains('on'))closeGame();else hideTip(true)}});
addEventListener('message',function(e){if(!frame||e.source!==frame.contentWindow)return;
 if(e.data==='gift:close')closeGame();
 else if(e.data==='gift:ready')ready=true;
 else if(e.data==='gift:end-on')app.classList.add('end');
 else if(e.data==='gift:end-off')app.classList.remove('end')});

// ---------- всплывающая плашка после появления всех конфет ----------
var note=$('note'),noteClose=$('noteClose'),noteTimer=null,noteDismissed=false;
if(note){
 if(noteClose)noteClose.addEventListener('click',function(e){e.stopPropagation();noteDismissed=true;note.classList.remove('in')});
 var _wasOpen=false;
 (function watchNote(){
  requestAnimationFrame(watchNote);
  var isOpen=body.classList.contains('open');
  if(isOpen&&!_wasOpen){
   _wasOpen=true;
   if(!noteDismissed){
    clearTimeout(noteTimer);
    noteTimer=setTimeout(function(){if(body.classList.contains('open')&&!noteDismissed)note.classList.add('in')},1150);
   }
  }else if(!isOpen&&_wasOpen){
   _wasOpen=false;
   clearTimeout(noteTimer);
   note.classList.remove('in');
   noteDismissed=false;
  }
 })();

 var noteSig=document.getElementById('noteSig'),kissBox=document.getElementById('kisses');
 if(noteSig&&kissBox){
  var kissHover=false,kissBusy=false,kissTimer=0,kissIdx=0;
  var paths=[
   [-155,-45,-14],
   [-195,28,12],
   [-130,-88,-22],
   [-220,-12,8],
   [-165,52,-18]
  ];
  function spawnOneKiss(){
   if(kissBusy)return;
   var r=noteSig.getBoundingClientRect();
   if(!r.width)return;
   kissBusy=true;
   var el=document.createElement('span');
   el.className='kiss';
   el.textContent='\u{1F48B}';
   var sz=66;
   el.style.fontSize=sz+'px';
   var mobile=innerWidth<=520;
   var p=paths[kissIdx++%paths.length];
   var x0=r.left+r.width*(.28+Math.random()*.24)-sz*.5;
   var y0=r.top+r.height*.5-sz*.5;
   var dx=mobile?((Math.random()-.5)*110):(p[0]+(Math.random()-.5)*28);
   var dy=mobile?-(105+Math.random()*55):(p[1]+(Math.random()-.5)*24);
   var x1=x0+dx*.74,y1=y0+dy*.74;
   var x2=x0+dx,y2=y0+dy;
   var baseRot=p[2]+(Math.random()-.5)*10;
   var dur=950;
   el.style.setProperty('--x0',x0.toFixed(1)+'px');
   el.style.setProperty('--y0',y0.toFixed(1)+'px');
   el.style.setProperty('--x1',x1.toFixed(1)+'px');
   el.style.setProperty('--y1',y1.toFixed(1)+'px');
   el.style.setProperty('--x2',x2.toFixed(1)+'px');
   el.style.setProperty('--y2',y2.toFixed(1)+'px');
   el.style.setProperty('--r0',(baseRot-10).toFixed(1)+'deg');
   el.style.setProperty('--r1',baseRot.toFixed(1)+'deg');
   el.style.setProperty('--r2',(baseRot+8).toFixed(1)+'deg');
   el.style.setProperty('--dur',(dur/1000).toFixed(2)+'s');
   kissBox.appendChild(el);
   clearTimeout(kissTimer);
   kissTimer=setTimeout(function(){
    el.remove();
    kissBusy=false;
    if(kissHover)spawnOneKiss();
   },dur);
  }
  noteSig.addEventListener('mouseenter',function(){
   kissHover=true;
   spawnOneKiss();
  });
  noteSig.addEventListener('mouseleave',function(){
   kissHover=false;
  });
  noteSig.addEventListener('click',function(e){
   e.stopPropagation();
   spawnOneKiss();
  });
 }
}

})();
