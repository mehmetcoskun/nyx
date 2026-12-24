// Windows PowerShell 5 drops plain double quotes inside an argument before the program sees them.
const WINDOWS_NOTE = process.platform === 'win32' ? '\n- In Windows PowerShell 5, write a double quote inside an argument as \\".' : '';

// Agents read this at every session start; it is the whole manual they get, so it stays short and literal.
export const USAGE_GUIDE = `## How to use Nyx
- Search before answering from memory: nyx search "<words>"
- Save lasting knowledge as soon as it appears: nyx save --type <note|decision|rule|person|project|source> --title "<title>" [--tags a,b] [--project "<project>"] --body "<text>"
- A correction or preference the user wants kept is a rule: nyx save --type rule ...
- When a rule can be checked in commands, file paths or written text, add --forbid "<regex>" [--forbid-in command|file|content]; Nyx then stops the turn that breaks it.
- Before the session ends, save what was done and what is next: nyx save --type session --title "<date> <topic>" --project "<project>" --body "<result, open items, next step>"
- To see an image, PDF or video or hear audio (a file or a video link): nyx look <file|url> [--ask "question"]
- Pictures in the brand's style: nyx image "<prompt>" [--format square|portrait|story|wide] [--count n]; covers with an exact title: nyx cover "<title>" [--subtitle ..] [--format youtube|blog|portrait|story]
- Short videos with captions: nyx video "<topic>" [--scenes 5] [--format story|wide|square] [--music media/song.mp3]; edit media/videos/<name>/plan.json and run nyx video --plan <folder> to make it again
- A 3D scene as one HTML file: nyx scene "<description>" [--from media/scenes/<folder>/scene.html to change one]
- Tasks: nyx task add "<title>" [--project "<project>"], nyx task list, nyx task done <id>
- Notes are Markdown files in the vault; open them directly when an excerpt is not enough.${WINDOWS_NOTE}`;
