// Панели настроек: поля ввода сами подстраиваются под текст, чтобы внутри не появлялась прокрутка
(function(){
var pop=document.getElementById('popover');if(!pop)return;
var areas=[].slice.call(pop.querySelectorAll('textarea'));
function fit(t){if(!t.offsetParent)return;t.style.height='auto';t.style.height=t.scrollHeight+'px'}
function all(){areas.forEach(fit)}
areas.forEach(function(t){t.rows=1;t.addEventListener('input',function(){fit(t)})});
new MutationObserver(all).observe(pop,{attributes:true,subtree:true,attributeFilter:['hidden']});
addEventListener('resize',all);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(all);
})();

// Мышь: панель открывается при наведении на значок и прячется, когда курсор ушёл. Телефон: по касанию, как раньше.
// Игра даёт: buttons (значки с панелями), show(значок), hide(), isOpen()
var PanelHover=window.PanelHover={mouse:false,bind:function(g){
 var pop=document.getElementById('popover'),openT=0,closeT=0,over=false,pressed=false,colour=false,settled=false,mx=-1,my=-1;
 addEventListener('pointermove',function(e){mx=e.clientX;my=e.clientY},true);
 function field(){var a=document.activeElement;return !!a&&pop.contains(a)&&(a.tagName==='TEXTAREA'||a.type==='text')}
 function stay(){clearTimeout(closeT);closeT=0}
 function leave(){
  over=false;clearTimeout(openT);stay();
  if(!g.isOpen()||pressed||colour)return;          // тянут ползунок или открыт системный выбор цвета
  closeT=setTimeout(function check(){
   if(over||pressed||colour)return;
   var r=pop.getBoundingClientRect(),d=pop.parentNode.getBoundingClientRect(); // курсор в промежутке между значком и панелью: ждём ещё
   if(mx>=r.left&&mx<=r.right&&my>=r.top&&my<=Math.max(r.bottom+16,d.top)&&!field()){closeT=setTimeout(check,200);return}
   g.hide();
  },field()?3000:320); // время дойти от значка до панели; пишут текст: ждём паузу
 }
 g.buttons.forEach(function(b){
  b.removeAttribute('title');                       // системная подсказка перекрывала бы панель
  b.addEventListener('pointerenter',function(e){
   if(e.pointerType!=='mouse'||e.buttons)return;
   over=true;stay();clearTimeout(openT);
   openT=setTimeout(function(){colour=false;g.show(b)},g.isOpen()?140:50); // задержка больше, если курсор лишь пересекает соседний значок по пути к панели
  });
  b.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')leave()});
 });
 pop.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse')return;over=true;colour=false;clearTimeout(openT);stay()});
 pop.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse')leave()});
 pop.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'&&!e.target.closest('[data-close]'))pressed=true},true);
 ['pointerup','pointercancel'].forEach(function(n){addEventListener(n,function(){if(!pressed)return;pressed=false;if(!over)leave()},true)});
 pop.addEventListener('click',function(e){if(e.target.type==='color'&&PanelHover.mouse){colour=true;settled=false;stay()}},true);
 pop.addEventListener('change',function(e){if(e.target.type==='color')settled=true},true);
 addEventListener('pointermove',function(e){if(colour&&settled&&e.pointerType==='mouse'&&!pop.contains(e.target)){colour=false;leave()}},true); // цвет выбран, курсор вернулся на страницу мимо панели
 pop.addEventListener('input',function(){if(!over&&field())leave()},true);   // печатают, а курсор в стороне: отсчёт заново
 new MutationObserver(function(){if(!pop.classList.contains('open')){stay();colour=pressed=false;var a=document.activeElement;if(a&&pop.contains(a))a.blur()}}).observe(pop,{attributes:true,attributeFilter:['class']});
}};
addEventListener('pointerdown',function(e){PanelHover.mouse=e.pointerType==='mouse'},true);
if(window.GiftPanel)PanelHover.bind(window.GiftPanel);
