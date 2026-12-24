import { cn } from '@/lib/class-names';

type SegmentedProps<Value extends string | number> = {
  label: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
};

export function Segmented<Value extends string | number>({ label, value, options, onChange }: SegmentedProps<Value>) {
  return (
    <div role="group" aria-label={label} className="flex overflow-hidden rounded-full border border-control bg-panel">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn('cursor-pointer border-0 px-3 py-1.5 text-[13px]', option.value === value ? 'bg-ink text-on-ink' : 'bg-panel text-ink hover:bg-subtle')}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
