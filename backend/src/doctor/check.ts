export type CheckStatus = 'ok' | 'warn' | 'fail';

export type CheckResult = { status: CheckStatus; key: string; values: Record<string, string | number> };

export function result(status: CheckStatus, key: string, values: Record<string, string | number> = {}): CheckResult {
  return { status, key, values };
}
