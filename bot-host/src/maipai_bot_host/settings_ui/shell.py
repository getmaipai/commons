# ruff: noqa: E501
"""The settings page engine: the left navigation, the search field, the front pages, the detail pages and the row kit.

Everything bot-specific arrives through the page table (``table.SettingsTable``) and the identity; this file names no bot.

What the page does, in the order the script holds it:

* ``NAV2``: the navigation items from ``identity.nav`` (the shared six by default) that have a front page in the table. A navigation item without a table
  page is skipped. ``HIDDEN``: the table's ``hidden_pages`` plus every table page that is not in the navigation: reachable by address, never in the menu or the search.
* ``FRONT[page]``: the front page text. A front page is a list of rows (``rows`` are ids of the ``SET`` registry, in order) in rounded groups, each row showing
  its current value on the right. ``PAGE2[page]`` overrides a front page the bot draws itself (Home).
* ``SET``: the setting registry. A page module adds one entry per row with ``SET.push({id, page, at?, label, words, x?, row: c => Node | null})``; ``x`` names
  the extra reads the row needs (``XLOAD[key]``), ``c`` is the row context (``cx``). Search scores the same entries, so one definition is the row and the search hit.
* ``DETAIL['page/name']``: a detail page, ``async v => ...`` (v is the page element). ``ROUTES``: an old route -> its new place; ``resolveRoute`` is also run by the
  tests in node. ``WRAPPED``: a server page that keeps its own URL and lights a navigation item (``dashboard_shell`` reads it).
* The row kit: ``rowEl``, ``swRow``, ``slRow``, ``sgRow``, ``vrow``, ``grp``, ``moreFold``; ``lockedRow`` and the dialogs come from ``wizard``.
* ``HOOKS``: what a bot overrides without editing the engine (``boot``, ``locked``, ``lockOf``, ``gate``, ``context``, ``leftTop``, ``closeMenus``, ``tab``, ``after``, ``relang``).
  ``CTX`` is the base read of a row context (``CTX.base``, ``CTX.key``); ``XLOAD`` holds the extra reads by key.
"""

from __future__ import annotations

import json
import re
from collections.abc import Mapping
from typing import Any

from maipai_bot_host import identity, shell_style
from maipai_bot_host.settings_ui.table import SettingsTable

SPONSOR_URL = "https://github.com/sponsors/JesseWebDotCom"
HOME_ID = "home"

# Resolving an old route: the same rules in the page and in Python (the tests run this text in node and compare).
RESOLVE_JS = """function resolveRoute(page,detail){const key=page+(detail?'/'+detail:''),pages=NAV2.map(n=>n[0]).concat(HIDDEN);
 const pick=t=>{if(t.startsWith('/'))return{page:'',detail:'',tab:'',url:t};const[a,tab]=t.split(':'),[p,d]=a.split('/');return{page:p,detail:d||'',tab:tab||'',url:''}};
 if(ROUTES[key])return pick(ROUTES[key]);
 if(pages.includes(page))return{page,detail:detail||'',tab:'',url:''};
 if(ROUTES[page])return pick(ROUTES[page]);
 return{page:HOME,detail:'',tab:'',url:''}}
"""

