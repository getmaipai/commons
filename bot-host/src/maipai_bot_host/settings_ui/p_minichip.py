"""The Mini AI chip on the Home card: the tier name and one dot (green current, amber an update, blue with the percent while it downloads, red a failed update).

Both bots drew the same chip with one different address, so it lives here once (``__API__`` is the bot's API prefix). A Home page calls ``miniChip(b)`` with the
brain document that carries ``chip``; the chip opens the AI page's Updates block (the shared ``aipaths`` module). It shows only while Mini AI is installed
(``chip.show``). No bot is named here."""

CSS = """
.mchip{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px 0 12px;border:0;border-radius:99px;background:var(--hover);color:var(--fg);font:500 14px/1 var(--font);cursor:pointer;transition:background .15s}
.mchip:hover{background:color-mix(in srgb,var(--hover) 70%,var(--ac))}.mchip:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.mchip .dotl{width:10px;height:10px;border-radius:50%;flex:none;background:var(--ok)}.mchip.update_available .dotl{background:var(--warn)}.mchip.downloading .dotl{background:var(--ac)}.mchip.failed .dotl{background:var(--bad)}
.mchip .mct{color:var(--mut)}
"""

JS = r"""
/* ---- the Mini AI chip (settings_ui/p_minichip.py) ---- */
function miniChipEl(k){const txt=k.state==='downloading'?T('Updating')+' '+(k.percent||0)+'%':T(k.text);
  const el=h('button',{type:'button',class:'mchip '+k.state,'data-state':k.state,'aria-label':T('Mini AI')+': '+T(k.label)+', '+txt,onclick:()=>{AIP.sel='setup';AIP.focus='updates';nav('ai','')}},h('span',{class:'dotl'}),h('span',{class:'mcl'},T('Mini AI')+' \u00b7 '+T(k.label)),h('span',{class:'mct'},txt));
  if(k.state==='downloading')setTimeout(async()=>{if(!el.isConnected)return;const r=await api('__API__/brain/mini-ai'),n=r.ok&&r.d&&r.d.chip;if(n&&n.show&&el.isConnected)el.replaceWith(miniChipEl(n))},2000);
  return el}
function miniChip(b){const k=b&&b.chip;return k&&k.show?h('div',{class:'hm'},miniChipEl(k)):null}
"""
