import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WORD } from '@/components/ui/styles';
import { useGoBack } from '@/hooks/use-go-back';
import { cn } from '@/lib/class-names';
import { HOME } from '@/lib/pages';

const MENU = '/menu';
const NOTES = '/notes';
const TYPING = 'input, textarea, select';

export function TopBar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const goBack = useGoBack();
  const pathname = useLocation({ select: (location) => location.pathname });
  const [search, setSearch] = useState('');
  const [lastPath, setLastPath] = useState(pathname);
  const field = useRef<HTMLInputElement>(null);

  // Leaving the notes page empties the field; typing in it from any other page leads there without losing a letter.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (pathname !== NOTES) setSearch('');
  }
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (event.key !== '/' || (event.target instanceof Element && event.target.matches(TYPING))) return;
      event.preventDefault();
      field.current?.focus();
    };
    addEventListener('keydown', focusSearch);
    return () => removeEventListener('keydown', focusSearch);
  }, []);

  const find = (query: string) => {
    setSearch(query);
    void navigate({ to: NOTES, search: { query }, replace: pathname === NOTES });
  };

  return (
    <header className="relative z-[3] flex h-20 shrink-0 items-center gap-[26px] px-10 max-md:gap-4 max-md:px-4">
      <Link to={HOME} className="flex" aria-label={t('nav.home')}>
        <img src="/logo-white.png" alt="nyx" className="h-6 w-auto" />
      </Link>
      <input
        ref={field}
        type="search"
        value={search}
        onChange={(event) => find(event.target.value)}
        placeholder={t('nav.search')}
        aria-label={t('nav.search')}
        className="ml-auto h-10 w-[240px] min-w-0 border-0 border-b-2 border-white/40 bg-transparent text-base font-medium text-ink outline-none placeholder:text-muted focus:border-white"
      />
      {pathname === MENU ? (
        <button type="button" onClick={goBack} className={cn(WORD, 'text-[17px]')}>
          {t('nav.close')}
        </button>
      ) : (
        <Link to={MENU} className={cn(WORD, 'text-[17px]')}>
          {t('nav.menu')}
        </Link>
      )}
    </header>
  );
}
