## bot-host-v0.2.0: the hal seam (2026-12-08)

`maipai_bot_host.hal` (seam, envelope, errors), moved from the StackChan host with its history. Imports are now `from maipai_bot_host.hal.seam import ...`. Adds numpy and pydantic as dependencies. Known gap: the seam's axes and `HeadPose`/`AntennaPositions` are shaped for head-and-antenna bodies; a body with legs or no head needs the seam generalized before its repo uses it.

## bot-host-v0.1.0: packaging (2026-12-08)

First tag. An installable Python package with a real build system, a version test and the no-bot-import test. No framework code yet.
