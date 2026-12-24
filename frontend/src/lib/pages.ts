export const HOME = '/';
export const APPROVALS = '/approvals';

// The pages that keep the brain small beside their title.
export const INNER_PAGES = [
  { to: '/notes', label: 'nav.notes' },
  { to: '/tasks', label: 'nav.tasks' },
  { to: '/sessions', label: 'nav.sessions' },
  { to: '/capture', label: 'nav.capture' },
  { to: '/overview', label: 'nav.overview' },
  { to: '/usage', label: 'nav.usage' },
  { to: '/machine', label: 'nav.machine' },
  { to: '/studio', label: 'nav.studio' },
  { to: '/bridge', label: 'nav.bridge' },
  { to: '/status', label: 'nav.status' },
] as const;
