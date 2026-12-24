// Наведение на кнопки: форма плавно переходит в овал,
// а по кнопке с текстом едет бегущая строка, как на «Команде Tuman».
// Сама надпись кнопки не меняется: поверх неё едет копия, спрятанная в shadow root,
// поэтому код, который читает или меняет текст кнопки, ничего не замечает.
(function(){
if(!window.matchMedia||!matchMedia('(hover: hover) and (pointer: fine)').matches||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var GAP=28,SPEED=74; // отступ между повторами и скорость, как у «Команды Tuman»
var css=document.createElement('style');
css.textContent='.mq-on{-webkit-text-fill-color:transparent!important}.mq-on>*:not(.mq):not(.mq-shape){visibility:hidden!important}'+
 '.mq{position:absolute!important;inset:0!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;border-radius:0!important;overflow:hidden!important;display:block!important;pointer-events:none!important;visibility:visible!important;opacity:1!important;transform:none!important}'+
 '[data-flat]>.mq{border-radius:inherit!important}'+
 '.mq-b{-webkit-background-clip:text!important;background-clip:text!important;overflow:visible!important;isolation:isolate;box-shadow:none!important;-webkit-mask-image:none!important;mask-image:none!important}.mq-line{border-color:transparent!important}'+
 '.mq-shape{position:absolute!important;inset:0!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;display:block!important;pointer-events:none!important;visibility:visible!important;opacity:1!important;transform:none!important;z-index:-1!important}';
document.head.appendChild(css);

// ---------- форма ----------
var NS='http://www.w3.org/2000/svg',live=[];
function alpha(c){var m=/rgba?\(([^)]+)\)/.exec(c);if(!m)return 1;var v=m[1].split(/[ ,\/]+/);return v.length>3?+v[3]:1}
// k: 0 обычная кнопка, 1 овал с мягко заострёнными краями. Ширина не меняется, поэтому соседние кнопки не задевает
var N=44;
function outline(w,h,r,k){
 var H=w<h*1.35?h*.42:h/2+Math.min(5,h*.11),top=[],bot=[],m=h/2;
 for(var i=0;i<=N;i++){
  var u=-Math.cos(Math.PI*i/N),x=(u+1)*w/2,e=Math.min(x,w-x);
  var a=e<r?m-r+Math.sqrt(Math.max(0,r*r-(r-e)*(r-e))):m,y=a+(H*Math.pow(Math.max(0,1-u*u),.58)-a)*k;
  x=x.toFixed(2);top.push(x+' '+(m-y).toFixed(2));bot.unshift(x+' '+(m+y).toFixed(2));
 }
 return 'M'+top.concat(bot).join('L')+'Z';
}
var ICON='.dbtn,.mini-btn,.effect-option,.brush'; // значки в меню просто чуть подрастают
function shape(b){
 for(var i=0;i<live.length;i++)if(live[i].b===b)return live[i];
 var cs=getComputedStyle(b),o={b:b,k:0,to:0,z:false,pos:false,line:parseFloat(cs.borderTopWidth)||0,color:cs.borderTopColor};
 if(cs.borderTopStyle==='none'||!alpha(o.color))o.line=0;
 o.r=Math.min(parseFloat(cs.borderTopLeftRadius)*(/%/.test(cs.borderTopLeftRadius)?b.offsetWidth/100:1)||0,b.offsetWidth/2,b.offsetHeight/2);
 if(cs.position==='static'){b.style.position='relative';o.pos=true}
 if(cs.zIndex==='auto'){b.style.zIndex=1;o.z=true}
 var s=o.el=document.createElement('span'),root=s.attachShadow({mode:'open'}),svg=document.createElementNS(NS,'svg');
 s.className='mq-shape';s.setAttribute('aria-hidden','true');svg.setAttribute('style','position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;display:block');
 o.path=document.createElementNS(NS,'path');svg.appendChild(o.path);root.appendChild(svg);
 b.classList.add('mq-b');if(o.line)b.classList.add('mq-line');b.appendChild(s);live.push(o);return o;
}
var ticking=false,last=0;
function tick(t){
 var dt=Math.min(.05,(t-last)/1000);last=t;
 live=live.filter(function(o){
  var b=o.b;
  o.k+=(o.to-o.k)*(1-Math.exp(-dt*(o.to?11:14)));if(Math.abs(o.to-o.k)<.004)o.k=o.to;
  if(!b.isConnected||(!o.to&&!o.k)){
   var nm=b.querySelector('.note-marq');if(nm)nm.style.clipPath='';
   o.el.remove();b.classList.remove('mq-b','mq-line');if(o.pos)b.style.position='';if(o.z)b.style.zIndex='';
   if(!b.getAttribute('class'))b.removeAttribute('class');if(!b.getAttribute('style'))b.removeAttribute('style');return false}
  if(!o.el.isConnected)b.appendChild(o.el); // код кнопки переписал её содержимое
  var bl=o.line,w=b.offsetWidth-bl,h=b.offsetHeight-bl,bg=getComputedStyle(b).backgroundColor,a=alpha(bg);
  var d=outline(w,h,Math.max(0,o.r-bl/2),o.k);
  var run=b===cur&&layer||b.querySelector('.note-marq'); // строка не вылезает за овал
  if(run)run.style.clipPath=o.to||o.k?'path("'+d+'")':'';
  o.path.setAttribute('d',d);o.path.setAttribute('transform','translate('+(-bl/2)+' '+(-bl/2)+')');
  o.path.setAttribute('fill',a?bg:'none');if(bl){o.path.setAttribute('stroke',o.color);o.path.setAttribute('stroke-width',bl)}
  return true;
 });
 if(live.length)requestAnimationFrame(tick);else ticking=false;
}
function inflate(b,on){
 if(on){if(!b.matches(ICON)&&!b.hasAttribute('data-flat'))shape(b).to=1}else live.forEach(function(o){if(o.b===b)o.to=0});
 if(!ticking&&live.length){ticking=true;last=performance.now();requestAnimationFrame(tick)}
}
function ours(n){return n.nodeType===1&&(n.classList.contains('mq')||n.classList.contains('mq-shape'))}

// ---------- бегущая строка ----------
var cur=null,layer=null,fixed=false,watch=null,held=null; // held: кнопка бежит и без курсора на ней
function copy(node){
 if(node.nodeType===3)return document.createTextNode(node.nodeValue);
 if(node.nodeType!==1||ours(node))return null;
 var c=node.cloneNode(false),cs=getComputedStyle(node);
 if(cs.display==='none'||cs.position==='absolute')return null;
 c.removeAttribute('id');c.removeAttribute('class');
 for(var i=0;i<cs.length;i++){var k=cs[i];if(k!=='visibility'&&k.indexOf('transition')!==0&&k!=='-webkit-text-fill-color')c.style.setProperty(k,cs.getPropertyValue(k))}
 for(var n=node.firstChild;n;n=n.nextSibling){var x=copy(n);if(x)c.appendChild(x)}
 return c;
}
// границы содержимого: null, если это не надпись в одну строку
function content(b){
 if(!/[A-Za-zА-Яа-яЁё]{2}/.test(b.textContent))return null;
 var r=document.createRange(),q=[];
 for(var n=b.firstChild;n;n=n.nextSibling)if(!ours(n)){r.selectNode(n);q.push.apply(q,r.getClientRects())}
 var a=q.filter(function(q){return q.width>1&&q.height>1});if(!a.length)return null;
 var l=1e9,rt=-1e9,mid=null,ok=true;
 a.forEach(function(q){l=Math.min(l,q.left);rt=Math.max(rt,q.right);var m=(q.top+q.bottom)/2;if(mid===null)mid=m;else if(Math.abs(m-mid)>8)ok=false});
 return ok?{l:l,r:rt}:null;
}
function build(){
 var b=cur,cs=getComputedStyle(b),box=content(b);if(!box)return false;
 var R=b.getBoundingClientRect(),k=R.width/(b.offsetWidth||1)||1; // кнопка может быть увеличена при наведении
 var w=(box.r-box.l)/k,left=(box.l-R.left)/k-b.clientLeft,step=w+GAP,n=Math.ceil((b.clientWidth+step)/step)+2;
 var before=Math.ceil((left+GAP)/step),x0=left-before*step;
 layer=document.createElement('span');layer.className='mq';layer.setAttribute('aria-hidden','true');
 var root=layer.attachShadow({mode:'open'}),track=document.createElement('span');
 track.style.cssText='position:absolute;top:0;bottom:0;left:0;display:flex;align-items:center;width:max-content;white-space:nowrap;will-change:transform;-webkit-text-fill-color:currentcolor';
 var gap=/flex|grid/.test(cs.display)?cs.columnGap:'normal';
 for(var i=0;i<n+before;i++){
  var it=document.createElement('span');
  it.style.cssText='display:flex;align-items:center;justify-content:center;flex:0 0 auto;white-space:pre;width:'+step+'px;margin-left:'+(i?0:-GAP/2)+'px;column-gap:'+gap;
  for(var c=b.firstChild;c;c=c.nextSibling){if(c.nodeType===3&&!c.nodeValue.trim())continue;var x=copy(c);if(x){if(x.nodeType===3)x.nodeValue=x.nodeValue.trim();it.appendChild(x)}}
  track.appendChild(it);
 }
 root.appendChild(track);
 if(!/[A-Za-zА-Яа-яЁё]{2}/.test(track.textContent)){layer=null;return false} // только значок, подпись скрыта
 if(cs.position==='static'){b.style.position='relative';fixed=true}
 b.appendChild(layer);b.classList.add('mq-on');
 track.animate([{transform:'translateX('+x0+'px)'},{transform:'translateX('+(x0-step)+'px)'}],{duration:step/SPEED*1000,iterations:Infinity});
 return true;
}
function clear(){
 if(watch){watch.disconnect();watch=null}
 if(layer){layer.remove();layer=null}
 if(cur){cur.classList.remove('mq-on');if(fixed&&!cur.classList.contains('mq-b'))cur.style.position='';if(!cur.getAttribute('class'))cur.removeAttribute('class')}
 fixed=false;
}
function start(b){
 cur=b;inflate(b,true);
 if(b.classList.contains('note-tag'))return; // у неё своя бегущая строка
 if(!build())clear();
 // надпись сменилась под курсором («Поделиться» → «Готовлю…»): строка едет уже с новой
 watch=new MutationObserver(function(ms){
  if(ms.every(function(m){return m.type==='childList'&&[].every.call(m.addedNodes,ours)&&[].every.call(m.removedNodes,ours)}))return;
  var x=cur;clear();cur=x;start(x)});
 watch.observe(b,{childList:true,characterData:true,subtree:true});
}
function stop(){inflate(cur,false);clear();cur=null}
document.addEventListener('pointerover',function(e){
 var b=e.pointerType!=='touch'&&e.target.closest?e.target.closest('button,[role=button],a.btn,label.cam-native'):null;
 if(b&&(b.disabled||b.offsetHeight>110))b=null; // большие области-кнопки не трогаем
 if(!b)b=held;
 if(b===cur)return;
 if(cur)stop();
 if(b)start(b);
},true);
document.documentElement.addEventListener('pointerleave',function(){if(cur)stop()});
window.GiftMarquee={hold:function(b){
 if(held===b)return;var was=held;held=b;
 if(b){if(cur!==b){if(cur)stop();start(b)}}else if(cur&&cur===was&&!cur.matches(':hover'))stop();
}};
// кнопку убрали или скрыли под курсором
setInterval(function(){if(cur&&(!cur.isConnected||!cur.getClientRects().length||(cur!==held&&!cur.matches(':hover'))))stop()},400);
})();
