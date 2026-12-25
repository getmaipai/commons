# Placement: the bot's Network page (add the row ids "netcheck", "netrobots" and "netaway" to that page's rows in its SettingsTable)
"""The Network page: a route check, the robots, and the away-from-home card.

The page reads one document from ``__API__/network`` (``network_page.view``): the steps, this computer's address, the robots and, when the bot has a tailnet,
the away card. The away card is status only (no switch, no key): a bot's own setup for the connection lives on its own page. Values reach the page as text nodes (``h()``
builds text, never HTML)."""

JS = r"""
/* ---- Network (settings_ui/p_network.py) ---- */
const NETP=FRONT.network?'network':'system'; /* the rows sit on the bot's own Network page, or on its System page when it has none */
XLOAD.network=()=>api('__API__/network');
const NETMARK={ok:['M5 12l5 5 9-10','var(--ok)'],warn:['M12 4l9 16H3zM12 10v4M12 17h.01','var(--warn)'],fail:['M6 6l12 12M18 6L6 18','var(--bad)']};
const netStep=s=>{const m=NETMARK[s.state]||NETMARK.warn;return h('div',{class:'r'},h('span',{class:'ri',style:'background:'+m[1]},SVG(m[0])),h('span',{class:'rl'},s.line||''))};
const netWord=a=>T('nw.phase.'+(a.phase||'not_set_up'));
SET.push({id:'netcheck',page:NETP,label:'Run a check',words:'network check route home connection steps',x:['network'],row:c=>{const d=c.x.network;if(!d)return null;return vrow(T('nw.check'),'check',d.summary||'',()=>nav(NETP,'check'))}});
SET.push({id:'netrobots',page:NETP,label:'Robots',words:'network robots online offline address computer',x:['network'],row:c=>{const d=c.x.network;if(!d)return null;return vrow(T('nw.robots'),'face',(d.robots||[]).filter(r=>r.online).length+'/'+(d.robots||[]).length,()=>nav(NETP,'robots'))}});
SET.push({id:'netaway',page:NETP,label:'Away from home',words:'network away travel tailscale private remote',x:['network'],row:c=>{const d=c.x.network;if(!d||!d.away)return null;return vrow(T('nw.away'),'remote',netWord(d.away),()=>nav(NETP,'away'))}});
DETAIL[NETP+'/check']=async v=>{add(v,...detailHead(T('nw.check'),NETP));
 const out=h('div',{});add(v,out,rowEl({label:T('nw.again'),icon:'check',go:()=>run()}));
 async function run(){out.replaceChildren(h('p',{class:'empty2'},T('nw.checking')));
  const r=await save('__API__/network/check',{});
  if(!r.ok){out.replaceChildren(h('p',{class:'empty2'},(r.d&&r.d.error)||T('net_error')));return}
  const d=r.d,steps=d.checks||[];
  out.replaceChildren(...[steps.length?grp(T('nw.steps'),...steps.map(netStep)):null,d.summary?h('p',{class:'sub'},d.summary):null,d.fix?h('p',{class:'sub'},d.fix):null].filter(Boolean))}
 await run()};
DETAIL[NETP+'/robots']=async v=>{add(v,...detailHead(T('nw.robots'),NETP));
 const r=await api('__API__/network');
 if(!r.ok){add(v,h('p',{class:'empty2'},(r.d&&r.d.error)||T('net_error')));return}
 const rs=r.d.robots||[];
 add(v,rs.length?grp(null,...rs.map(x=>rowEl({label:x.name,value:x.online?T('nw.online'):T('nw.offline'),help:x.id&&x.id!==x.name?T('nw.id')+': '+x.id:'',icon:'face'}))):h('p',{class:'empty2'},T('nw.none')),
  r.d.address?grp(T('nw.computer'),rowEl({label:T('nw.address'),value:r.d.address})):null)};
DETAIL[NETP+'/away']=async v=>{add(v,...detailHead(T('nw.away'),NETP));
 const r=await api('__API__/network');
 if(!r.ok||!r.d.away){add(v,h('p',{class:'empty2'},(r.d&&r.d.error)||T('nw.no_away')));return}
 const a=r.d.away,rows=[rowEl({label:T('nw.status'),value:netWord(a)})];
 if(a.address)rows.push(rowEl({label:T('nw.address'),value:a.address}));
 add(v,grp(null,...rows),a.line?h('p',{class:'sub'},a.line):null)};
"""

CSS = ""