CSS = r"""
.lt{font:700 34px/1.1 var(--font);letter-spacing:-.025em;margin:18px 0 6px}
.dt{display:flex;align-items:center;gap:6px;margin:12px 0 0}
.dt .back{display:inline-flex;align-items:center;gap:2px;min-height:44px;padding:0 10px 0 0;border:0;background:none;color:var(--ac);font:500 17px/1 var(--font);cursor:pointer}
.dt .back svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.sub{color:var(--mut);font-size:17px;margin:0 0 20px}
.stl{display:flex;align-items:center;gap:10px;font-size:17px;margin:0 0 4px}
.stl .dotl{width:10px;height:10px;border-radius:50%;background:var(--mut)}.stl.on .dotl{background:var(--ok)}
.grp{margin:0 0 28px}
.gt{font:600 13px/1.2 var(--font);color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin:0 0 8px 16px}
.rows{background:var(--grp);border-radius:14px;overflow:hidden}
.r{position:relative;display:flex;align-items:center;gap:12px;min-height:52px;padding:8px 16px;width:100%;box-sizing:border-box;border:0;background:none;color:var(--fg);font:400 17px/1.25 var(--font);text-align:left}
.rows>.r+.r,.rows>.rw+.r,.rows>.r+.rw,.rows>.rw+.rw{box-shadow:0 -1px 0 var(--sep)}
.r.go{cursor:pointer;transition:background .15s}.r.go:hover{background:var(--hover)}
.r .ri{width:30px;height:30px;border-radius:8px;background:var(--ac);color:var(--on-ac);display:grid;place-items:center;flex:none}
.r .ri svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.r .rl{flex:1 1 auto;min-width:0;white-space:nowrap}
a.r{text-decoration:none;color:var(--fg)}
.r input.tx{flex:0 1 55%}
.r .rv{color:var(--mut);flex:none}
.r .chev{width:18px;height:18px;stroke:var(--mut);fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none;opacity:.7}
.r.sl{display:grid;gap:8px;padding:12px 16px}.r.sl .rtop{display:flex;justify-content:space-between;gap:12px}
.r.sl input[type=range]{width:100%;margin:0;accent-color:var(--ac);height:28px}
.r.col2{display:grid;gap:10px;padding:12px 16px}
.rw .rh{padding:0 16px 12px;color:var(--mut);font-size:14px;line-height:1.35}
.info{flex:none;width:24px;height:24px;border-radius:50%;border:0;background:var(--hover);color:var(--mut);font:600 13px/1 var(--font);cursor:pointer}
.sw2{position:relative;flex:none;width:51px;height:31px;border-radius:999px;border:0;background:#78788033;cursor:pointer;transition:background .2s;padding:0}
.sw2::after{content:"";position:absolute;top:2px;left:2px;width:27px;height:27px;border-radius:50%;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.3);transition:transform .2s}
.sw2[aria-checked=true]{background:var(--ok)}.sw2[aria-checked=true]::after{transform:translateX(20px)}
.sg{display:flex;gap:2px;padding:2px;border-radius:9px;background:var(--hover)}
.sg button{flex:1 1 0;min-height:32px;border:0;border-radius:7px;background:none;color:var(--fg);font:500 14px/1 var(--font);cursor:pointer;padding:0 10px;transition:background .15s}
.sg button[aria-checked=true],.sg button[aria-selected=true]{background:var(--pill);box-shadow:0 1px 3px rgba(0,0,0,.25)}
.nt{margin:12px 0 20px}.nt+.stl,.grp+.stl{margin:0 0 14px}
.lt+.grp,.lt+.sub+.grp{margin-top:18px}
.rpath{padding:0 16px 10px;margin-top:-6px}
.r .rv{max-width:50%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.more{margin:0 0 28px}.more>summary{list-style:none;cursor:pointer;min-height:44px;display:flex;align-items:center;gap:8px;color:var(--ac);font:500 17px/1 var(--font);padding:0 16px}
.more>summary::-webkit-details-marker{display:none}.more[open]>summary{margin-bottom:12px}
.ok2{display:flex;gap:10px;align-items:center;padding:14px 16px;border-radius:14px;background:color-mix(in srgb,var(--ok) 14%,var(--grp));color:var(--fg);margin:0 0 12px}
.ok2 svg{width:22px;height:22px;flex:none;stroke:var(--ok);fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.next{margin:0 0 28px}
.empty2{padding:28px 16px;text-align:center;color:var(--mut)}.offg{opacity:.45}.offn{margin:0 0 12px}
.ask2{margin:0 0 16px}.sk2{height:120px;border-radius:14px;margin:0 0 10px;background:linear-gradient(90deg,var(--grp) 25%,var(--hover) 50%,var(--grp) 75%);background-size:200% 100%;animation:sk2 1.4s ease-in-out infinite}
@keyframes sk2{to{background-position:-200% 0}}@media (prefers-reduced-motion:reduce){.sk2{animation:none}}
#hits .grp:first-child{margin-top:14px}
input.tx{border:0;background:none;color:var(--fg);font:400 17px/1.2 var(--font);text-align:right;min-width:0;flex:1 1 auto;outline:0}
.wraprows .r .rl{white-space:normal;overflow-wrap:anywhere}
.lc .find .kbd{position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:3px 5px;border-radius:5px;background:var(--hover);color:var(--mut);font:500 11px/1 var(--font);pointer-events:none}
.lc .find input:focus~.kbd,.lc .find input:not(:placeholder-shown)~.kbd{display:none}
.hits{position:fixed;z-index:70;box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;max-height:calc(100vh - var(--hy,64px) - 16px);max-height:calc(100dvh - var(--hy,64px) - 16px);padding:6px 12px;background:var(--bg);border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.3),0 0 0 1px var(--sep);font-family:var(--font)}
.hits[hidden]{display:none}.hits .grp{margin-bottom:12px}.hits .empty2{padding:20px 16px}
@media (max-width:760px){
 .pane .lc{padding:14px 0 4px}
 .lc .find .kbd{display:none}
}
"""

