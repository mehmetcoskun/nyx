// Agents read this at every session start; it is the whole manual they get, so it stays short and literal.
export const USAGE_GUIDE = `## How to use Nyx
- Search before answering from memory: nyx search "<words>"
- Save lasting knowledge as soon as it appears: nyx save --type <note|decision|rule|person|project|source> --title "<title>" [--tags a,b] [--project "<project>"] --body "<text>"
- A correction or preference the user wants kept is a rule: nyx save --type rule ...
- Before the session ends, save what was done and what is next: nyx save --type session --title "<date> <topic>" --project "<project>" --body "<result, open items, next step>"
- Tasks: nyx task add "<title>" [--project "<project>"], nyx task list, nyx task done <id>
- Notes are Markdown files in the vault; open them directly when an excerpt is not enough.`;
