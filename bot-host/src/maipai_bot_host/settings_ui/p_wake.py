# Placement: the bot's Voice page (add the row id "wakeup" to that page's rows in its SettingsTable)
"""The "Wake up" row and detail page: only the wake methods this bot has, each with a switch and a sensitivity."""

JS = r"""
/* ---- Voice > Wake up ---- */
XLOAD.wakeup=()=>api('__API__/wake');
SET.push({id:'wakeup',page:'voice',label:'Wake up',words:'wake word physical touch look sensitivity',x:['wakeup'],row:c=>{const d=c.x.wakeup;if(!d||!d.methods)return null;return vrow(T('Wake up'),'info',d.methods.filter(m=>m.enabled).map(m=>T(m.label)).join(', ')||T('Off'),()=>nav('voice','wake'))}});
DETAIL['voice/wake']=async v=>{add(v,...detailHead(T('Wake up'),'voice'));
 const r=await api('__API__/wake');
 if(!r.ok){add(v,h('p',{class:'empty2'},(r.d&&r.d.error)||T('net_error')));return}
 for(const m of r.d.methods){
  const pick=h('select',{'aria-label':T(m.label)+' '+T('sensitivity')},...['low','medium','high'].map(o=>h('option',{value:o},T(pretty(o)))));
  pick.value=m.sensitivity;let was=m.sensitivity;
  pick.addEventListener('change',async()=>{if((await save('__API__/wake',{method:m.id,sensitivity:pick.value})).ok)was=pick.value;else pick.value=was});
  add(v,grp(null,
   swRow(T(m.label),m.enabled,async enabled=>(await save('__API__/wake',{method:m.id,enabled})).ok,{icon:'info'}),
   h('p',{class:'sub'},T(m.description)),
   field(T('Sensitivity'),pick)))}};
"""

CSS = ""
