import asyncio
import json

from maipai_bot_host.speech import duplex_server as ds


def test_plan_p39_a_greeting_in_a_partial_sends_a_cue_before_the_final():
    sent: list[dict] = []

    class Socket:
        async def send(self, payload):
            sent.append(json.loads(payload))

    async def go():
        seams = ds.Seams(transcriber=lambda: None, reply=lambda *a: "", speak=lambda text: b"")
        session = ds._Session(Socket(), seams)
        await session.on_event(ds.TranscriptEvent("speechStart"))
        await session.on_event(ds.TranscriptEvent("partial", "hi there"))
        await session.on_event(ds.TranscriptEvent("partial", "hi there friend"))

    asyncio.run(go())
    assert sent == [{"type": "cue", "cue": "notice"}]
