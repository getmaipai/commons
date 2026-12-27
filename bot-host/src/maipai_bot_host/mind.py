"""In-memory event hub for a bot's live mind view."""

# ruff: noqa: E501

from __future__ import annotations

import threading
import time
from collections import deque
from collections.abc import Callable, Mapping
from typing import Any, Protocol


def validate_event(raw: object) -> dict[str, Any] | None:
    """Return a clean event or None when any supplied field is invalid."""
    if not isinstance(raw, Mapping):
        return None
    lane, kind, summary = raw.get("lane"), raw.get("kind"), raw.get("summary")
    if lane not in {"sense", "think", "do"} or not isinstance(kind, str) or not kind.strip() or not isinstance(summary, str):
        return None
    if len(summary) > 300 or ("reason" in raw and (not isinstance(raw["reason"], str) or len(raw["reason"]) > 120)):
        return None
    event: dict[str, Any] = {"lane": lane, "kind": kind[:80], "summary": summary}
    if "reason" in raw:
        event["reason"] = raw["reason"]
    if "confidence" in raw:
        value = raw["confidence"]
        if isinstance(value, bool) or not isinstance(value, int | float) or not 0 <= value <= 1:
            return None
        event["confidence"] = float(value)
    if "t" in raw:
        value = raw["t"]
        if isinstance(value, bool) or not isinstance(value, int | float):
            return None
        event["t"] = float(value)
    if "boxes" in raw:
        boxes = raw["boxes"]
        if not isinstance(boxes, list) or len(boxes) > 30:
            return None
        clean = []
        for box in boxes:
            if not isinstance(box, Mapping) or not isinstance(box.get("label"), str):
                return None
            item = {key: box.get(key) for key in ("x", "y", "w", "h")}
            if any(isinstance(v, bool) or not isinstance(v, int | float) or not 0 <= v <= 1 for v in item.values()):
                return None
            item["label"] = box["label"][:100]
            if "confidence" in box:
                value = box["confidence"]
                if isinstance(value, bool) or not isinstance(value, int | float) or not 0 <= value <= 1:
                    return None
                item["confidence"] = float(value)
            clean.append(item)
        event["boxes"] = clean
    return event


class MindSource(Protocol):
    def start(self, publish: Callable[[dict[str, Any]], None], frame: Callable[[bytes], None]) -> None: ...
    def stop(self) -> None: ...
    def senses(self) -> list[dict[str, Any]]: ...


class MindHub:
    """Thread safe ring and viewer lifecycle around one source."""

    def __init__(self, source: MindSource, grace_s: float = 3.0) -> None:
        self.source, self.grace_s = source, max(0.0, grace_s)
        self._lock = threading.RLock()
        self._lifecycle_lock = threading.Lock()
        self._changed = threading.Condition(self._lock)
        self._events: deque[dict[str, Any]] = deque(maxlen=200)
        self._now: dict[str, dict[str, Any]] = {}
        self._summary_changed: dict[str, float] = {}
        self._seq = self._frame_seq = 0
        self._jpeg: bytes | None = None
        self._viewers = 0
        self._running = False
        self._stop_timer: threading.Timer | None = None
        self._start_error: str | None = None

    def attach(self) -> None:
        with self._lifecycle_lock:
            with self._lock:
                self._viewers += 1
                if self._stop_timer:
                    self._stop_timer.cancel()
                    self._stop_timer = None
                if self._running:
                    return
                self._running = True
            try:
                self.source.start(self.publish, self.publish_frame)
            except Exception as error:
                with self._lock:
                    self._start_error = f"Mind source could not start: {error}. Fix the source and restart the host."
                    self._running = False
            else:
                with self._lock:
                    self._start_error = None

    def detach(self) -> None:
        with self._lock:
            self._viewers = max(0, self._viewers - 1)
            if self._viewers == 0 and self._running:
                self._stop_timer = threading.Timer(self.grace_s, self._stop_if_idle)
                self._stop_timer.daemon = True
                self._stop_timer.start()

    def _stop_if_idle(self) -> None:
        with self._lifecycle_lock:
            with self._lock:
                if self._viewers or not self._running:
                    return
                self._running = False
            try:
                self.source.stop()
            finally:
                with self._changed:
                    self._events.clear()
                    self._now.clear()
                    self._summary_changed.clear()
                    self._jpeg = None
                    self._changed.notify_all()

    def publish(self, raw: dict[str, Any]) -> None:
        event = validate_event(raw)
        if event is None:
            return
        with self._changed:
            previous = self._now.get(event["kind"])
            event.setdefault("t", time.time())
            if previous is None or previous.get("summary") != event["summary"]:
                self._summary_changed[event["kind"]] = event["t"]
            self._seq += 1
            event["seq"] = self._seq
            self._events.append(event)
            self._now[event["kind"]] = event
            self._changed.notify_all()

    def publish_frame(self, jpeg: bytes) -> None:
        if not isinstance(jpeg, bytes) or len(jpeg) > 512 * 1024 or not jpeg.startswith(b"\xff\xd8"):
            return
        with self._changed:
            self._jpeg = jpeg
            self._frame_seq += 1
            self._changed.notify_all()

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            senses = []
            try:
                senses = self.source.senses()
            except Exception as error:
                senses = [
                    {
                        "id": "source",
                        "label": "Mind source",
                        "available": False,
                        "why": f"Could not read senses: {error}. Fix the source and restart the host.",
                    }
                ]
            if self._start_error:
                senses = [{"id": "source", "label": "Mind source", "available": False, "why": self._start_error}]
            return {
                "senses": senses,
                "events": list(self._events),
                "now": list(self._now.values()),
                "summary_changed": dict(self._summary_changed),
                "seq": self._seq,
                "frame_seq": self._frame_seq,
            }

    def summary_changed(self) -> dict[str, float]:
        with self._lock:
            return dict(self._summary_changed)

    def senses(self) -> list[dict[str, Any]]:
        with self._lock:
            try:
                senses = self.source.senses()
            except Exception as error:
                senses = [
                    {
                        "id": "source",
                        "label": "Mind source",
                        "available": False,
                        "why": f"Could not read senses: {error}. Fix the source and restart the host.",
                    }
                ]
            if self._start_error:
                return [{"id": "source", "label": "Mind source", "available": False, "why": self._start_error}]
            return senses

    def wait(self, event_seq: int, frame_seq: int, timeout: float) -> tuple[list[dict[str, Any]], int | None]:
        with self._changed:
            self._changed.wait_for(lambda: self._seq > event_seq or self._frame_seq > frame_seq, timeout)
            events = [event for event in self._events if event["seq"] > event_seq]
            frame = self._frame_seq if self._frame_seq > frame_seq else None
            return events, frame

    def frame(self) -> bytes | None:
        with self._lock:
            return self._jpeg


