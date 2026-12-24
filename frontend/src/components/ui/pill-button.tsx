import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/class-names';
import { PILL, PILL_VARIANTS } from './styles';

type PillButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof PILL_VARIANTS };

export function PillButton({ variant = 'glass', className, type = 'button', ...props }: PillButtonProps) {
  return <button type={type} className={cn(PILL, PILL_VARIANTS[variant], className)} {...props} />;
}
