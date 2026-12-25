export type QueueKind = 'rule' | 'capture' | 'dream' | 'import' | 'stale';

export type QueueItem = {
  id: string;
  kind: QueueKind;
  title: string;
  body: string;
  target: string;
  source: string;
  project: string | null;
  created: string;
};

export type SessionRecord = {
  id: string;
  client: string;
  project: string | null;
  cwd: string;
  started: string;
  ended: string | null;
  prompts: number;
  delivered: number;
};

type DeliveredNote = { path: string; title: string; type: string; excerpt: string };

export type LastDelivery = { at: string; client: string; project: string | null; prompt: string; notes: DeliveredNote[]; skipped: DeliveredNote[] };

export type ProjectSummary = {
  title: string;
  path: string;
  dir: string | null;
  lastSeen: string | null;
  resume: string | null;
  about: string | null;
  notePath: string;
  openTasks: number;
  notes: number;
};

export type Overview = {
  queue: QueueItem[];
  openTasks: number;
  taskProjects: number;
  totalNotes: number;
  savedToday: Record<string, number>;
  recentSessions: SessionRecord[];
  lastDelivery: LastDelivery | null;
  projects: ProjectSummary[];
  lastDream: DreamResult | null;
  canDream: boolean;
};

export type DreamResult = { at: string; days: number; prompts: number; added: number; skipped: number };

export type Meta = { language: string; vault: string; clients: { name: string; isConnected: boolean }[] };

export type NoteRow = { path: string; title: string; type: string; project: string | null; updated: string; isPrivate: boolean };

export type NoteDetail = NoteRow & { tags: string[]; body: string; forbid: string; forbidIn: string };

type RuleCheck = { path: string; title: string; pattern: string; scope: string; project: string | null };

type Violation = { at: string; client: string; project: string | null; rule: string; path: string; scope: string; evidence: string };

export type Evidence = { checks: RuleCheck[]; violations: Violation[] };

export type Task = { id: string; title: string; project: string | null; isOpen: boolean; created: string };

export type CheckResult = { status: 'ok' | 'warn' | 'fail'; text: string };

type TokenCounts = { input: number; cacheRead: number; cacheWrite: number; output: number };

export type UsageReport = {
  totals: TokenCounts & { claude: number; codex: number };
  sessions: number;
  delivered: number;
  daily: { day: string; claude: number; codex: number }[];
  models: { model: string; client: string; tokens: number }[];
  projects: (TokenCounts & { name: string | null; sessions: number; total: number })[];
  topSessions: { session: string; started: string; project: string | null; client: string; prompts: number; tokens: number }[];
};

export type BridgePack = { text: string; included: number; left: number; chars: number };

export type NoteBlock = { type: string; title: string; tags: string[]; body: string };

export type Brand = { name: string; ink: string; accent: string; paper: string; font: string; voice: string; logo: string };

export type Creation = { id: string; kind: 'image' | 'cover' | 'video' | 'scene'; title: string; prompt: string; files: string[]; at: string };

type VideoScene = { caption: string; picture: string; seconds: number; image: string };

export type VideoPlan = { path: string; title: string; format: string; music: string; scenes: VideoScene[] };

export type StudioState = { brand: Brand; creations: Creation[]; formats: string[]; canGenerate: boolean };

export type CaptureStatus = 'working' | 'ready' | 'waiting' | 'failed';

export type Capture = {
  id: string;
  type: 'link' | 'text' | 'video' | 'audio' | 'image' | 'pdf' | 'file';
  title: string;
  body: string;
  url: string | null;
  file: string | null;
  project: string | null;
  tags: string;
  status: CaptureStatus;
  error: string | null;
  captured: string;
};

export type CaptureList = { captures: Capture[]; projects: string[] };

export type GraphNode = { id: string; kind: string; title: string; project: string | null; updated: string; isPending: boolean; isDone: boolean };

export type MemoryGraph = { nodes: GraphNode[]; links: [string, string][] };

type MachineLoad = { name: string; watts: number | null; cpu: number; memory: number };

export type ProgramPart = MachineLoad & { count: number };

export type Program = MachineLoad & { id: string; kind: 'agent' | 'app' | 'system'; project: string | null; parts: ProgramPart[] };

export type MachineReport = {
  isSupported: boolean;
  hasProgramPower: boolean;
  power: { watts: number | null; battery: number | null; isCharging: boolean; minutesLeft: number | null };
  totalMemory: number;
  programs: Program[];
};
