"""The shared "Wake up" page module: a row and a detail page that list only what the server says this bot has."""

from __future__ import annotations

import json
import shutil
import subprocess

import pytest

from maipai_bot_host.settings_ui import shared

METHOD = {"id": "stare", "label": "Look to wake", "description": "Safe <script>", "enabled": False, "sensitivity": "medium"}
DOM = r"""
const XLOAD={},SET=[],DETAIL={},posts=[],seen=[];const T=s=>s,pretty=s=>s,nav=()=>{},vrow=(...a)=>a,detailHead=()=>[];
function h(tag,props,...kids){const el={tag,props:props||{},kids,listeners:{},value:'',addEventListener(k,f){this.listeners[k]=f}};seen.push(el);return el}
const add=(v,...c)=>v.push(...c),grp=(t,...r)=>r,field=(l,el)=>[l,el],swRow=(label,on,fn)=>({label,on,fn});
const api=async()=>({ok:true,d:{methods:[METHOD]}}),save=async(path,body)=>{posts.push([path,body]);return{ok:true}};
"""


def test_the_detail_page_lists_the_methods_and_saves_changes():
    node = shutil.which("node")
    if node is None:
        pytest.skip("node is not installed")
    script = shared("wake")[0].JS
    source = (
        f"const METHOD={json.dumps(METHOD)};{DOM}{script}\n"
        "(async()=>{const v=[];await DETAIL['voice/wake'](v);const sw=v[0].find(x=>x.fn);await sw.fn(true);"
        "const pick=seen.find(e=>e.tag==='select');pick.value='high';await pick.listeners.change();"
        "process.stdout.write(JSON.stringify({id:SET[0].id,label:sw.label,posts}))})();"
    )
    done = subprocess.run([node, "-e", source], capture_output=True, text=True, timeout=30)
    assert done.returncode == 0, done.stderr
    out = json.loads(done.stdout)
    assert (out["id"], out["label"]) == ("wakeup", "Look to wake")
    assert out["posts"] == [
        ["__API__/wake", {"method": "stare", "enabled": True}],
        ["__API__/wake", {"method": "stare", "sensitivity": "high"}],
    ]
    assert "innerHTML" not in script
