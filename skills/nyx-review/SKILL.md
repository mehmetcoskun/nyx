---
name: nyx-review
description: Check whether what Nyx remembers is still true. Runs only when the user asks to review, clean up or verify their memory; never changes a note without their approval.
---

# Nyx review

1. Run `nyx review` (or `nyx review --days 90` for a stricter age limit).
2. Go through the list with the user, one note at a time:
   - stale: ask whether it still holds; if not, save the new state with `nyx save` (it adds a dated section) or archive the note
   - almost empty: fill it in or delete it
   - same note twice: offer to merge them into one
   - broken link: fix the link or create the missing note
3. Change a note only after the user agrees to that change.
