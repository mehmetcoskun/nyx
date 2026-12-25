import { decodeText, TEXT_ADDRESS_OFFSET, type WindowsCalls } from './windows-calls';

// Query and read, nothing that could change the other program.
const READ_ACCESS = 0x0410;
const BASIC_INFORMATION = { kind: 0, bytes: 48, environment: 8 };
const ADDRESS_BYTES = 8;
const TEXT_BYTES = 16;
// Positions in the process environment block and its parameters on 64-bit Windows.
const PARAMETERS_AT = 0x20n;
const FOLDER_AT = 0x38n;

function withoutLastSlash(folder: string): string {
  return /^[a-z]:\\$/i.test(folder) ? folder : folder.replace(/\\$/, '');
}

// Windows has no call that names another program's folder; it stands in the program's own start record. Other users' programs answer null.
export function readWindowsFolder(calls: WindowsCalls, pid: number): string | null {
  const { OpenProcess, NtQueryInformationProcess, ReadProcessMemory, CloseHandle, ptr } = calls;
  const handle = OpenProcess(READ_ACCESS, 0, pid);
  if (handle === 0n) return null;
  const read = (address: bigint, length: number): DataView | null => {
    const bytes = new Uint8Array(length);
    return ReadProcessMemory(handle, address, ptr(bytes), BigInt(length), null) === 0 ? null : new DataView(bytes.buffer);
  };
  try {
    const basic = new DataView(new ArrayBuffer(BASIC_INFORMATION.bytes));
    if (NtQueryInformationProcess(handle, BASIC_INFORMATION.kind, ptr(basic), BASIC_INFORMATION.bytes, null) !== 0) return null;
    const parameters = read(basic.getBigUint64(BASIC_INFORMATION.environment, true) + PARAMETERS_AT, ADDRESS_BYTES)?.getBigUint64(0, true);
    const text = parameters ? read(parameters + FOLDER_AT, TEXT_BYTES) : null;
    const length = text?.getUint16(0, true) ?? 0;
    const folder = text && length > 0 ? read(text.getBigUint64(TEXT_ADDRESS_OFFSET, true), length) : null;
    return folder ? withoutLastSlash(decodeText(new Uint8Array(folder.buffer))) : null;
  } finally {
    CloseHandle(handle);
  }
}