JS = r"""
/* ---- the settings engine (settings_ui/shell.py) ---- */
const NAV2=__NAV__,SIDE2=NAV2.concat(__SIDE_EXTRA__),HIDDEN=__HIDDEN__,FRONT=__FRONT__,ROUTES=__ROUTES__,WRAPPED=__WRAPPED__,GSTART=__GSTART__,PATHS=__PATHS__,BRAND=__BRAND__,SPONSOR='__SPONSOR__';
const SECT='/settings/',HOME=__HOME__,NAVIDS=new Set(NAV2.map(n=>n[0]));
const STOCK=__STOCK__;const STOCKNAME=()=>T(STOCK&&STOCK.label?STOCK.label:'Stock'); /* the bot's stock brain from its identity (null: it has none), shared by the AI pages */
__RESOLVE__
/* what a bot overrides; every hook has a plain default, so a bot sets only the ones it needs (in one of its page modules) */
const pickedUnit=()=>{try{return sessionStorage.getItem('unit')||''}catch(e){return ''}};   /* the robot picked in the left column (seams.set_left_top with shell_style.unit_picker_html); a bot page reads it to name the robot of its api calls */
const LT0=document.querySelector('[data-left-top]');   /* the server-drawn block above the search field (seams.left_top_html), taken before the first draw */
const HOOKS={
 boot:async()=>{},                         /* load the bot's own data before the first draw */
 locked:(page,detail)=>false,              /* true: this page is locked now (a dimmed item with a lock; the address bounces to Home) */
 lockText:()=>T('Plug in your first robot first.'),
 lockOf:e=>lockFor('robot',()=>nav(HOME,''),{label:e.label}),   /* the locked row a search hit shows for a locked page */
 gate:(page)=>null,                        /* a node that replaces a front page (for example "add your first robot"), or null */
 context:want=>cx(false,want),             /* the row context of a front page or a search */
 leftTop:()=>LT0?LT0.cloneNode(true):null,                         /* a node above the search field in the left column (a robot picker) */
 closeMenus:()=>{},                        /* close the bot's own menus when the search opens */
 tab:t=>{},                                /* an old route that names a tab ("page/name:tab") */
 after:(v,page)=>{},                       /* after a page is drawn */
 relang:()=>{}                             /* after the dashboard language changed and the shell was drawn again */
};
const SVG=(d,cls)=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');if(cls)s.setAttribute('class',cls);const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',d);s.append(p);return s};
const IC={brain:'M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3h1V4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3h-1V4z',chev:'M9 6l6 6-6 6',back:'M15 6l-6 6 6 6',search:'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5',wifi:'M2 9a15 15 0 0120 0M5 13a10 10 0 0114 0M8.5 16.5a5 5 0 017 0M12 20h.01',face:'M12 3a9 9 0 100 18 9 9 0 000-18zM9 10v2M15 10v2M9 15c1.5 1.4 4.5 1.4 6 0',
 remote:'M12 2v4M12 18v4M2 12h4M18 12h4M12 8l-3 3 3 3 3-3z',moon:'M20 14A8 8 0 0110 4a8 8 0 1010 10z',vol:'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 010 6',sun:'M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5',
 mic:'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3',cam:'M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 100-8 4 4 0 000 8z',lock:'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z',key:'M15 7a4 4 0 11-3.5 6L4 20.5V17h3v-3h3l1.5-1.5A4 4 0 0115 7z',
 talk:'M4 5h16v11H9l-5 4z',box:'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10',game:'M6 9h12a3 3 0 013 3v3a3 3 0 01-5 2l-1-1H9l-1 1a3 3 0 01-5-2v-3a3 3 0 013-3zM8 11v3M6.5 12.5h3',info:'M12 3a9 9 0 100 18 9 9 0 000-18zM12 11v5M12 8h.01',gear:'M12 8a4 4 0 100 8 4 4 0 000-8zM3 12h2M19 12h2M12 3v2M12 19v2',plus:'M12 5v14M5 12h14',check:'M5 12l5 5 9-10',people:'M9 11a3 3 0 100-6 3 3 0 000 6zM3 19a6 6 0 0112 0M17 11a3 3 0 100-6M21 19a5 5 0 00-4-5'};
/* the address bar: #page or #page/detail. An old address lands on its new place and the bar is rewritten to it */
function setUrl(t,replace){try{if(replace)history.replaceState(null,'',t);else history.pushState(null,'',t);return true}catch(e){return false}}  /* a file:// preview cannot change its path */
function nav(page,detail,replace){const t=SECT+page+(detail?'/'+detail:'');if(location.pathname===t){render();return}
 if(setUrl(t,replace))render();else{const h2='#'+page+(detail?'/'+detail:'');if(location.hash!==h2)location.hash=h2;else render()}}
function loc(){let raw=location.pathname.startsWith(SECT)?decodeURIComponent(location.pathname.slice(SECT.length)):(location.hash||'').slice(1);const [a,b]=(raw||HOME).split('/'),r=resolveRoute(a,b||'');
 if(r.url){location.replace(r.url);return{page:HOME,detail:''}}
 const t=r.page+(r.detail?'/'+r.detail:'');if(raw!==t||location.hash){if(r.tab)HOOKS.tab(r.tab);setUrl(SECT+t+location.search,true)}
 return{page:r.page,detail:r.detail}}
/* rows */
function chev(){return SVG(IC.chev,'chev')}
function rowEl(o){const ctl=o.control&&!(o.control instanceof Node)?h('span',{style:'display:flex;gap:8px;align-items:center;flex:1 1 auto;justify-content:flex-end'},...o.control):o.control;o=Object.assign({},o,{control:ctl});const tag=o.go?'button':'div';
 const el=h(tag,{class:'r'+(o.go?' go':''),type:o.go?'button':null,onclick:o.go||null,'aria-label':o.go?o.label:null},
  o.icon?h('span',{class:'ri'},SVG(IC[o.icon]||o.icon)):null,h('span',{class:'rl'},o.label),o.value!=null&&o.value!==''?h('span',{class:'rv'},o.value):null,o.control||null,o.go||o.chev?chev():null);
 if(!o.help||o.go)return el;const hp=h('div',{class:'rh',hidden:true},o.help);const i=h('button',{type:'button',class:'info','aria-label':T('More about')+' '+o.label,onclick:()=>{hp.hidden=!hp.hidden}},'i');el.insertBefore(i,o.control||null);
 return h('div',{class:'rw'},el,hp)}
function swRow(label,on,fn,o){o=o||{};let v=!!on;const b=h('button',{type:'button',role:'switch',class:'sw2','aria-checked':String(v),'aria-label':label,disabled:!!o.off,onclick:async()=>{const nv=!v;b.setAttribute('aria-checked',String(nv));const ok=await fn(nv);if(ok===false)b.setAttribute('aria-checked',String(v));else v=nv}});
 return rowEl({label,icon:o.icon,control:b,help:o.help})}
function slRow(label,min,max,step,val,fmt,done,o){o=o||{};const out=h('span',{class:'rv'},fmt(val));const inp=h('input',{type:'range',min,max,step,value:val,'aria-label':label,oninput:()=>{out.textContent=fmt(+inp.value)},onchange:()=>done(+inp.value)});
 return h('div',{class:'r sl'},h('div',{class:'rtop'},h('span',{class:'rl'},o.icon?[h('span',{class:'ri',style:'display:inline-grid;margin-right:12px;vertical-align:middle'},SVG(IC[o.icon])),label]:label),out),inp)}
function sgEl(label,items,val,fn,tabs){const g=h('div',{class:'sg',role:tabs?'tablist':'radiogroup','aria-label':label}),at=tabs?'aria-selected':'aria-checked';const draw=()=>g.querySelectorAll('button').forEach(b=>b.setAttribute(at,String(b.dataset.v===String(val))));
 for(const it of items)g.append(h('button',{type:'button',role:tabs?'tab':'radio','data-v':it.v,onclick:async()=>{const old=val;val=it.v;draw();const ok=await fn(it.v);if(ok===false){val=old;draw()}}},it.t));draw();return g}
function sgRow(label,items,val,fn){return h('div',{class:'r col2'},h('span',{class:'rl'},label),sgEl(label,items,val,fn))}
function grp(title,...rows){return h('section',{class:'grp'},title?h('h2',{class:'gt'},title):null,h('div',{class:'rows'},...rows.filter(Boolean)))}
function moreFold(...rows){return h('details',{class:'more'},h('summary',{},T('More settings')),grp(null,...rows))}
function statLine(name,on){return h('p',{class:'stl'+(on?' on':'')},h('span',{class:'dotl'}),name+' '+(on?T('is online'):T('is offline')))}
/* a row that opens a page: the label, its current value in gray on the right (a plain fallback when the value is not known), and a chevron */
const vrow=(label,icon,value,go,fb)=>rowEl({label,icon,value:value==null||value===''?(fb==null?'':fb):value,go});
const onOff=b=>b?T('On'):T('Off');
const gray='border:0;background:none;color:var(--mut);font:inherit;text-align:right;max-width:60%;min-width:0;-webkit-appearance:none;appearance:none';
const pickWord=(key,x)=>!x?null:(S[key+x]||pretty(x));
const routeTo=to=>{if(to.startsWith('/')){location.href=to;return}const[a,tab]=to.split(':'),[p,d]=a.split('/');if(tab)HOOKS.tab(tab);nav(p,d||'')};
const tapTo=to=>()=>routeTo(to);
/* data for the rows: one base read (CTX.base, the bot's) shared by the pages and the search, plus the extra reads a row names in x (XLOAD[key](CTX.key())).
   An answer that does not come leaves null, and the row shows its plain fallback. */
const CXD={x:{},t:0,k:''};
const XLOAD={};
const CTX={base:async()=>({}),key:()=>''};
const NOC={x:{}};
async function cx(force,want){const k=CTX.key();
 if(force||CXD.k!==k||CXD.t<Date.now()-4000){const b=await CTX.base();for(const n of Object.keys(CXD))if(n!=='x'&&n!=='t'&&n!=='k')delete CXD[n];Object.assign(CXD,b,{k,t:Date.now(),x:{}})}
 await Promise.all((want||[]).filter(n=>XLOAD[n]&&!(n in CXD.x)).map(async n=>{try{const r=await XLOAD[n](k);CXD.x[n]=r&&r.ok!==false?(r.d!==undefined?r.d:r):null}catch(e){CXD.x[n]=null}}));return CXD}
/* the setting registry: one entry per row, used by the front pages and by search (plain words and synonyms). page is the front page the row sits on; at names a deeper place when the row is not on the front page. */
const SET=[];
const rowOf=(id,c)=>{const e=SET.find(s=>s.id===id);if(!e)return null;try{return e.row(c)}catch(err){console.error(err);return null}};
const needs=ids=>[...new Set(ids.flatMap(i=>{const e=SET.find(s=>s.id===i);return e&&e.x?e.x:[]}))];
const pathOf=e=>(PATHS[e.at||e.page]||[]).map(T).join(' > ');
/* search: results are the rows themselves, with the page each one lives on in gray under it, in a panel over the main pane */
let SQ='';
function score(e,q){const l=e.label.toLowerCase(),w=(l+' '+(e.words||'')+' '+(PATHS[e.at||e.page]||[]).join(' ')).toLowerCase();let s=0;for(const t of q.split(/\s+/).filter(Boolean)){if(l.startsWith(t))s+=4;else if(l.includes(t))s+=3;else if(w.split(/[\s,]+/).some(x=>x.startsWith(t)))s+=2;else if(w.includes(t))s+=1;else return 0}return s}
async function showHits(q){SQ=q;const hits=$('#hits');if(!hits)return;if(q.length<2){hitsClose(false);return}
 const found=SET.filter(e=>NAVIDS.has(e.page)).map(e=>[score(e,q.toLowerCase()),e]).filter(x=>x[0]>0).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1]);
 hits.replaceChildren();hitsOpen();
 if(!found.length){hits.append(h('p',{class:'empty2'},T('No setting matches that')));return}
 const c=await HOOKS.context(needs(found.map(e=>e.id)));if(q!==SQ)return;
 const live=found.map(e=>{let r=null;try{r=HOOKS.locked(e.page,'')?lockedRow(HOOKS.lockOf(e)):e.row(c)}catch(err){console.error(err)}return r?h('div',{class:'rw'},r,h('div',{class:'rh rpath'},pathOf(e))):null});
 hits.replaceChildren(grp(T('Settings'),...live))}
const phone=()=>matchMedia('(max-width:760px)').matches;
function hitsPlace(){const f=document.querySelector('#lc .find'),p=document.getElementById('hits');if(!f||!p)return;const r=f.getBoundingClientRect(),side=document.querySelector('.side');
 if(phone()||!side||side.offsetParent===null){p.style.left='16px';p.style.width=(innerWidth-32)+'px';p.style.top=(r.bottom+8)+'px';p.style.setProperty('--hy',(r.bottom+8)+'px')}
 else{const l=side.getBoundingClientRect().right+12;p.style.left=l+'px';p.style.width=Math.min(620,innerWidth-l-16)+'px';p.style.top=r.top+'px';p.style.setProperty('--hy',r.top+'px')}}
function hitsOpen(){const p=document.getElementById('hits');if(!p)return;HOOKS.closeMenus();p.hidden=false;hitsPlace()}
function hitsClose(clear){const p=document.getElementById('hits');if(!p)return;SQ='';if(!p.hidden){p.hidden=true;p.replaceChildren()}if(clear){const q=document.getElementById('q');if(q)q.value=''}}
const hitRows=()=>[...document.querySelectorAll('#hits .rw')].map(r=>r.querySelector('button,input,select,[tabindex="0"]')).filter(Boolean);
function findKey(e){const p=document.getElementById('hits');
 if(e.key==='Escape'){e.preventDefault();hitsClose(true)}
 else if(e.key==='ArrowDown'&&p&&!p.hidden){e.preventDefault();const r=hitRows();if(r[0])r[0].focus()}
 else if(e.key==='Enter'&&e.target.value.trim().length>=2){e.preventDefault();const g=document.querySelector('#hits .rw .r.go');if(g)g.click();else{const r=hitRows();if(r[0])r[0].focus()}}}
function hitsKey(e){if(e.key==='Escape'){e.preventDefault();hitsClose(true);const q=document.getElementById('q');if(q)q.focus();return}
 if((e.key!=='ArrowDown'&&e.key!=='ArrowUp')||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName))return;
 const r=hitRows(),i=r.findIndex(x=>x===e.target||x.closest('.rw').contains(e.target));e.preventDefault();
 if(e.key==='ArrowDown'){if(r[i+1])r[i+1].focus()}else if(i>0)r[i-1].focus();else{const q=document.getElementById('q');if(q)q.focus()}}
function focusSearch(){const q=document.getElementById('q');if(!q||document.querySelector('dialog[open]'))return;const m=document.getElementById('main');if(phone()&&m)m.scrollTo({top:0});HOOKS.closeMenus();q.focus();q.select()}
/* the left block: whatever the bot puts on top (HOOKS.leftTop), then the search field and its result panel; on a phone it moves to the top of the main pane (one set of elements, so the ids stay unique) */
function findBlock(){
 const hits=h('div',{id:'hits',class:'hits',role:'region','aria-label':T('Search settings'),hidden:true,onkeydown:hitsKey,onclick:e=>{if(e.target.closest('.r.go'))setTimeout(()=>hitsClose(true),0)}}),
  input=h('input',{type:'search',id:'q',name:'q','aria-label':T('Search settings'),'aria-controls':'hits',placeholder:T('Search'),autocomplete:'off',spellcheck:'false',oninput:e=>showHits(e.target.value.trim()),onkeydown:findKey,onfocus:e=>{const v=e.target.value.trim();if(v.length>=2&&hits.hidden)showHits(v)}});
 return h('div',{class:'lc',id:'lc'},HOOKS.leftTop(),h('div',{class:'find',role:'search'},SVG(IC.search),input,h('span',{class:'kbd','aria-hidden':'true'},/Mac|iPhone|iPad/.test(navigator.platform||'')?'\u2318K':'Ctrl K')),hits)}
function findPlace(){const b=document.getElementById('lc');if(!b)return;let moved=false;
 if(phone()){const col=document.querySelector('#main .col');if(col&&b.parentElement!==col){col.prepend(b);moved=true}}
 else{const side=document.querySelector('.side');if(side&&b.parentElement!==side){const br=side.querySelector('.brand');if(br)br.after(b);else side.prepend(b);moved=true}}
 if(moved){HOOKS.closeMenus();hitsClose(false)}}
if(!window.__findInit){window.__findInit=1;
 document.addEventListener('click',e=>{const p=document.getElementById('hits');if(p&&!p.hidden&&!e.target.closest('#hits,#lc .find'))hitsClose(false)});
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&!e.altKey&&String(e.key).toLowerCase()==='k'){e.preventDefault();focusSearch()}});
 document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='main'){const p=document.getElementById('hits');if(p&&!p.hidden)hitsPlace()}},true);
 addEventListener('resize',()=>{const p=document.getElementById('hits');if(p&&!p.hidden)hitsPlace()});
 const mq=matchMedia('(max-width:760px)');if(mq.addEventListener)mq.addEventListener('change',findPlace)}
/* chrome: the left column (brand, search, navigation, language, sponsors) and the main pane */
const sponsorLine=()=>[T('Support this project: '),h('a',{href:SPONSOR,target:'_blank',rel:'noopener noreferrer'},'GitHub Sponsors'),'.'];
function navClick(n){return e=>{if(n[2].startsWith(SECT)&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey){e.preventDefault();if(HOOKS.locked(n[0],'')){toast(HOOKS.lockText());return}nav(n[0],'')}}}
function shell(){document.body.classList.add('a2');const bt=document.getElementById('boot');if(bt)bt.remove();
 document.querySelectorAll('body>.app,body>.bottom,body>.skip').forEach(n=>n.remove());   /* a language other than English draws the chrome from dashInit first; never leave two left columns */
 const side=h('nav',{class:'side','aria-label':T('Sections')},h('a',{class:'brand',href:'/'},h('img',{class:'lt',src:BRAND.icon.replace('{theme}','light'),alt:'',width:30,height:30}),h('img',{class:'dk',src:BRAND.icon.replace('{theme}','dark'),alt:'',width:30,height:30}),BRAND.title),
  findBlock(),
  h('div',{class:'nv'},SIDE2.map(n=>h('a',{href:n[2],'data-nav':n[0],onclick:navClick(n)},SVG(n[3]),T(n[1])))),
  h('div',{class:'foot'},typeof dashLangPicker==='function'?dashLangPicker('side'):null,...sponsorLine()));
 const bottom=h('nav',{class:'bottom','aria-label':T('Sections')},NAV2.map(n=>h('a',{href:n[2],'data-nav':n[0],onclick:navClick(n)},SVG(n[3]),T(n[1]))));
 const pane=h('main',{class:'pane',id:'main',tabindex:-1},h('div',{class:'col'},h('div',{id:'view'}),h('div',{class:'foot2'},...sponsorLine()),h('div',{id:'toasts',class:'toasts',role:'status','aria-live':'polite'})));
 document.body.append(h('a',{class:'skip',href:'#main'},T('skip')),h('div',{class:'app'},side,pane),bottom);
 findPlace();
 try{pane.focus({preventScroll:true})}catch(e){}
 const q=new URLSearchParams(location.search).get('q');if(q){$('#q').value=q;setTimeout(()=>showHits(q.trim()),400)}}
function applyLocks(){document.querySelectorAll('[data-nav]').forEach(a=>{const L=HOOKS.locked(a.dataset.nav,'');a.classList.toggle('nl',L);
 if(L){a.setAttribute('aria-disabled','true');a.title=HOOKS.lockText();a.tabIndex=-1;if(!a.querySelector('.nlk'))a.append(h('span',{class:'nlk'},SVG(IC.lock)))}
 else{a.removeAttribute('aria-disabled');a.removeAttribute('title');a.removeAttribute('tabindex');const k=a.querySelector('.nlk');if(k)k.remove()}})}
function setNav(page){document.querySelectorAll('[data-nav]').forEach(a=>{if(a.dataset.nav===page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
/* the dashboard language changed: the strings are new, so draw the chrome and the page again */
function relang(){document.querySelectorAll('body>.app,body>.bottom,body>.skip').forEach(n=>n.remove());shell();CXD.k='';HOOKS.relang();render()}
/* pages */
const add=(el,...a)=>el.append(...a.flat(9).filter(x=>x!=null&&x!==false));
const lt=(t,sub)=>[h('h1',{class:'lt'},t),sub?h('p',{class:'sub'},sub):null];
const pageTitle=page=>{const f=FRONT[page];if(f&&f.title)return f.title;const n=NAV2.find(x=>x[0]===page);return n?n[1]:page};
function detailHead(title,page){return[h('div',{class:'dt'},h('button',{type:'button',class:'back',onclick:()=>nav(page,'')},SVG(IC.back),T(pageTitle(page)))),h('h1',{class:'lt'},title)]}
const PAGE2={};
/* the rows of a front page, in the order of FRONT, in rounded groups (a titled group first when the page names one) */
function grpsFor(page,c){const f=FRONT[page],gs=f.groups||[],used=new Set(gs.flatMap(g=>g[1])),out=[];
 for(const[t,ids]of gs){const rows=ids.map(i=>rowOf(i,c)).filter(Boolean);if(rows.length)out.push(grp(T(t),...rows))}
 const rest=(f.rows||[]).filter(i=>!used.has(i)).map(i=>rowOf(i,c)).filter(Boolean);if(rest.length)out.push(grp(null,...rest));return out}
async function frontPage(v,page){const f=FRONT[page];v.querySelectorAll(':scope>:not(h1)').forEach(n=>n.remove());add(v,...lt(T(f.title),f.help?T(f.help):''));
 const g=HOOKS.gate(page);if(g){add(v,g);return}
 const c=await HOOKS.context(needs(f.rows||[]));if(c.baseError)add(v,h('p',{class:'sub',role:'alert'},T('Your robot did not answer. Showing what was last known. Try again.')));add(v,...grpsFor(page,c))}
function askLine(m){return h('div',{class:'ask2',role:'status','aria-live':'polite'},h('div',{class:'sk2','aria-hidden':'true'}),h('p',{class:'rh'},m))}
const OWNASK=new Set();
const DETAIL={};
let RG=0;
async function render(){RG++;const{page,detail}=loc();applyLocks();
 if(HOOKS.locked(page,detail)){toast(HOOKS.lockText());location.replace(SECT+HOME);return}
 setNav(page);const v=$('#view');if(!v)return;
 v.replaceChildren();document.body.classList.toggle('detail',!!detail);
 const def=detail?DETAIL[page+'/'+detail]:(PAGE2[page]||(FRONT[page]?(w=>frontPage(w,page)):null));(()=>{const m=document.getElementById('main');if(m)m.scrollTo({top:0})})();
 try{if(!def){if(detail)nav(page,'');else if(page!==HOME)nav(HOME,'');else add(v,h('p',{class:'empty2'},T('net_error')))}
  else{const ld=detail&&!OWNASK.has(page+'/'+detail)?askLine(T('Asking your robot...')):null,run=def(v);if(ld)v.append(ld);try{await run}finally{if(ld)ld.remove()}HOOKS.after(v,page)}}
 catch(e){console.error(e);add(v,h('p',{class:'empty2'},T('net_error')))}}
async function main(){if(typeof dashInit==='function')await dashInit();shell();window.maipaiUnitHandled=true;addEventListener('unitchange',()=>render());if(window.maipaiUnitSync)maipaiUnitSync();await HOOKS.boot();addEventListener('popstate',render);render()}
"""


