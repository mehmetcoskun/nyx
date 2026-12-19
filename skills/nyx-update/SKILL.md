---
name: nyx-update
description: Update Nyx to the latest version or go back to the previous one. Use when the user asks to update Nyx, check its version, or undo an update.
---

# Nyx update

- `nyx update` pulls the latest version into the Nyx folder and installs its packages. It stops if the folder has local changes; tell the user and ask what to do with them.
- `nyx update --rollback` returns to the version before the last update. `nyx update` brings the latest back.
- After either, run `nyx doctor` and start a new session so the hooks load the new code.

The vault is never touched by an update; notes stay where they are.
