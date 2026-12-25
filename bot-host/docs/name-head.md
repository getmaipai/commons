---
title: "Train a name head for the soft wake word"
type: how-to
audience: developer
---
# Train a name head for the soft wake word

Summary: `maipai_bot_host.tools.train_name_head` trains a small ONNX head that hears a bot's name inside a sentence, on the embeddings the wake word already computes. It is bot-neutral: pass the name. The robot repo ships the model from a pinned, hashed release, never from git.

## What it makes

A model `<name>_name.onnx` (input `[1, 16, 96]`, output `[1, 1]`) and a `recipe.json` beside it that lists every training source with its license and sha256. `recipe_record` refuses a source with no license.

## Steps

1. **Positives.** Synthesize the name inside many sentences ("Name, what time is it", "can you ask Name to turn left", "I told you about Name") with local text to speech only. Vary voice, speed, gain, room echo and noise. Record the sample where the name ends in each clip.
2. **Negatives.** Speech without the name (include sound-alikes such as "reach", "peachy", "Richie"), television-like speech, and household sound. No keyed or paid outside service.
3. **Embed.** `Embedder(models_dir).embed(pcm)` runs the mel and embedding models exactly as the listener does, one vector per 80 ms.
4. **Label and split.** `windows` then `label_windows` (a window is positive when it ends from the name's end to about 0.8 s later). Hold out whole voices and whole sentences for evaluation.
5. **Train.** `train(x, y, ...)`, then pick the threshold from `false_accepts_per_hour` on held-out negative audio.
6. **Check.** `false_reject_rate` on held-out name clips, including mentions ("I told you about Name"): firing on a mention is fine, because Home judges addressed versus mentioned.
7. **Export.** `export_onnx(head, path)` (needs the `train` extra: `pip install maipai-bot-host[train]`), then `save_record`.

## One command

`python -m maipai_bot_host.tools.name_head_run --name Name --models DIR --kokoro DIR --out DIR --negatives label=DIR --license label=LICENSE` runs steps 1 to 7 with a local Kokoro voice (sherpa-onnx package folder). Every `--negatives` folder is split by file, so evaluation never sees a training file. Run it with the `train` extra, `sherpa-onnx` and `ffmpeg` installed.

## Numbers to report

False accepts per hour at the low, medium and high sensitivity thresholds (0.8, 0.65, 0.5), on speech and on household sound separately; false reject rate on held-out name clips; the listener's CPU with and without the head, measured on the bot itself.

## Shipping

Publish the model and `recipe.json` as a release asset, put its sha256 in the robot repo, and let the install script download it and check the hash. See the org's `docs/RELEASES-AND-DEPENDENCIES.md`.