def nav_ids() -> list[str]:
    """The navigation ids of this bot, read now from the identity (the shared six by default)."""
    return [item[0] for item in shell_style.nav()]


def nav_items(table: SettingsTable) -> list[list[str]]:
    """The navigation items the sidebar shows: [id, label, path, icon path]. A settings section (``/settings/<id>``) needs a front page in the table
    and is skipped without one; an item that is a page of the bot (``/health``, ``/control``) is always shown."""
    return [list(item) for item in shell_style.nav() if item[0] in table.front or not (item[2] == "/" or item[2].startswith("/settings/"))]


def hidden_pages(table: SettingsTable) -> list[str]:
    """Pages reachable by address that are not in the menu or the search: the table's hidden pages, then every table page the navigation lacks."""
    ids = set(nav_ids())
    return list(dict.fromkeys([*table.hidden_pages, *(page for page in table.front if page not in ids)]))


def home_id(table: SettingsTable) -> str:
    """The page an unknown address lands on: ``home`` when it is in the navigation, else the first navigation page of the table."""
    items = nav_items(table)
    ids = [item[0] for item in items]
    return HOME_ID if HOME_ID in ids or not ids else ids[0]


def front_pages(table: SettingsTable) -> dict[str, dict[str, Any]]:
    """The table's front pages with every field filled (title from the navigation label, empty help, rows, controls and text)."""
    labels = {item[0]: item[1] for item in shell_style.nav()}
    out: dict[str, dict[str, Any]] = {}
    for page, spec in table.front.items():
        full: dict[str, Any] = {"title": labels.get(page, page), "help": "", "rows": [], "controls": [], "text": []}
        full.update(spec)
        out[page] = full
    return out


