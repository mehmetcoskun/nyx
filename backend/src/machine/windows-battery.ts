import type { PowerReading } from './machine-reader';
import { MILLIWATTS, PERCENT, SECONDS_PER_MINUTE } from './units';
import type { WindowsCalls } from './windows-calls';

const BATTERY_STATE = 5;
// Positions in SYSTEM_BATTERY_STATE.
const STATE = { bytes: 32, isPresent: 1, isCharging: 2, isDischarging: 3, capacity: 8, remaining: 12, rate: 16, secondsLeft: 20 };
const UNKNOWN_RATE = -0x80000000;
const UNKNOWN_SECONDS = 0xffffffff;
const NO_BATTERY: PowerReading = { watts: null, battery: null, isCharging: false, minutesLeft: null };

// Windows only knows what leaves the battery, so the draw of a plugged-in computer stays unknown.
export function parseBattery(state: DataView): PowerReading {
  const capacity = state.getUint32(STATE.capacity, true);
  if (state.getUint8(STATE.isPresent) === 0 || capacity === 0) return NO_BATTERY;
  const isDischarging = state.getUint8(STATE.isDischarging) !== 0;
  const rate = state.getInt32(STATE.rate, true);
  const seconds = state.getUint32(STATE.secondsLeft, true);
  return {
    watts: isDischarging && rate !== UNKNOWN_RATE && rate !== 0 ? Math.abs(rate) / MILLIWATTS : null,
    battery: Math.min(PERCENT, Math.round((state.getUint32(STATE.remaining, true) / capacity) * PERCENT)),
    isCharging: state.getUint8(STATE.isCharging) !== 0,
    minutesLeft: isDischarging && seconds !== UNKNOWN_SECONDS && seconds > 0 ? Math.round(seconds / SECONDS_PER_MINUTE) : null,
  };
}

export function readBattery({ CallNtPowerInformation, ptr }: WindowsCalls): PowerReading {
  const state = new DataView(new ArrayBuffer(STATE.bytes));
  return CallNtPowerInformation(BATTERY_STATE, null, 0, ptr(state), STATE.bytes) === 0 ? parseBattery(state) : NO_BATTERY;
}
