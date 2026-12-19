import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { apiGet } from '@/lib/api-client';
import type { Meta } from '@/lib/api-types';
import { setLanguage } from '@/lib/i18n';
import { QUERY_KEYS, REFRESH_MS } from '@/lib/query-keys';

export function useMeta() {
  const query = useQuery({ queryKey: QUERY_KEYS.meta, queryFn: () => apiGet<Meta>('/api/meta'), refetchInterval: REFRESH_MS });
  const language = query.data?.language;
  useEffect(() => {
    if (language) setLanguage(language);
  }, [language]);
  return query;
}
