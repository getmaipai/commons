# Placement: the bot's System page (add the row id "time" to that page's rows in its SettingsTable)
"""System > Time: the time zone and where the robot gets the time (docs/plans/time-page-shared.md).

One document from ``__API__/time`` (``time_page.view``): the saved source, a status line, the short server list, the zone and whether this bot can change them.
The default is the computer the robot asks. A public server or the person's own is chosen on this page; Test asks one SNTP question from this computer. When the
bot cannot change its clock (``supported`` false) the source rows are not drawn, only the bot's own line. Values reach the page as text nodes (``h()`` builds text, never HTML)."""

JS = r"""
/* ---- Time (settings_ui/p_time.py) ---- */
const timeQ=()=>{const u=pickedUnit();return u?'?unit='+encodeURIComponent(u):''};
const timeBody=o=>{const u=pickedUnit();return u?Object.assign({unit:u},o):o};
XLOAD.tm=()=>api('__API__/time'+timeQ());
SET.push({id:'time',page:'system',label:'Time',words:'time clock zone server ntp sync date',x:['tm'],row:c=>{const t=c.x.tm;return vrow(T('tm.title'),'gear',t&&t.source?(t.source==='host'?T('tm.this_computer'):t.source):'',()=>nav('system','time'))}});
DETAIL['system/time']=async v=>{add(v,...detailHead(T('tm.title'),'system'));
 const r0=await api('__API__/time'+timeQ());
 if(!r0.ok){add(v,h('p',{class:'empty2'},(r0.d&&r0.d.error)||T('net_error')));return}
 const d=r0.d,box=h('div');let result='',own='';
 const known=a=>(d.servers||[]).some(s=>s.address===a),mine=d.source!=='host'&&!known(d.source);
 const reread=async()=>{const x=await api('__API__/time'+timeQ());if(x.ok)Object.assign(d,x.d);draw()};
 const pick=async src=>{const r=await save('__API__/time',timeBody({source:src}));if(r.ok){result='';own='';await reread()}return r.ok};
 const choice=(title,sub,sel,fn)=>h('button',{type:'button',class:'r go','aria-pressed':String(sel),onclick:fn},h('span',{class:'rl'},title),sub?h('span',{class:'rv'},sub):null,sel?h('span',{class:'rv'},'\u2713'):null);
 const zone=()=>{const z=d.zone;if(!z||!d.supported)return null;
  const sel=h('select',{'aria-label':T('tm.zone'),style:'border:0;background:none;color:var(--fg);font:inherit;text-align:right;max-width:60%',onchange:async e=>{const old=z.id,r=await save('__API__/time/zone',timeBody({zone:e.target.value}));if(r.ok)z.id=e.target.value;else e.target.value=old}});
  for(const o of z.zones)sel.append(h('option',{value:o.id,selected:o.id===z.id},o.label));
  return rowEl({label:T('tm.zone'),icon:'gear',control:sel})};
 const draw=()=>{box.replaceChildren();
  const addr=h('input',{class:'tx',type:'text',value:mine?d.source:own,maxlength:63,placeholder:'time.example.com','aria-label':T('tm.address'),
   oninput:e=>{own=e.target.value},onchange:async e=>{const t=e.target.value.trim();if(t)await pick(t)}});
  const rows=d.supported?[choice(T('tm.this_computer'),T('tm.default'),d.source==='host',()=>pick('host')),...(d.servers||[]).map(s=>choice(s.title,s.address,d.source===s.address,()=>pick(s.address))),
   choice(T('tm.own'),mine?d.source:'',mine,()=>addr.focus()),rowEl({label:T('tm.address'),control:addr})]:[];
  const testRow=rowEl({label:T('tm.test'),icon:'check',go:async()=>{const t=(own||'').trim()||d.source,r=await api('__API__/time/test',{source:t});
   result=(r.d&&(r.d.message||r.d.error))||T('net_error');toast(result,r.ok&&r.d.ok?'':'bad');draw()}});
  add(box,h('p',{class:'sub',role:'status'},d.line||''),
   grp(null,zone()),
   rows.length?grp(T('tm.source'),...rows):null,
   grp(null,testRow),result?h('p',{class:'sub',role:'status'},result):null,
   h('p',{class:'sub'},T('tm.privacy_public')),h('p',{class:'sub'},T('tm.privacy_default')))};
 add(v,box);draw()};
"""

CSS = ""
