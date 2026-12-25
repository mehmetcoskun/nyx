import type { MachineReport, Program, ProgramPart } from '@/lib/api-types';

const METRICS = ['watts', 'cpu', 'memory'] as const;
export type Metric = (typeof METRICS)[number];
export type Side = 'agents' | 'general';
export type MachineRow = {
  id: string;
  side: Side;
  label: 'smaller' | 'rest' | null;
  name: string;
  project: string | null;
  value: number;
  parts: ProgramPart[];
};

const METRICS_WITHOUT_POWER = METRICS.filter((metric) => metric !== 'watts');
const MOST_ROWS = 5;
// A row that holds less than this part of its side says nothing by itself.
const LEAST_SHARE = 0.01;

// Windows tells no power per program, so that measure is left out instead of showing zeros.
export function metricsOf(report: MachineReport | undefined): readonly Metric[] {
  return (report?.hasProgramPower ?? true) ? METRICS : METRICS_WITHOUT_POWER;
}

export function sumOf(loads: readonly { watts: number | null; cpu: number; memory: number }[], metric: Metric): number {
  return loads.reduce((total, load) => total + (load[metric] ?? 0), 0);
}

export function programsOf(report: MachineReport, side: Side): Program[] {
  return report.programs.filter((program) => (program.kind === 'agent') === (side === 'agents'));
}

function toPart(program: Program): ProgramPart {
  const { watts, cpu, memory } = program;
  return { name: program.project ? `${program.name}, ${program.project}` : program.name, count: 1, watts, cpu, memory };
}

function sideRows(report: MachineReport, side: Side, metric: Metric): MachineRow[] {
  const ranked = programsOf(report, side).sort((left, right) => (right[metric] ?? 0) - (left[metric] ?? 0));
  const least = sumOf(ranked, metric) * LEAST_SHARE;
  const big = ranked.slice(0, MOST_ROWS).filter((program) => (program[metric] ?? 0) > least);
  const rows = big.map(({ id, name, project, parts, ...load }): MachineRow => ({ id, side, label: null, name, project, value: load[metric] ?? 0, parts }));
  const small = ranked.slice(big.length);
  if (small.length === 0) return rows;
  return [...rows, { id: `${side}:smaller`, side, label: 'smaller', name: '', project: null, value: sumOf(small, metric), parts: small.map(toPart) }];
}

export function buildRows(report: MachineReport, metric: Metric): MachineRow[] {
  const rows = [...sideRows(report, 'agents', metric), ...sideRows(report, 'general', metric)];
  if (metric !== 'watts' || report.power.watts === null) return rows;
  // The programs are measured now and the whole computer up to a minute ago, so the rest never goes below zero.
  const rest = Math.max(0, report.power.watts - sumOf(report.programs, metric));
  return [...rows, { id: 'rest', side: 'general', label: 'rest', name: '', project: null, value: rest, parts: [] }];
}
