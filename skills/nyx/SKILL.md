---
name: nyx
description: Use the user's Nyx memory. Search it before answering from memory, save decisions, rules, people, projects and session results, and manage tasks. Use when the user says remember, save this, what did we decide, find my note, or add a task.
---

# Nyx

Nyx is the user's memory: Markdown notes in a vault, searched with a local index. Session start and every message already bring the relevant notes; this skill is for everything else.

## Find

- `nyx search "<words>"` lists matching notes with a line of context. Open the file when the line is not enough.
- `nyx task list` shows open tasks; `nyx context` shows what a new session receives.

## Save

Save as soon as something lasting appears; do not wait for the end of the session.

```sh
nyx save --type <note|decision|rule|person|project|source|session> --title "<title>" [--tags a,b] [--project "<project>"] --body "<text>"
```

- Same title and type adds a dated section to the existing note; nothing is overwritten.
- `decision`: what was chosen and why. `rule`: something the user wants every agent to follow. `session`: what was done, what is open, the next step.
- A project note may carry `dir: ~/path/to/repo` in its frontmatter; sessions opened in that folder then get the project and its tasks.
- `private: true` in a note's frontmatter keeps it out of automatic context.

## Tasks

`nyx task add "<title>" [--project "<project>"]`, `nyx task done <id>`, `nyx task list --all`.
