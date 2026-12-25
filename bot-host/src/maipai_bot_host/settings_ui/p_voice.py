# ruff: noqa: E501
# Placement: the bot's Voice page (call voiceList(o) for the voice list and set DETAIL['<page>/wakeword']=wakeMakerView('<page>'))
"""The shared Voice frame: the list of voices (installed, download, Play) and the wake word maker.

Both bots drew the same list and the same maker; only the address prefix, the robot picker and whether a voice can be chosen differed. The rows of the Voice page
and the speech and listening settings stay each bot's own. The routes are the shared ones (``voices``, ``voice/test``, ``voices/download``, ``wakeword``): every
POST carries the kit's ``lang``, which they ignore. Values reach the page as text nodes."""

CSS = r"""
.vp{margin:0 0 20px;display:flex;flex-direction:column;gap:12px}
.vp .vph{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.vp h2{margin:0;font:700 18px/1.3 var(--font)}
.vp .vpg{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:10px}
.vpr{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-content:space-between;align-items:center;padding:12px 14px;border-radius:14px;background:var(--grp)}
.vpr.sel{box-shadow:0 0 0 3px var(--ac) inset;background:color-mix(in srgb,var(--ac) 12%,var(--grp))}
.vpr .vpl1{display:flex;gap:12px;align-items:flex-start;cursor:pointer;min-width:0}.vpr input[type=radio]{margin-top:3px;width:20px;height:20px;flex:none;accent-color:var(--ac)}
.vpr .vpt{display:flex;flex-direction:column;gap:3px;min-width:0}.vpr .vpt b{font:600 16px/1.25 var(--font);display:flex;gap:6px;align-items:center}.vpr .vpc{color:var(--ok)}
.vpr .vpd,.vpr .vpm{color:var(--mut);font-size:13px;line-height:1.35;overflow-wrap:anywhere}
.vpr .vpt i{align-self:flex-start;font:600 12px/1 var(--font);font-style:normal;padding:4px 9px;border-radius:99px;background:var(--ac);color:var(--on-ac)}
.vpr .vpb{display:flex;gap:8px;align-items:center}.vpr .btn{min-height:40px;padding:0 14px}.vpr .brprog{grid-column:1/-1}.vpr .brprog .wzres{margin:0;text-align:left}
.vp .vpn:empty{display:none}.vp audio{width:100%;max-width:420px}
.a2 .col:has(.vp){max-width:1240px}
@media(max-width:560px){.vp .vpg{grid-template-columns:1fr}}
"""

