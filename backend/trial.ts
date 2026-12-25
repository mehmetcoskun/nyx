import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';
import { measureMachine } from '#src/machine/measure-machine';
import { openWindowsReader } from '#src/machine/windows-reader';

const root = mkdtempSync(join(tmpdir(), 'nyx-'));
const project = join(root, 'Işık Projesi');
const bin = join(root, 'bin');
for (const dir of [project, bin, join(root, 'vault', 'projects')]) mkdirSync(dir, { recursive: true });
// A stand-in named like the agent: one busy core, and a child tool of its own.
const agent = join(bin, 'claude.exe');
copyFileSync(process.execPath, agent);
const busy = join(root, 'busy.ts');
writeFileSync(busy, `const b = Buffer.alloc(200*1024*1024, 1); Bun.spawn([${JSON.stringify(process.execPath)}, '-e', 'setInterval(()=>{},1000)']); const e = Date.now()+60000; while (Date.now()<e) { b[0]++ }`);
const child = spawn(agent, [busy], { cwd: project, stdio: 'inherit' });
await Bun.sleep(3000);

const vault = join(root, 'vault');
await measureMachine(vault);
await Bun.sleep(3000);
const report = await measureMachine(vault);
const cores = availableParallelism();
console.log('cores', cores, 'supported', report.isSupported, 'programPower', report.hasProgramPower, 'power', JSON.stringify(report.power));
console.log('total cpu %', report.programs.reduce((sum, p) => sum + p.cpu, 0).toFixed(1), 'rows', report.programs.length);
for (const p of report.programs.sort((a, b) => b.cpu - a.cpu)) console.log([p.kind, p.name, p.project, p.cpu.toFixed(1) + '%', (p.memory / 1048576).toFixed(0) + 'MB', p.parts.map((x) => `${x.name}x${x.count}`).slice(0, 5).join(',')].join(' | '));

const claude = report.programs.find((p) => p.name === 'Claude');
const expected = 100 / cores;
console.log('CHECK project', claude?.project === 'Işık Projesi');
console.log('CHECK busy core', claude !== undefined && Math.abs(claude.cpu - expected) < expected * 0.15, claude?.cpu, 'expected', expected);
console.log('CHECK child joined', claude?.parts.length === 2);
console.log('CHECK nyx row', report.programs.some((p) => p.name === 'Nyx'));

const reader = await openWindowsReader();
const mine = new Map(reader.readProcesses().map((p) => [p.pid, p]));
const script = "$ws=@{}; Get-CimInstance Win32_PerfRawData_PerfProc_Process | % { $ws[[int]$_.IDProcess]=$_.WorkingSetPrivate }; Get-CimInstance Win32_Process | % { [pscustomobject]@{pid=$_.ProcessId;parent=$_.ParentProcessId;name=$_.Name;path=$_.ExecutablePath;cpu=($_.UserModeTime+$_.KernelModeTime)/1e7;mem=$ws[[int]$_.ProcessId]} } | ConvertTo-Json -Compress";
const theirs = JSON.parse(spawnSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8', maxBuffer: 1e8 }).stdout).filter((p) => mine.has(p.pid));
let cpuOff = 0, memOff = 0, parentOff = 0, nameOff = 0, parentCleared = 0;
for (const t of theirs) {
  const m = mine.get(t.pid);
  if (t.pid !== child.pid && Math.abs(m.cpuSeconds - t.cpu) > 1.5) { cpuOff++; console.log('cpu', t.name, m.cpuSeconds, t.cpu); }
  if (t.mem != null && Math.abs(m.memory - t.mem) > 8 * 1048576) { memOff++; console.log('mem', t.name, m.memory, t.mem); }
  if (m.parent !== t.parent) { if (m.parent === 0) parentCleared++; else parentOff++; }
  if (t.path && m.path.split('/').at(-1).toLowerCase() !== t.path.split('\\').at(-1).toLowerCase()) { nameOff++; console.log('name', m.path, t.path); }
}
console.log('COMPARED', theirs.length, 'of', mine.size, { cpuOff, memOff, parentOff, parentCleared, nameOff }, 'no path:', [...mine.values()].filter((p) => !p.path.includes('/')).map((p) => p.path).join(','));
const from = process.cpuUsage(), t0 = performance.now();
for (let i = 0; i < 50; i++) reader.readProcesses();
const used = process.cpuUsage(from);
console.log('COST per read ms', ((performance.now() - t0) / 50).toFixed(2), 'cpu ms', ((used.user + used.system) / 50000).toFixed(2));
console.log('REPORT', JSON.stringify(report));
child.kill();
process.exit(0);
