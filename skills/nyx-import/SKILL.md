---
name: nyx-import
description: Move what ChatGPT, Claude or Gemini knows about the user into Nyx. Runs only when the user asks to import, bring over or pull their data from another AI.
---

# Nyx import

1. Run `nyx import prompt`. It prints a prompt and copies it to the clipboard.
2. Tell the user to paste it into the other AI and save the whole answer to a file (or paste it back here).
3. Run `nyx import <file>` (or `nyx import -` with the text on standard input). It only lists the notes it found.
4. Show the list to the user. Save with `nyx import <file> --yes` only after they agree.
5. Imported notes carry the `imported` tag; offer `nyx review` afterwards to check them.
