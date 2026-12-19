---
name: nyx-doctor
description: Diagnose Nyx when memory does not arrive, saving fails or the nyx command is missing. Use when the user says Nyx is not working, the brain forgot, or asks to check the setup.
---

# Nyx doctor

1. Run `nyx doctor` and read every line. ✗ is broken, ⚠ is optional or worth fixing.
2. Fix what the line says, one at a time, and run `nyx doctor` again:
   - no vault: `nyx setup`
   - nyx not on PATH: add the shown folder to the shell profile
   - client not connected: `nyx connect <client> --dry-run`, show the user the change, connect only after they agree
   - hook errors: read the log file it names; the hook never blocks the agent, so errors only mean memory was missing
3. `nyx context` shows what a new session receives; compare it with what the user expected.

Never edit the client settings files by hand; `nyx connect` keeps the user's own hooks intact.
