---
title: "Every bot stays in character when Home is slow or overloaded"
type: decision
audience: developer
status: proposed
date: 2026-12-22
---
Summary: a bot never waits in silence on Home. Each bot times every turn itself, shows it is working at once, gives up quietly after a fixed time, and logs the wait. Home tells bots how loaded it is and serves voice turns before background work.

## Context

On 2026-12-22 three robot turns reached "Home started working on an answer" and then stayed silent for 12 s, 15 s and 74 s, with no failure recorded. Normal turns got first words in 0.3 to 3.5 s. The Mac Studio that serves Home also runs the watcher's test suites and dev jobs (load average 8 at the time, 23 low-memory events that day in the Stack log). The hub log that would name the cause is readable by root only. Home's answer path has no unbounded wait on the bot, so the cause is load or a stuck model call, not the bot.

Two things made this worse. Only Home saw the wait, so nobody could read it without root. And the bot had nothing to do while it waited, so it looked broken.

## Decision

1. **The bot owns a turn clock** (commons `bot-host`, shared by every bot, a body-specific part stays a seam). From the end of the person's speech: at once, the listening pose stays and a small local "heard you" cue plays; at 2 s with no first words, a thinking motion starts; at 8 s the motion repeats once. At 25 s the bot ends the turn quietly: pose relaxes, listening resumes, one soft sound. The default is motion and sound with no spoken sentence. A spoken line from the bot's own canned clips (capability `canned_clips`) is an owner setting, off until the owner picks the wording.
2. **The bot logs every turn's waits** (time to first words, to first sound, to done) in its own record, with no words. This is the evidence that was missing, and it needs no access to the hub.
3. **Home publishes a load grade** (`ready`, `busy`, `overloaded`) on the link every few seconds, from memory pressure, queue depth and the p95 of the last 10 turns' first words. A bot on `busy` starts the thinking motion at 1 s, on `overloaded` it says so on its status page. Bots never guess from their own timing alone.
4. **Home serves people first.** Voice turns from bots and chat get an interactive lane. Background callers (print watch, memory judges, perception that nobody is waiting for) wait or are shed in that order when the grade is `busy`. Dev jobs and test suites on the hub machine pause when the grade is `overloaded` and run at low priority otherwise.
5. **The Stack queues by priority.** One background request at a time may hold the chat engine; an interactive request goes next, never ahead mid-generation.
6. **The turn check before the model is capped.** The live health read before each spoken turn waits 3 s, then uses the last known state.

## Consequences

- Every bot behaves the same way under load, because the clock lives in `bot-host` and a new bot only supplies its motion and sound.
- A slow Home looks like a thinking bot, never a frozen one. After 25 s the bot is back to listening, so the next look or wake works.
- Cost: a load grade to maintain, a lane in Home, a priority queue in the Stack, and one new trace stage in the spec (`reply_waiting`) so Home's own record shows where a wait sits.
- Not solved: a Home that is overloaded all day. The grade makes that visible; moving dev jobs off the hub machine is the owner's call.

## Alternatives we turned down

- A spoken apology from Home after 20 s: tried on 2026-12-22 and rejected by the owner. It also fixed only Home, not other bots.
- A bot-only timeout with no Home change: hides the wait but leaves the cause and keeps background work ahead of people.

## Where to read more

Build order: (1) bot-host turn clock and wait log, tagged, then each bot bumps its pin, with a fake Home that delays first words by 0, 3, 10 and 30 s as the test for every bot; (2) Home load grade and lanes; (3) Stack priority queue; (4) the 3 s cap and the `reply_waiting` stage. Open for the owner: whether the 25 s give-up speaks, and the grade thresholds. Incident record: reachy-mini `docs/dev/agent/design-lessons.md`.
