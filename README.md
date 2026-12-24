<p align="center"><img src="frontend/public/logo.png" alt="nyx" width="160"></p>

<p align="center">English · <a href="README.tr.md">Türkçe</a></p>

Nyx is persistent memory for Claude Code and Codex. Your rules, decisions, projects and sessions live in your own vault as plain Markdown notes. At the start of every session it tells the agent what it needs to know, and with every message it adds the related notes. If the agent breaks one of your rules, Nyx stops it before it finishes.

No server, no account. The notes stay in your folder and the search index is a local SQLite file.

## What it does

- **Memory:** Rules, decisions, people, projects, tasks and session summaries. The agent gets the note of whichever project folder it is opened in.
- **Evidence checker:** Add a `--forbid` pattern to a rule and Nyx looks at the commands the agent ran and the files it wrote in that turn, and stops it if the rule was broken.
- **Capture:** Summarizes a link, text, PDF, image or audio recording and puts it up for your approval.
- **Dream:** Reads what you wrote to your agents in recent days and suggests rules and decisions from the requests you keep repeating.
- **See and hear:** Reads an image, audio, video or PDF and writes down what is in it.
- **Bridge:** Prepares a memory summary to upload to ChatGPT or Gemini, and brings their answers back.
- **Studio:** Makes images in your brand colors, covers with the title printed exactly as written, short captioned videos and three.js 3D scenes.
- **Web page:** Approval queue, notes, tasks, sessions, usage and status in one place.

## Installation

Runs on macOS, Linux and Windows. You need [Bun](https://bun.sh). `ffmpeg` for video and `whisper-cli` for local speech recognition are optional.

```sh
git clone <this-repo> nyx
cd nyx
bun install
bun install --cwd backend
bun install --cwd frontend
bun backend/src/cli.ts setup            # creates the ~/Nyx vault and the nyx command
nyx connect claude --dry-run            # shows what will be written
nyx connect claude                      # adds hooks to ~/.claude/settings.json (the old file is backed up next to it)
nyx connect codex                       # ~/.codex/hooks.json
nyx doctor                              # checks that everything is in place
```

Features that use AI (summaries, dream, see and hear, studio) need an OpenRouter key in `backend/.env`:

```sh
cp backend/.env.example backend/.env    # OPENROUTER_API_KEY=...
```

Models can be changed with `NYX_TEXT_MODEL`, `NYX_DREAM_MODEL`, `NYX_MEDIA_MODEL`, `NYX_IMAGE_MODEL`, `NYX_PLAN_MODEL` and `NYX_SCENE_MODEL`. Set `NYX_WHISPER_MODEL` for a local whisper model.

Optional: copy the skills in `skills/` to `~/.claude/skills/` and Claude will use Nyx better.

On Windows, `setup` builds a launcher of about 90 MB named `nyx.exe`; the same commands work in Git Bash, PowerShell and cmd. For now `bun run check` only works on macOS and Linux.

To disconnect, run `nyx connect claude --remove`; only the lines Nyx added are deleted.

## Usage

Most of the time you do not need to type anything; telling the agent "save this as a rule" or "search Nyx" is enough. The common commands:

```sh
nyx web                       # open the page
nyx save --type rule --title "..." --body "..."
nyx search "words"
nyx task add "..."
nyx capture <link|file>
nyx dream --days 7
nyx look <file|link>
nyx bridge --copy
nyx image "..." · nyx cover "..." · nyx video "..." · nyx scene "..."
nyx update                    # update (nyx update --rollback goes back)
```

All commands: `nyx help`.

## Vault

```
~/Nyx/
  rules.md      rules that apply in every session
  me.md         about you
  projects/     project notes (dir: ties one to a folder)
  rules/ decisions/ people/ notes/ sources/ sessions/ tasks/
  inbox/        waiting for approval
```

Notes open in Obsidian or any other editor. A note with `private: true` is not sent to the agent.

## Development

```sh
bun run check                 # types, lint, format, tests (sheriff)
cd backend && bunx vitest run
```

Tests do not touch your real settings; `NYX_CONFIG_DIR`, `NYX_BIN_DIR`, `CLAUDE_CONFIG_DIR` and `CODEX_HOME` point them at a trial folder.