JS = r"""
/* ---- Voice list and wake word maker (settings_ui/p_voice.py) ---- */
Object.assign(DEPS,{wakepkg:['Needs the wake word package switched on.','How to turn it on']});
/* the list of voices: what is installed, a download for the rest, a sentence to play. o={choose(id)->Promise<bool> (rows get radios; omit to only list), current()->id in use, body:{...} added to the Play request} */
async function voiceList(o){
  const sec=h('section',{class:'vp','aria-label':T('Voice')}),note=h('p',{class:'sub vpn',role:'status','aria-live':'polite'}),state={d:null,msg:'',audio:null};
  const say=(m,bad)=>{note.textContent=m||'';note.className='sub vpn'+(bad?' bad':'');if(state.audio){state.audio.remove();state.audio=null}};
  const play=async(btn,voiceId)=>{const old=btn.textContent;btn.disabled=true;btn.textContent=T('Playing...');say('');let wait=0;
   const r=await api('__API__/voice/test',Object.assign({voice:voiceId},o.body||{})),d=r.d||{};
   if(r.ok){wait=(d.seconds||3)*1000}
   else{say(T(d.error||'net_error'),true);const pv=d.preview;if(pv&&pv.wav_b64){say(T('The robot is not connected. Connect it, then try again.')+' '+T('Here is a preview in this browser instead.'),true);state.audio=h('audio',{controls:true,src:'data:audio/wav;base64,'+pv.wav_b64,'aria-label':T('Test voice')});note.after(state.audio);try{await state.audio.play()}catch(e){}}}
   setTimeout(()=>{btn.disabled=false;btn.textContent=old},wait)};
  const draw=()=>{const d=state.d;if(!sec.isConnected&&sec.dataset.drawn)return;sec.dataset.drawn='1';
   const dl=d.download||{},busy=dl.state==='downloading'||dl.state==='unpacking';
   const def=d.kind==='server'?'':d.default,cur=o.current?o.current():'';
   const rows=o.choose&&d.kind==='server'?[{id:'',name:T('Default voice'),description:'',installed:true},...d.voices]:d.voices;
   const eff=rows.some(x=>x.installed&&x.id===(cur||def))?(cur||def):def;
   const choose=async x=>{const ok=await o.choose(x.id===d.default?'':x.id);if(ok)toast(T('Saved'));draw()};
   const row=x=>{const sel=x.installed&&x.id===eff,mine=busy&&dl.voice===x.id;
    const meta=[x.size_bytes?brwSize(x.size_bytes):'',x.license||''].filter(Boolean).join(' \u00b7 ');
    const radio=o.choose?h('input',{type:'radio',name:'voice',value:x.id,checked:sel,disabled:!x.installed,onchange:()=>choose(x)}):null;
    const text=h('span',{class:'vpt'},h('b',{},x.installed&&x.id!==''?[h('span',{class:'vpc','aria-label':T('Installed'),title:T('Installed')},'\u2713'),' ',x.name]:x.name),
     x.description?h('span',{class:'vpd'},x.description):null,meta?h('span',{class:'vpm'},meta):null,sel?h('i',{},T('In use')):null);
    const acts=h('span',{class:'vpb'});
    if(x.installed){const b=h('button',{type:'button',class:'btn vpplay','aria-label':T('Play')+': '+x.name,onclick:()=>play(b,x.id)},T('Play'));acts.append(b)}
    else if(!mine){const b=h('button',{type:'button',class:'btn vpdl','data-voice':x.id,disabled:busy,onclick:async()=>{b.disabled=true;say('');const r=await api('__API__/voices/download',{id:x.id});if(!r.ok||(r.d&&r.d.ok===false)){say(T((r.d&&r.d.error)||'net_error'),true);b.disabled=false;return}state.started=true;poll()}},T('Download {size}').replace('{size}',brwSize(x.size_bytes||0)));acts.append(b)}
    const prog=mine?h('div',{class:'brprog'},h('p',{class:'wzres',role:'status','data-state':'busy'},T(dl.message)+' '+(dl.percent||0)+'%'),h('div',{class:'upbar',role:'progressbar','aria-label':T('Download'),'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':dl.percent||0},h('i',{style:'width:'+(dl.percent||0)+'%'})),h('button',{type:'button',class:'btn brcancel vpstop',onclick:async()=>{await api('__API__/voices/stop',{})}},T('Stop'))):null;
    return h('div',{class:'vpr'+(sel?' sel':''),'data-voice':x.id},h(o.choose?'label':'div',{class:'vpl1'},radio,text),acts,prog)};
   const test=h('button',{type:'button',class:'btn pri vptest',onclick:()=>play(test,eff)},T('Test voice'));
   sec.replaceChildren(...(rows.length?[h('div',{class:'vph'},h('h2',{},T('Choose a voice')),test),h('div',{class:'vpg',role:o.choose?'radiogroup':null,'aria-label':T('Choose a voice')},...rows.map(row))]:[h('div',{class:'rows'},rowEl({label:T('Voice'),icon:'mic',help:T('Your speech engine has one voice. Voices appear here when it offers more.'),control:[test]}))]),
    note,h('p',{class:'sub vpk'},T('Short built-in phrases such as connection messages keep the original voice.')));
   if(!busy&&state.started&&dl.state&&dl.state!=='idle'){say(T(dl.message),dl.state==='failed')}};
  const poll=async()=>{const r=await api('__API__/voices');if(!r.ok)return;state.d=r.d;draw();const s=(r.d.download||{}).state;if(s==='downloading'||s==='unpacking')setTimeout(poll,800);else if(state.started&&s==='ready'){state.started=false;toast(T('The voice is installed. Select it to use it.'))}};
  const first=await api('__API__/voices');if(!first.ok)return null;state.d=first.d;draw();const s0=(first.d.download||{}).state;if(s0==='downloading'||s0==='unpacking')setTimeout(poll,800);return sec
}
/* the wake word maker view for a page (only when the host package is on) */
function wakeMakerView(page){return async v=>{add(v,...detailHead(T('Wake word'),page));
 const first=await api('__API__/wakeword');
 if(!first.ok){add(v,h('p',{class:'empty2'},(first.d&&first.d.error)||T('net_error')));return}
 if(!first.d.enabled){add(v,grp(null,lockedRow(pkgLock('wakepkg','wake_word_maker',T('Make your own wake word')))));return}
 const fmt=(k,o)=>T(k).replace(/\{(\w)\}/g,(m,x)=>o[x]);
 const name=h('input',{class:'tx',type:'text',value:'',maxlength:32,'aria-label':T('ww.name'),placeholder:T('ww.name')});
 const info=h('p',{class:'sub',role:'status','aria-live':'polite'}),out=h('p',{class:'sub'});
 const w=()=>name.value.trim().toLowerCase();
 const draw=async()=>{const word=w(),r=word?await api('__API__/wakeword/'+encodeURIComponent(word)):first;const d=r.ok?r.d:first.d;const k=d.counts||{positive:0,negative:0};
  info.textContent=fmt('ww.counts',{w:k.positive,o:k.negative,n:d.need});const s=d.status||{};out.textContent=(s.message||'')+(d.installed?' '+fmt('ww.installed',{w:d.installed.word}):'')};
 async function record(kind){
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia)){toast(T('ww.no_mic'),'bad');return}
  if(!w()){toast(T('ww.name'),'bad');return}
  info.textContent=T('ww.recording');toast(T('ww.recording'));
  let stream;try{stream=await navigator.mediaDevices.getUserMedia({audio:true})}catch(e){toast(T('ww.no_mic'),'bad');return}
  const ctx=new (window.AudioContext||window.webkitAudioContext)(),src=ctx.createMediaStreamSource(stream),proc=ctx.createScriptProcessor(4096,1,1),chunks=[];
  proc.onaudioprocess=e=>chunks.push(new Float32Array(e.inputBuffer.getChannelData(0)));src.connect(proc);proc.connect(ctx.destination);
  await new Promise(r=>setTimeout(r,1100));proc.disconnect();src.disconnect();stream.getTracks().forEach(t=>t.stop());const rate=ctx.sampleRate;ctx.close();
  const all=new Float32Array(chunks.reduce((n,c)=>n+c.length,0));let o=0;for(const c of chunks){all.set(c,o);o+=c.length}
  const n=16000,pcm=new Int16Array(n);for(let i=0;i<n;i++){const x=all[Math.min(all.length-1,Math.floor(i*rate/16000))]||0;pcm[i]=Math.max(-1,Math.min(1,x))*32767}
  const buf=new ArrayBuffer(44+pcm.length*2),dv=new DataView(buf),W=(a,s)=>{for(let i=0;i<s.length;i++)dv.setUint8(a+i,s.charCodeAt(i))};
  W(0,'RIFF');dv.setUint32(4,36+pcm.length*2,true);W(8,'WAVEfmt ');dv.setUint32(16,16,true);dv.setUint16(20,1,true);dv.setUint16(22,1,true);dv.setUint32(24,16000,true);dv.setUint32(28,32000,true);dv.setUint16(32,2,true);dv.setUint16(34,16,true);W(36,'data');dv.setUint32(40,pcm.length*2,true);
  new Int16Array(buf,44).set(pcm);let bin='';const bytes=new Uint8Array(buf);for(let i=0;i<bytes.length;i+=0x8000)bin+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
  const r=await api('__API__/wakeword/clip',{word:w(),kind,wav_b64:btoa(bin)});if(!r.ok)toast(r.d.error||T('ww.error'),'bad');else toast(T('Saved'));await draw()}
 const post=async a=>{const r=await api('__API__/wakeword/'+a,{word:w()});if(!r.ok)toast(r.d.error||T('ww.error'),'bad');else toast(T('Saved'));await draw();return r};
 const poll=async()=>{await draw();const r=await api('__API__/wakeword/'+encodeURIComponent(w()));if(r.ok&&r.d.status&&r.d.status.state==='running')setTimeout(poll,1500)};
 add(v,grp(null,rowEl({label:T('Wake word'),icon:'mic',control:name}),
   rowEl({label:T('ww.rec_word'),icon:'mic',go:()=>record('positive')}),
   rowEl({label:T('ww.rec_other'),icon:'talk',go:()=>record('negative')}),
   rowEl({label:T('ww.train'),icon:'gear',go:async()=>{await post('train');poll()}}),
   rowEl({label:T('ww.install'),icon:'check',go:()=>post('install')})),
  info,out,moreFold(rowEl({label:T('ww.clear'),go:()=>post('clear')}),h('p',{class:'rh'},T('ww.help'))));
 await draw()};}
"""
