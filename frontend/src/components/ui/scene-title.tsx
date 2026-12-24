import { cn } from '@/lib/class-names';
import { TITLE, TITLE_SIZES } from './styles';

const LONG_TITLE = 30;

export function SceneTitle({ children }: { children: string }) {
  return <h1 className={cn(TITLE, children.length > LONG_TITLE ? TITLE_SIZES.long : TITLE_SIZES.large)}>{children}</h1>;
}
