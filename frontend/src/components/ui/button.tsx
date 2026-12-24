import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/class-names';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' };

const VARIANTS = {
  primary: 'bg-ink text-on-ink hover:bg-ink-soft',
  secondary: 'border border-control bg-panel text-ink hover:bg-subtle',
};

export function Button({ variant = 'primary', className, type = 'button', ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap disabled:cursor-default disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
