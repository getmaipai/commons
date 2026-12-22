---
title: "Every bot stays in character when Home is slow or overloaded"
type: decision
audience: developer
status: proposed
date: 2026-12-22
---
Summary: slowness is prevented first and coped with second. Home keeps capacity for voice turns that nothing else can take, a small always-ready model answers at once, and each bot can act without Home. The bot turn clock below is the last safety net, not the design.

## Context

On 2026-12-22 three robot turns reached "Home started working on an answer" and then stayed silent for 12 s, 15 s and 74 s, with no failure recorded. Normal turns got first words in 0.3 to 3.5 s. The Mac Studio that serves Home also runs the watcher's test suites and dev jobs (load average 8, 23 low-memory events that day). The hub log that would name the cause is readable by root only. Home's answer path has no unbounded wait on the bot, so the cause is load or a stuck model call, not the bot.


## Decision

**Order of defense (revised the same day, after the owner asked for a better design).** The first draft below only coped with a slow Home. A better design keeps Home from being slow to a person, and lets a bot stand on its own, which is platform principle 2 (the robot is complete without a hub):

- **A. Reserve, do not queue.** The hub machine holds a fixed share of memory and one chat slot for interactive turns. Test suites, dev jobs and background callers can never take it, so load on the machine cannot reach a voice turn. If a dev job would break the reservation it does not start. Moving dev work to another machine is the clean form of this.
- **B. A small model is always ready.** A tiny resident model answers in under half a second: it acknowledges, handles simple commands and short questions, and hands anything harder to the big model while the bot already has words to show. A cold or busy big model then costs a longer answer, never a silent one.
- **C. Each bot has its own floor.** Every bot declares what it can do with no Home (`own_brain`, `canned_clips`, wake, listening pose, local commands such as volume or sleep) and uses it when Home is slow or gone, so "Home is overloaded" and "Home is off" behave the same.
- **D. The turn clock, wait log and load grade (items 1 to 6) stay as the safety net and as the evidence.** They matter most when A to C fail.

The safety net, in detail:

1. **Bot turn clock** (commons `bot-host`; a body only supplies its motion and sound). From the end of speech: the listening pose and a local "heard you" cue at once, a thinking motion at 2 s and again at 8 s, and at 25 s the bot relaxes and listens again with one soft sound. No spoken sentence by default; a line from the bot's own `canned_clips` is an owner setting.
2. **Wait log.** Each bot records time to first words, first sound and done, with no words, readable without root.
3. **Load grade.** Home publishes `ready`, `busy` or `overloaded` on the link from memory pressure, queue depth and the p95 of the last 10 turns' first words. On `busy` the thinking motion starts at 1 s.
4. **Priority.** Voice turns come before background callers; the Stack queues interactive requests next, never mid-generation.
5. **Capped precheck.** The live health read before a spoken turn waits 3 s, then uses the last known state.

## Consequences

- Every bot behaves the same way under load, because the clock lives in `bot-host` and a new bot only supplies its motion and sound.
- A slow Home looks like a thinking bot, never a frozen one. After 25 s the bot is back to listening, so the next look or wake works.
- Cost: a reserved slot and memory share on the hub machine, a small resident model, a load grade, and one new trace stage in the spec (`reply_waiting`).
- Not solved: a hub machine that is short of memory all day. The grade makes it visible; where dev work runs is the owner's call.

## Where to read more

Build order (A, B and C are new and larger; D first because it is small and gives the evidence for the rest): (1) bot-host turn clock and wait log, tagged, then each bot bumps its pin, with a fake Home that delays first words by 0, 3, 10 and 30 s as the test for every bot; (2) Home load grade and lanes; (3) Stack priority queue; (4) the 3 s cap and the `reply_waiting` stage. Open for the owner: whether the 25 s give-up speaks, and the grade thresholds. Incident record: reachy-mini `docs/dev/agent/design-lessons.md`.
