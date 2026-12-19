(function(){var KEY='dark-mode-toggle';var doc=document;var root=doc.documentElement;try{var cc=new URLSearchParams(location.search).get('cc');var htmlLang={tw:'zh-TW',ja:'ja',jp:'ja',en:'en',kr:'ko'}[cc];if(htmlLang)root.lang=htmlLang;}catch(e){}
var STYLE_KEY='jdb-color-style';var STYLES={'classic':1,'news-light':1,'news-dark':1};function readStyle(){var v=null;try{v=localStorage.getItem(STYLE_KEY);}catch(e){}
if(v==='news')v='news-light';return STYLES[v]?v:'classic';}
var style=readStyle();root.classList.toggle('theme-classic',style==='classic');var mode=style==='news-dark'?'dark':'light';var wantDark=mode==='dark';try{localStorage.setItem(KEY,mode);}catch(e){}
root.classList.toggle('dark',wantDark);var csMeta=doc.querySelector('meta[name="color-scheme"]');if(csMeta)csMeta.setAttribute('content',mode);function switchSheets(dark){var list=doc.querySelectorAll('link[rel=stylesheet][media*=prefers-color-scheme]');var waiting=[];for(var i=0;i<list.length;i++){var l=list[i];var m=(l.getAttribute('media').match(/\(prefers-color-scheme:\s*\w+\)/)||[''])[0];var on=/dark/.test(m)===dark;l.setAttribute('media',on?'all, '+m:'(max-width: 0px) and '+m);if(on&&!l.sheet)waiting.push(l);}
return waiting;}
var pending=switchSheets(wantDark);if(pending.length){root.style.visibility='hidden';var shown=false;var show=function(){if(shown)return;shown=true;root.style.visibility='';};pending.forEach(function(l){l.addEventListener('load',show);l.addEventListener('error',show);});setTimeout(show,1500);}
function readBackground(){var c=getComputedStyle(root).getPropertyValue('--background-color').trim();if(c)return c;if(doc.body){var bg=getComputedStyle(doc.body).backgroundColor;if(bg&&bg!=='rgba(0, 0, 0, 0)'&&bg!=='transparent')return bg;}
return'';}
function applyScheme(scheme){root.classList.toggle('dark',scheme==='dark');var cs=doc.querySelector('meta[name="color-scheme"]');if(cs)cs.setAttribute('content',scheme);var tc=doc.querySelector('meta[name="theme-color"]');if(tc){var bg=readBackground();if(bg)tc.setAttribute('content',bg);}}
function initial(){applyScheme(mode);}
if(doc.readyState==='loading'){doc.addEventListener('DOMContentLoaded',initial);}else{initial();}
window.addEventListener('load',initial);function setColorStyle(next){if(!STYLES[next])next='classic';try{localStorage.setItem(STYLE_KEY,next);}catch(e){}
style=next;mode=next==='news-dark'?'dark':'light';try{localStorage.setItem(KEY,mode);}catch(e){}
root.classList.toggle('theme-classic',next==='classic');switchSheets(mode==='dark');applyScheme(mode);setTimeout(function(){applyScheme(mode);},300);try{doc.dispatchEvent(new CustomEvent('jdbcolorstylechange',{detail:{style:next}}));}catch(e){}}
window.jdbColorStyle={get:function(){return style;},set:setColorStyle};window.addEventListener('storage',function(e){if(e.key===STYLE_KEY)setColorStyle(readStyle());});})();