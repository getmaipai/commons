# Passcode lock, host side, shared (design note, 2026-12-25)

Status: proposed, for an architect verdict before any code moves. Moves StackChan's `unit_lock.py` (266 lines) toward commons as `bot-host` module `lock_service`, capability `lock_passcode` (the behavior table row `lock-passcode`, seam `LockStore`, and `passcode-pages`).

## What exists today

StackChan's unit enforces the lock in firmware, with the host off (design note `lock-and-radio-2026-11-17`, section 1). The code is hashed on the unit (PBKDF2 with HMAC-SHA-256, 2000 rounds, a 16 byte random salt) and kept in the unit's settings namespace. The host module only forwards: it checks what a person typed, makes one unit tool call (`self.lock.status`, `set`, `clear`, `now`, `config`), and turns the unit's answer into a fixed sentence.

## What would be shared

Only the host-side forwarding, never the enforcement:

- `valid_code`: ASCII digits only, 4 to 6 long (`\d` is not used because it matches other scripts).
- `valid_minutes`: the auto-lock choices the bot declares (StackChan: 0, 1, 15).
- The fixed sentences for each refusal reason (`bad_code`, `wrong_current`, `current_needed`, `locked`, `no_code`, `bad_minutes`, offline, coming), each saying what went wrong and what to do, with the translation table in commons i18n. Never built from what was typed or from an exception text.
- `LockService(transport)`: `view`, `set_code`, `clear_code`, `lock_now`, `set_auto`. It asks the transport and maps the answer.

## What a bot supplies

A `LockTransport` with five calls (`status`, `set`, `clear`, `now`, `config`) that return `{"ok": bool, "reason"?: str, ...}`, plus `available(device)` (offline, not built yet, or ready). StackChan's transport is the unit tool call. A bot with no keypad or screen does not declare the capability and the shared page hides the row (`capabilities.when_supported`).

## What is stored, hashed and compared

Commons stores nothing, hashes nothing and compares nothing. The comparison is the bot's: the unit holds a salted, stretched hash and checks digits as they arrive. This follows `docs/CREDENTIALS.md`: one-way secrets are hashed, never encrypted, and never logged or returned. The host never keeps the code: it goes from the request to the transport call and nowhere else (not disk, log, response, event, error sentence, settings file or dump). A failure is logged by exception class name only.

## Lockout

None today (owner decision 2026-11-17: no lockout for now). Recorded risk: a 4 digit code can be tried 10,000 times at the keypad. A one second pause between wrong tries is the recommended later fix and belongs to the enforcing side (the bot), not to this module. Moving the host side into commons does not change it.

## Rules the move must keep

1. The module takes the code as an argument and holds no copy; no `logging` call receives an argument that could hold it.
2. Tests prove it: a sentinel code passed through every call and failure path never appears in captured logs, return values or exception messages.
3. A spoken code is never accepted anywhere; only the word "lock" is a voice command.
4. While the bot says `locked`, set, clear and config are refused; no shared command clears or bypasses a lock.
5. Adding the module needs a risky-surface gate: full `check.sh`, an independent review at medium, an architect verdict.

## Not decided here

- Whether Home mirrors the lock state or sets per-person codes (Home owns household identity; later).
- Reachy's lock: it has no keypad. If the owner wants one, the enforcement is a separate design.
