type ProcessEnergy = { joules: number; memory: number };
export type EnergyReader = (pid: number) => ProcessEnergy | null;

const USAGE_VERSION = 6;
const USAGE_LENGTH = 80;
// Positions in rusage_info_v6 from <sys/resource.h>, counted in 64-bit words.
const MEMORY_WORD = 9;
const ENERGY_WORD = 42;
const NANOJOULES = 1e9;

// macOS counts the energy each program used and tells its owner without a password; other users' programs answer null.
export async function openEnergyReader(): Promise<EnergyReader> {
  // Loaded only here, because the module exists in Bun alone and only this page needs it.
  const { dlopen, ptr } = await import('bun:ffi');
  const library = dlopen('libproc.dylib', { proc_pid_rusage: { args: ['i32', 'i32', 'ptr'], returns: 'i32' } });
  const words = new BigUint64Array(USAGE_LENGTH);
  return (pid) => {
    const status = library.symbols.proc_pid_rusage(pid, USAGE_VERSION, ptr(words));
    return status === 0 ? { joules: Number(words[ENERGY_WORD]) / NANOJOULES, memory: Number(words[MEMORY_WORD]) } : null;
  };
}
