// These are the same Windows calls Task Manager uses; none of them needs an administrator.
export async function openWindowsCalls() {
  // Loaded only here, because the module exists in Bun alone and only this page needs it.
  const { dlopen, ptr } = await import('bun:ffi');
  const system = dlopen('ntdll.dll', {
    NtQuerySystemInformation: { args: ['i32', 'ptr', 'u32', 'ptr'], returns: 'i32' },
    NtQueryInformationProcess: { args: ['u64', 'i32', 'ptr', 'u32', 'ptr'], returns: 'i32' },
  });
  const kernel = dlopen('kernel32.dll', {
    OpenProcess: { args: ['u32', 'i32', 'u32'], returns: 'u64' },
    ReadProcessMemory: { args: ['u64', 'u64', 'ptr', 'u64', 'ptr'], returns: 'i32' },
    CloseHandle: { args: ['u64'], returns: 'i32' },
  });
  const power = dlopen('powrprof.dll', { CallNtPowerInformation: { args: ['i32', 'ptr', 'u32', 'ptr', 'u32'], returns: 'i32' } });
  return { ...system.symbols, ...kernel.symbols, ...power.symbols, ptr };
}

export type WindowsCalls = Awaited<ReturnType<typeof openWindowsCalls>>;

// Windows describes a text by its length in bytes, a gap, and the address of its UTF-16 letters.
export const TEXT_ADDRESS_OFFSET = 8;

export function decodeText(bytes: Uint8Array): string {
  return new TextDecoder('utf-16le').decode(bytes);
}
