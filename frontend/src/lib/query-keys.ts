export const QUERY_KEYS = {
  meta: ['meta'],
  overview: ['overview'],
  graph: ['graph'],
  notes: ['notes'],
  note: ['note'],
  tasks: ['tasks'],
  sessions: ['sessions'],
  status: ['status'],
  usage: ['usage'],
  machine: ['machine'],
  captures: ['captures'],
  evidence: ['evidence'],
  bridge: ['bridge'],
  studio: ['studio'],
} as const;

// The open page asks often enough that the server knows a tab is still there.
export const REFRESH_MS = 20_000;
