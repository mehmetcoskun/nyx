import type { TFunction } from 'i18next';
import type { Stat } from '@/components/ui/stat-card';
import type { MachineReport } from '@/lib/api-types';
import { formatLoad } from './format-load';
import { programsOf, sumOf } from './machine-rows';

function batteryHint({ power, hasProgramPower }: MachineReport, t: TFunction): string {
  if (power.isCharging) return t('machine.charging');
  if (power.minutesLeft !== null) return t('machine.minutesLeft', { number: power.minutesLeft });
  // Without power per program the draw is only known while the battery empties.
  return t(!hasProgramPower && power.watts !== null ? 'machine.onBattery' : 'machine.onPower');
}

function nowHint({ power, hasProgramPower }: MachineReport, t: TFunction): string {
  if (hasProgramPower) return t('machine.nowHint');
  return t(power.watts === null ? 'machine.nowOnlyBattery' : 'machine.nowFromBattery');
}

export function buildMachineStats(report: MachineReport, t: TFunction, language: string): Stat[] {
  const { power, hasProgramPower, programs, totalMemory } = report;
  const memory = sumOf(programs, 'memory');
  const watts = (value: number) => formatLoad(value, 'watts', language);
  const drawn: Stat = {
    label: t('machine.programs'),
    value: watts(sumOf(programs, 'watts')),
    hint: t('machine.programsHint', {
      agents: watts(sumOf(programsOf(report, 'agents'), 'watts')),
      others: watts(sumOf(programsOf(report, 'general'), 'watts')),
    }),
  };
  return [
    { label: t('machine.now'), value: power.watts === null ? t('machine.unknown') : watts(power.watts), hint: nowHint(report, t) },
    ...(hasProgramPower ? [drawn] : []),
    { label: t('machine.cpu'), value: formatLoad(sumOf(programs, 'cpu'), 'cpu', language), hint: t('machine.cpuHint') },
    {
      label: t('machine.memory'),
      value: formatLoad(memory, 'memory', language),
      hint: t(memory > totalMemory ? 'machine.memoryOver' : 'machine.memoryHint', { total: formatLoad(totalMemory, 'memory', language) }),
    },
    {
      label: t('machine.battery'),
      value: power.battery === null ? t('machine.unknown') : `%${power.battery}`,
      hint: power.battery === null ? '' : batteryHint(report, t),
    },
  ];
}
