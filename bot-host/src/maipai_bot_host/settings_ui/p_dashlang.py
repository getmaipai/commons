# ruff: noqa: E501
# Placement: host dashboard (the dashboard language switcher; the list is dashboard_languages.py)
"""The dashboard language: a dropdown at the foot of the left navigation (and a compact copy at the top of Home on a phone) with a flag and the language's own
name, every language of the catalog, a small "draft" tag on the machine drafts. The choice is kept in this browser (localStorage, inside try/catch), the host's
language is the fallback, and switching needs no reload: the page asks the host for the settings page in the chosen language (the route it already uses at
startup), takes the string table out of it and draws the screen again from the state it already holds. The bot's own language is a different setting."""

from __future__ import annotations

import json

from maipai_bot_host.dashboard_languages import entries

# The styles are the shared left column's (``shell_style.LANG_CSS``), so a wrapped page and the settings page draw the picker alike.
CSS = ""

_JS = r"""
/* ---- the dashboard language (settings_ui/p_dashlang.py) ---- */
const DASHLANGS=__DASHLANGS__;
function dashLangChoice(stored,host,codes){return codes.includes(stored)?stored:(codes.includes(host)?host:'en')}
function parseStrings(html){const m=/\n(?:const|let) S=(\{.*\});\n/.exec(String(html||''));if(!m)return null;try{return JSON.parse(m[1])}catch(e){return null}}
function dashLangNow(){return DASHLANGS.find(d=>d.code===LANG)||DASHLANGS[0]}
function dashLangPicker(where){const now=dashLangNow(),menu=h('div',{class:'dlm',role:'listbox','aria-label':T('Dashboard language'),hidden:true});
  const btn=h('button',{type:'button',class:'dl','aria-haspopup':'listbox','aria-expanded':'false','aria-label':T('Dashboard language')+': '+now.native},h('span',{class:'fl','aria-hidden':'true'},now.flag),h('span',{class:'nm'},now.native),SVG(IC.chev));
  const close=()=>{menu.hidden=true;btn.setAttribute('aria-expanded','false')};
  for(const d of DASHLANGS)menu.append(h('button',{type:'button',role:'option',lang:d.code,'aria-selected':String(d.code===LANG),onclick:()=>{close();setDashLang(d.code,true)}},h('span',{class:'fl','aria-hidden':'true'},d.flag),h('span',{},d.native),d.draft?h('span',{class:'dr'},T('Draft')):null));
  btn.addEventListener('click',()=>{const open=menu.hidden;document.querySelectorAll('.dlm').forEach(m=>{m.hidden=true});document.querySelectorAll('.dl').forEach(b=>b.setAttribute('aria-expanded','false'));menu.hidden=!open;btn.setAttribute('aria-expanded',String(open))});
  menu.addEventListener('keydown',e=>{if(e.key==='Escape'){close();btn.focus()}});
  const w=h('div',{class:'dlw'},btn,menu);w.dataset.where=where||'';return w}
if(!window.__dlOutside){window.__dlOutside=1;document.addEventListener('click',e=>{if(!e.target.closest('.dlw'))document.querySelectorAll('.dlm').forEach(m=>{m.hidden=true})})}
/* the choice of this browser, then the host's language; every localStorage call is inside a try */
function dashLangStored(){try{return localStorage.getItem('dashlang')}catch(e){return null}}
async function setDashLang(code,keep){if(code===LANG)return;let t=null;
  try{const r=await fetch('/settings?lang='+encodeURIComponent(code));t=parseStrings(await r.text())}catch(e){}
  if(!t){toast(T('net_error'),'bad');return}
  S=t;LANG=code;BASE.lang=code;document.documentElement.lang=code;
  if(keep){try{localStorage.setItem('dashlang',code)}catch(e){}}
  if(document.querySelector('.app'))relang()}
async function dashInit(){const c=dashLangChoice(dashLangStored(),LANG,DASHLANGS.map(d=>d.code));if(c!==LANG)await setDashLang(c,false)}
"""

JS = _JS.replace("__DASHLANGS__", json.dumps(entries(), ensure_ascii=False))
