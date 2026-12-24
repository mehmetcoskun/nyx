import { runProcess } from '#src/system/run-process';

export type PowerReading = { watts: number | null; battery: number | null; isCharging: boolean; minutesLeft: number | null };

const MILLIWATTS = 1000;
const UNKNOWN_MINUTES = 65_535;

function readNumber(output: string, name: string): number | null {
  const value = new RegExp(`"${name}"\\s?=\\s?(\\d+)`).exec(output)?.[1];
  return value ? Number(value) : null;
}

// A Mac without a battery has no such record, so everything stays unknown there.
export function parsePower(output: string): PowerReading {
  const milliwatts = readNumber(output, 'SystemLoad');
  const minutes = readNumber(output, 'TimeRemaining');
  return {
    watts: milliwatts ? milliwatts / MILLIWATTS : null,
    battery: readNumber(output, 'CurrentCapacity'),
    isCharging: /"IsCharging" = Yes/.test(output),
    minutesLeft: minutes === null || minutes === 0 || minutes >= UNKNOWN_MINUTES ? null : minutes,
  };
}

export function readPower(): PowerReading {
  return parsePower(runProcess('ioreg', ['-rn', 'AppleSmartBattery']).output);
}
