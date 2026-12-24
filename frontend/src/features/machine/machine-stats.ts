import type { TFunction } from 'i18next';
import type { Stat } from '@/components/ui/stat-card';
import type { MachineReport } from '@/lib/api-types';
import { formatLoad } from './format-load';
import { programsOf, sumOf } from './machine-rows';

function batteryHint({ isCharging, minutesLeft }: MachineReport['power'], t: TFunction): string {
  if (isCharging) return t('machine.charging');
  return minutesLeft === null ? t('machine.onPower') : t('machine.minutesLeft', { number: minutesLeft });
}

export function buildMachineStats(report: MachineReport, t: TFunction, language: string): Stat[] {
  const { power, programs, totalMemory } = report;
  const memory = sumOf(programs, 'memory');
  const watts = (value: number) => formatLoad(value, 'watts', language);
  return [
    { label: t('machine.now'), value: power.watts === null ? t('machine.unknown') : watts(power.watts), hint: t('machine.nowHint') },
    {
      label: t('machine.programs'),
      value: watts(sumOf(programs, 'watts')),
      hint: t('machine.programsHint', {
        agents: watts(sumOf(programsOf(report, 'agents'), 'watts')),
        others: watts(sumOf(programsOf(report, 'general'), 'watts')),
      }),
    },
    { label: t('machine.cpu'), value: formatLoad(sumOf(programs, 'cpu'), 'cpu', language), hint: t('machine.cpuHint') },
    {
      label: t('machine.memory'),
      value: formatLoad(memory, 'memory', language),
      hint: t(memory > totalMemory ? 'machine.memoryOver' : 'machine.memoryHint', { total: formatLoad(totalMemory, 'memory', language) }),
    },
    {
      label: t('machine.battery'),
      value: power.battery === null ? t('machine.unknown') : `%${power.battery}`,
      hint: power.battery === null ? '' : batteryHint(power, t),
    },
  ];
}
