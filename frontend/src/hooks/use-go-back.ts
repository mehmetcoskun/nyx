import { useNavigate, useRouter } from '@tanstack/react-router';
import { HOME } from '@/lib/pages';

// A page opened from a pasted address has nothing to go back to, so it leads home.
export function useGoBack(): () => void {
  const router = useRouter();
  const navigate = useNavigate();
  return () => {
    if (router.history.canGoBack()) router.history.back();
    else void navigate({ to: HOME });
  };
}
