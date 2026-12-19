import { Link, useNavigate } from '@tanstack/react-router';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useMeta } from '@/features/meta/use-meta';
import { cn } from '@/lib/class-names';

const NAV_ITEMS = [
  { to: '/', label: 'nav.overview' },
  { to: '/capture', label: 'nav.capture' },
  { to: '/notes', label: 'nav.notes' },
  { to: '/tasks', label: 'nav.tasks' },
  { to: '/sessions', label: 'nav.sessions' },
  { to: '/studio', label: 'nav.studio' },
  { to: '/bridge', label: 'nav.bridge' },
  { to: '/usage', label: 'nav.usage' },
  { to: '/status', label: 'nav.status' },
] as const;

const NAV_LINK = 'rounded-md px-2.5 py-1.5 text-bar-text no-underline hover:text-white';
const NAV_ACTIVE = 'bg-bar-raised text-white';

export function AppHeader() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const meta = useMeta();
  const [search, setSearch] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void navigate({ to: '/notes', search: { query: search } });
  };

  return (
    <header className="flex h-[52px] shrink-0 items-center gap-5 bg-bar px-[18px] text-white">
      <img src="/logo-white.png" alt="nyx" className="h-[18px] w-auto" />
      <nav aria-label={t('nav.overview')} className="flex gap-1">
        {NAV_ITEMS.map((item) => (
          <Link key={item.to} to={item.to} className={NAV_LINK} activeProps={{ className: NAV_ACTIVE }} activeOptions={{ exact: true }}>
            {t(item.label)}
          </Link>
        ))}
      </nav>
      <form role="search" onSubmit={submit} className="ml-auto flex w-[340px] items-center gap-2 rounded-lg border border-bar-line bg-bar-input px-2.5 py-1.5">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className="text-bar-text">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5" />
        </svg>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('nav.search')}
          aria-label={t('nav.search')}
          className="min-w-0 flex-1 border-0 bg-transparent text-white outline-none placeholder:text-bar-text"
        />
      </form>
      {meta.data?.clients.map((client) => (
        <span
          key={client.name}
          className="flex items-center gap-1.5 text-xs text-bar-text"
          title={t(client.isConnected ? 'clients.connected' : 'clients.notConnected', { client: t(`clients.${client.name}`, client.name) })}
        >
          <span className={cn('size-[7px] rounded-full', client.isConnected ? 'bg-ok-dot' : 'bg-muted')} />
          {t(`clients.${client.name}`, client.name)}
        </span>
      ))}
    </header>
  );
}
