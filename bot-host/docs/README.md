# Shared user docs

This folder holds user pages about the host that robot repos can include in their docs sites. It gives each repo one source for host setup, AI choices, privacy, settings, and help pages.

## Tokens

Replace these tokens when a robot repo uses the pages:

- `{{robot}}`: the robot's product name in body text, such as “your robot”.
- `{{command}}`: the command a person types for that robot.
- `{{brand}}`: the product name used in headings.

## Page rule

A page here is true for every robot; robot-only facts live in the robot repo. When a source page mixes shared host details with robot-only behavior, this draft keeps the shared details and records the removed parts in `RESULT-draft.md`.

## Include these pages

The way a robot repo includes these pages is to be filled when the docs site sync is final. Do not copy them by hand until that process is set.

Start at [the user page index](user/index.md).

## Aim and find

See [aim.md](aim.md) for the aim command, picture response and declared geometry.