def page() -> str:
    """Standalone page body, wrapped by the shared dashboard shell by the server."""
    return """<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Mind</title><style>
    body{margin:0;background:var(--bg,#f5f5f7);color:var(--ink,#202124);font:15px system-ui,sans-serif}main{max-width:1100px;margin:auto;padding:20px}h1{font-size:28px;margin:0 0 6px}.sub{color:#687078;margin:0 0 14px}.status{padding:10px 12px;border-radius:12px;border:1px solid #2e9e68;color:inherit;margin-bottom:14px}.status.off{border-color:#c4473a}.mode{font-size:24px;font-weight:650;margin-bottom:14px}.mode .muted{font-size:16px;font-weight:400;margin-top:8px}.picture{position:relative;width:100%;max-height:58vh;aspect-ratio:16/9;background:#17191b;border-radius:16px;overflow:hidden}.picture img,.picture canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}.picture canvas{pointer-events:none}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:16px 0}.card{background:#fff;border:1px solid #e0e2e4;border-radius:14px;padding:14px}.card h2{font-size:16px;margin:0 0 10px}.item{border-top:1px solid #eceef0;padding:9px 0}.item:first-of-type{border:0}.muted,.meta{color:#69737b;font-size:13px}.timeline{margin-top:12px}.filters{display:flex;gap:8px;margin-bottom:10px}.filters button{border:1px solid #8a9299;background:transparent!important;color:inherit!important;border-radius:20px;padding:6px 12px}.filters button.on{background:#2f6fde!important;color:#fff!important;border-color:#2f6fde}.warn{border-color:#f0d29e;background:#fff8e9}@media(max-width:700px){main{padding:14px}.grid{grid-template-columns:1fr}.picture{aspect-ratio:4/3}}
    </style></head><body><main><h1>Mind</h1><p class="sub">A live view of what is sensed, considered, and done.</p><div id="status" class="status">Connecting…</div><div class="card mode"><div id="modeNow">Mode not reported</div><div id="bodyNow" class="muted">Body activity not reported</div></div><div class="picture"><img id="frame" alt="Live picture"><canvas id="boxes"></canvas></div><section class="grid"><div class="card"><h2>Senses</h2><div id="senseNow"></div></div><div class="card"><h2>Thinking</h2><div id="thinkNow"></div></div><div class="card"><h2>Doing</h2><div id="doNow"></div></div></section><section id="unavailable" class="card warn" hidden><h2>Not available</h2><div id="missing"></div></section><section class="card timeline"><h2>Timeline</h2><div class="filters"><button class="on" data-lane="all">All</button><button data-lane="sense">Senses</button><button data-lane="think">Thinking</button><button data-lane="do">Doing</button></div><div id="events"></div></section></main><script>
    const statusEl=document.getElementById('status'),img=document.getElementById('frame'),canvas=document.getElementById('boxes'),ctx=canvas.getContext('2d');let events=[],now={},lane='all',frameSeq=0,summaryChanged={};
    function age(t){let s=Math.max(0,Math.floor(Date.now()/1000-t));return s<2?'just now':s<60?s+'s ago':s<3600?Math.floor(s/60)+'m ago':Math.floor(s/3600)+'h ago'}
    function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
    function card(e){const n=document.createElement('div');n.className='item';n.append(el('div',e.summary));let meta=age(e.t);if(e.reason)meta+=' · '+e.reason;if(e.confidence!==undefined)meta+=' · '+Math.round(e.confidence*100)+'%';n.append(el('div',meta,'meta'));return n}
    function render(){if(document.hidden)return;showMode();for(const [id,l] of [['senseNow','sense'],['thinkNow','think'],['doNow','do']]){const n=document.getElementById(id);n.replaceChildren();const list=Object.values(now).filter(e=>e.lane===l);if(!list.length)n.append(el('div','Nothing reported yet.','muted'));list.sort((a,b)=>b.t-a.t).forEach(e=>n.append(card(e)))}const list=document.getElementById('events');list.replaceChildren();const shown=events.filter(e=>lane==='all'||e.lane===lane).slice().reverse();if(!shown.length)list.append(el('div','No events yet.','muted'));collapse(shown).forEach(r=>{const c=card(r.e);if(r.n>1)c.lastChild.textContent+=' · '+r.n+' times';list.append(c)});document.querySelectorAll('.filters button').forEach(b=>b.classList.toggle('on',b.dataset.lane===lane));draw()}
    function collapse(rows){const out=[];for(const e of rows){const last=out.find((r,i)=>i>=out.length-4&&r.e.kind===e.kind&&r.e.summary===e.summary&&r.e.reason===e.reason);if(last)last.n++;else out.push({e,n:1})}return out}
    function showMode(){for(const [kind,id,label] of [['mode','modeNow','Mode not reported'],['body_activity','bodyNow','Body activity not reported']]){const e=now[kind],n=document.getElementById(id);if(!e){n.textContent=label;continue}const since=summaryChanged[kind]||e.t;n.textContent=e.summary+' · for '+Math.max(0,Math.floor(Date.now()/1000-since))+'s'+(e.reason?' · because '+e.reason:'')}}
    function draw(){if(!img.naturalWidth)return;const r=canvas.getBoundingClientRect(),d=devicePixelRatio||1;canvas.width=r.width*d;canvas.height=r.height*d;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,r.width,r.height);const e=events.slice().reverse().find(x=>Array.isArray(x.boxes));if(!e||Date.now()/1000-e.receivedAt>=3)return;const scale=Math.min(r.width/img.naturalWidth,r.height/img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale,left=(r.width-w)/2,top=(r.height-h)/2;e.boxes.forEach(b=>{const x=left+b.x*w,y=top+b.y*h,bw=b.w*w,bh=b.h*h;ctx.strokeStyle='#49e3a0';ctx.lineWidth=2;ctx.strokeRect(x,y,bw,bh);ctx.fillStyle='#49e3a0';ctx.font='13px system-ui';ctx.fillText(b.label,x+3,y+16)})}
    document.querySelectorAll('.filters button').forEach(b=>b.onclick=()=>{lane=b.dataset.lane;render()});window.addEventListener('resize',draw);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});setInterval(render,1000);
    const stream=new EventSource('/mind/events');stream.onopen=()=>{statusEl.textContent='Connected';statusEl.classList.remove('off')};stream.onerror=()=>{statusEl.textContent='Disconnected. Reconnecting…';statusEl.classList.add('off')};stream.onmessage=ev=>{const d=JSON.parse(ev.data);if(d.summary_changed)summaryChanged={...summaryChanged,...d.summary_changed};if(d.senses){const missing=d.senses.filter(s=>s.available===false),box=document.getElementById('unavailable'),list=document.getElementById('missing');box.hidden=!missing.length;list.replaceChildren();missing.forEach(s=>{const n=document.createElement('div');n.className='item';n.append(el('strong',s.label+': '),el('span',s.why));list.append(n)})}(d.events||[]).forEach(add);if(d.event)add(d.event);if(d.frame&&d.frame!==frameSeq){frameSeq=d.frame;img.src='/mind/frame?seq='+d.frame}};
    function add(e){e.receivedAt=Date.now()/1000;events.push(e);now[e.kind]=e;if(events.length>200)events.shift();render()}
    </script></body></html>"""