def resolve_route(table: SettingsTable, page: str, detail: str = "") -> dict[str, str]:
    """The same answer as ``resolveRoute`` in the page: where an address of an old or the current dashboard lands now.
    An exact route wins, then a page of the navigation or a hidden page, then the old page's own route, then Home."""
    key = page + ("/" + detail if detail else "")

    def pick(target: str) -> dict[str, str]:
        if target.startswith("/"):
            return {"page": "", "detail": "", "tab": "", "url": target}
        path, _, tab = target.partition(":")
        p, _, d = path.partition("/")
        return {"page": p, "detail": d, "tab": tab, "url": ""}

    if key in table.routes:
        return pick(table.routes[key])
    if page in [item[0] for item in nav_items(table)] or page in hidden_pages(table):
        return {"page": page, "detail": detail or "", "tab": "", "url": ""}
    if page in table.routes:
        return pick(table.routes[page])
    return {"page": home_id(table), "detail": "", "tab": "", "url": ""}


def _json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False).replace("</", "<\\/")


def tokens(table: SettingsTable, code: str) -> dict[str, str]:
    """Every ``__NAME__`` the engine and the shared modules read, filled now from the table and the identity."""
    ident = identity.current()
    prefix = ident.api_prefix.replace("\\", "\\\\").replace("'", "\\'")
    stock = ident.stock_brain
    return {
        "LANG": code,
        "API": prefix,
        "NAV": _json(nav_items(table)),
        "SIDE_EXTRA": _json([list(item) for item in shell_style.side_items()[len(shell_style.nav()) :]]),  # sidebar only (Mind)
        "HIDDEN": _json(hidden_pages(table)),
        "FRONT": _json(front_pages(table)),
        "ROUTES": _json(dict(table.routes)),
        "WRAPPED": _json(dict(table.wrapped)),
        "GSTART": _json([dict(step) for step in table.get_started]),
        "PATHS": _json({key: list(names) for key, names in table.paths.items()}),
        "BRAND": _json({"icon": shell_style.brand_icon(), "title": shell_style.brand_title()}),
        "SPONSOR": SPONSOR_URL,
        "HOME": _json(home_id(table)),
        "RESOLVE": RESOLVE_JS,
        "STOCK": _json({"label": stock.label, "description": stock.description, "cloud": stock.uses_cloud_service} if stock else None),
    }


_TOKEN = re.compile(r"__([A-Z][A-Z0-9]*)__")


def fill(text: str, values: Mapping[str, str]) -> str:
    """Replace every known ``__NAME__`` in one pass (so a value that holds such a word is never filled again). Unknown words stay."""
    return _TOKEN.sub(lambda m: values[m.group(1)] if m.group(1) in values else m.group(0), text)
