"""Robot health on the shared panel: a bot hands in checks and events, every bot renders them the same way."""

from maipai_bot_host import health, linux_health, seams

OUT = """::temp
temp=56.0'C
::throttled
throttled=0x0
::disk
/dev/root 14G 13G 0.4G 97% /
::memory
Mem: 3795 451 2771 1 639 3344
::service reachy-mini-daemon.service
failed
::process kit
::log kit /home/x/kit.log
10:00:00 link ok
sign-in will be retried at the next wake: could not reach Home at https://192.0.2.5:3000
Traceback (most recent call last):
"""


def _doc():
    return health.build_health(None, connected=["r"], paired={}, started=0.0, names={"r": "Robo"}, now=10.0)


def test_parse_classifies_vitals_services_and_log_lines():
    checks, events = linux_health.parse(OUT)
    by = {c["name"]: c for c in checks}
    assert by["Temperature"]["state"] == "ok"
    assert by["Power"]["state"] == "ok"
    assert by["Disk space"]["state"] == "failed" and by["Disk space"]["advice"]
    assert by["Memory"]["state"] == "ok"
    assert by["reachy-mini-daemon"]["state"] == "failed"
    assert by["kit"]["state"] == "failed"  # no process id printed
    texts = [e["text"] for e in events]
    assert any("could not reach Home" in t for t in texts) and any("Traceback" in t for t in texts)
    assert not any("link ok" in t for t in texts)
    assert {e["source"] for e in events} == {"kit"}


def test_script_reads_what_it_is_told_and_writes_nothing():
    script = linux_health.script(services=["a.service"], processes={"kit": "kit_service[.]py"}, logs={"kit": "~/k/kit.log"})
    assert "a.service" in script and "kit_service[.]py" in script and "~/k/kit.log" in script
    assert not any(word in script for word in (" rm ", "restart", "sudo", " > ", "tee "))


def test_health_merges_the_seam_into_state_summary_and_page():
    seams.set_robot_health(
        lambda: (
            [{"name": "Disk space", "state": "failed", "message": "Disk is 97% full.", "advice": "Free some space."}],
            [{"source": "kit", "level": "warn", "text": "could not reach <Home>"}],
        )
    )
    try:
        doc = _doc()
    finally:
        seams.set_robot_health(None)
    assert doc["state"] == "failed" and "Disk is 97% full." in doc["summary"]
    assert "Free some space." in doc["advice"]
    page = health.render_page(doc).decode()
    assert "Disk is 97% full." in page and "could not reach &lt;Home&gt;" in page
    text = health.render_text(doc)
    assert "Disk is 97% full." in text and "could not reach <Home>" in text


def test_nothing_watched_does_not_claim_everything_runs():
    doc = _doc()
    assert doc["summary"] != "Everything is running."
    assert "nothing on the robot is being checked" in doc["summary"].lower()


def test_a_reader_that_raises_is_a_failed_check_not_a_broken_page():
    def boom():
        raise OSError("no route")

    seams.set_robot_health(boom)
    try:
        doc = _doc()
    finally:
        seams.set_robot_health(None)
    assert doc["state"] == "failed" and doc["checks"][0]["name"] == "Robot"


def test_inactive_is_not_running_and_names_keep_their_spaces():
    checks, events = linux_health.parse(
        "::service a.service\ninactive\n::process MaiPai Spark kit\n\n::log MaiPai Spark kit /x/kit.log\nan error\n"
    )
    by = {c["name"]: c["state"] for c in checks}
    assert by == {"a": "failed", "MaiPai Spark kit": "failed"}
    assert events[0]["source"] == "MaiPai Spark kit"


def test_log_errors_keep_the_headline_from_saying_everything_runs():
    seams.set_robot_health(lambda: ([], [{"source": "kit", "level": "error", "text": "eyes not found"}]))
    try:
        doc = _doc()
    finally:
        seams.set_robot_health(None)
    assert doc["state"] == "degraded" and "errors" in doc["summary"]


def _log(body, mtime="2026-12-16 15:15:00"):
    out = f"::boot\n2026-12-16 14:43:55\n::log kit /x\n@mtime {mtime}\n{body}"
    return [e["text"] for e in linux_health.parse(out)[1]]


def test_only_lines_since_the_last_restart_count():
    body = "old error\n2026-12-16 14:20:06 listening\nboot error before the first stamp\n2026-12-16 14:44:37 link ok\nnew error\n"
    assert _log(body) == ["boot error before the first stamp", "new error"]


def test_time_only_stamps_are_dated_backwards_from_the_last_write():
    body = "20:57:42 error yesterday\nstale error\n14:05:53 cue\n14:50:00 ok\n15:14:00 new error\n"
    assert _log(body) == ["new error"]


def test_a_log_not_written_since_the_restart_shows_nothing():
    assert _log("an error\n", mtime="2026-12-16 02:43:00") == []
