# ruff: noqa: E501
"""The page frame and the small kit every settings page uses: the HTML document, the style tokens, and the script helpers
``h`` (build an element), ``api`` and ``save`` (talk to the host), ``toast``, ``T`` (a word from the string catalog), ``uid`` and ``ask``.

The tokens (colors, font, the light and dark sets) are the ones of ``shell_style``, so the settings page and the wrapped server pages look the
same. Nothing here names a bot: the API prefix, the brand mark and the title are tokens (``__API__``, ``__ICON__``, ``__TITLE__``) that
``render_page`` fills from the identity. The page makes no outside request: no font file, no script file, no image from another site.
"""

from __future__ import annotations

from maipai_bot_host import shell_style

# The names older page code still uses for the new tokens, and the base style of buttons, fields, toasts and dialogs.
CSS = (
    shell_style.CSS
    + r"""
:root:root:root{--card:var(--grp);--card2:var(--grp2);--line:var(--sep);--muted:var(--mut);--accent:var(--ac);--on-accent:var(--on-ac);--r:14px}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
h1,h2,h3,p{margin:0}
button,input,select,textarea{font:inherit;color:inherit}
:focus-visible{outline:3px solid var(--ac);outline-offset:2px}
.skip{position:absolute;left:-999px;top:8px;background:var(--ac);color:var(--on-ac);padding:8px 14px;border-radius:12px;z-index:50}
.skip:focus{left:8px}
.hint{color:var(--mut);font-size:.9rem}
.badge{font-size:.72rem;font-weight:700;padding:3px 10px;border-radius:999px;background:var(--grp2);color:var(--mut);border:1px solid var(--sep)}
.btn{min-height:44px;padding:0 20px;border-radius:12px;border:1.5px solid var(--sep);background:var(--grp2);color:var(--fg);cursor:pointer;font-weight:600;display:inline-flex;align-items:center;justify-content:center;gap:8px}
.btn:hover:not(:disabled){border-color:var(--ac)}
.btn.pri{background:var(--ac);color:var(--on-ac);border-color:transparent}
.btn.bad{border-color:color-mix(in srgb,var(--bad) 60%,transparent);color:var(--bad)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btns{display:flex;flex-wrap:wrap;gap:10px}
input[type=text],input[type=password],input[type=number],input[type=time],input[type=url],select,textarea{width:100%;min-height:44px;padding:10px 14px;border-radius:12px;border:1.5px solid var(--sep);background:var(--grp2);color:var(--fg);outline-offset:0}
textarea{resize:vertical;min-height:96px}
input:focus,select:focus,textarea:focus{border-color:var(--ac)}
label.f{display:grid;gap:6px;font-size:.88rem;color:var(--mut);font-weight:600}
.list{display:grid;gap:10px}
.kv{display:grid;grid-template-columns:minmax(110px,40%) 1fr;gap:8px 16px;font-size:.95rem}
.kv dt{color:var(--mut)}.kv dd{margin:0;overflow-wrap:anywhere;font-weight:600}
.empty{border:1.5px dashed var(--sep);border-radius:16px;padding:22px;text-align:center;color:var(--mut)}
a.lnk{color:var(--fg);font-weight:600;text-underline-offset:3px;text-decoration-color:var(--ac)}
.toasts{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);display:grid;gap:8px;z-index:90;width:min(92vw,460px);pointer-events:none}
.toast{pointer-events:auto;background:var(--fg);color:var(--bg);border-radius:14px;padding:12px 18px;box-shadow:0 8px 28px rgba(0,0,0,.3);font-weight:600;animation:rise .2s ease both}
.toast.bad{background:var(--bad);color:#fff}.toast.warn{background:var(--warn);color:#fff}
@keyframes rise{from{transform:translateY(6px)}to{transform:none}}
dialog{border:1px solid var(--sep);border-radius:20px;background:var(--grp);color:var(--fg);padding:24px;max-width:min(92vw,440px)}
dialog::backdrop{background:rgba(0,0,0,.55)}
dialog p{margin-bottom:18px}
@media(max-width:760px){.toasts{bottom:96px}}
"""
)

JS = r"""
/* ---- the page kit (settings_ui/kit.py): T, $, h, toast, api, save, uid, ask ---- */
const BASE={lang:'__LANG__'};let LANG='__LANG__';
try{const th=localStorage.getItem('theme');if(th&&th!=='auto')document.documentElement.setAttribute('data-theme',th)}catch(e){}
const T=k=>S['settings.ui.'+k]||S[k]||k;
const $=(s,r)=>(r||document).querySelector(s);
const API='__API__';
function h(tag,props,...kids){const el=document.createElement(tag);
 for(const k in props||{}){const v=props[k];if(v==null||v===false)continue;
  if(k==='class')el.className=v;else if(k.startsWith('on'))el.addEventListener(k.slice(2),v);
  else if(k==='value'||k==='checked'||k==='disabled'||k==='selected'||k==='textContent')el[k]=v;
  else el.setAttribute(k,v===true?'':v)}
 const add=c=>{if(c==null||c===false)return;if(Array.isArray(c))c.forEach(add);else el.append(c instanceof Node?c:document.createTextNode(String(c)))};
 kids.forEach(add);return el}
function toast(msg,kind){if(!msg)return;const box=$('#toasts');if(!box)return;const t=h('div',{class:'toast'+(kind?' '+kind:'')},msg);box.append(t);setTimeout(()=>t.remove(),kind==='bad'?7000:3200)}
async function api(path,body){try{
 const url=body===undefined?path+(path.includes('?')?'&':'?')+'lang='+LANG:path;
 const r=await fetch(url,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.assign({},BASE,body))});
 let d={};try{d=await r.json()}catch(e){}return{ok:r.ok,d,status:r.status}}
 catch(e){return{ok:false,d:{error:T('net_error')}}}}
async function save(path,body,quiet){const r=await api(path,body);
 if(r.ok){if(r.d.pushed===false)toast(r.d.message,'warn');else if(!quiet)toast(r.d.message||S['settings.saved'])}
 else toast(r.d.error||T('net_error'),'bad');return r}
const pretty=v=>v==='none'?T('react.none'):String(v).replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
let seq=0;const uid=()=>'f'+(++seq);
function field(label,el){return h('label',{class:'f'},label,el)}
/* a plain confirm; the wizard module (wizard.py) replaces it with its own sheet */
function ask(text,okLabel){return new Promise(res=>{const d=h('dialog',{},h('p',{},text),h('div',{class:'btns'},
 h('button',{class:'btn bad',type:'button',onclick:()=>{d.close('ok')}},okLabel),h('button',{class:'btn',type:'button',onclick:()=>d.close('no')},T('Cancel'))));
 d.addEventListener('close',()=>{res(d.returnValue==='ok');d.remove()});document.body.append(d);d.showModal()})}
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function setTheme(v){const r=document.documentElement;if(v==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',v);lsSet('theme',v)}
"""

PAGE = r"""<!doctype html><html lang='__CODE__'><head><meta charset='utf-8'>
<meta name='viewport' content='width=device-width, initial-scale=1'>
<meta name='color-scheme' content='light dark'>
<link rel='icon' href='__ICON__'>
<title>__TITLE__</title>
<style>__CSS__</style>
</head><body class="a2">
__BOOT__
<noscript>__TITLE__</noscript>
<script>
let S=__STRINGS__;
__JS__
main();
</script></body></html>"""
