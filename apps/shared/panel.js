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
