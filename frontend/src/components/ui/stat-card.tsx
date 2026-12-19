export type Stat = { label: string; value: string | number; hint: string };

export function StatCard({ label, value, hint }: Stat) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-[10px] border border-line bg-panel px-3.5 py-2.5">
      <span className="text-[11px] text-muted">{label}</span>
      <span className="text-2xl font-bold tracking-tight">{value}</span>
      <span className="truncate text-[11px] text-muted">{hint}</span>
    </div>
  );
}
