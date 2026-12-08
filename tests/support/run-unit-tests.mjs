import { spawnSync } from 'node:child_process';
import path from 'node:path';

const isWindows = process.platform === 'win32';
const npxCmd = isWindows ? 'npx.cmd' : 'npx';
const rootDir = process.cwd();

function runTests(label, folder, args, extraEnv = {}) {
  console.log(`\n=== ${label} ===`);
  const result = spawnSync(npxCmd, args, {
    cwd: path.join(rootDir, folder),
    stdio: 'inherit',
    shell: isWindows,
    env: { ...process.env, ...extraEnv },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

runTests(
  'Backend Unit Tests + Coverage',
  'backend',
  ['jest', '--config', 'jest.unit.config.js', '--coverage'],
  { NODE_OPTIONS: '--experimental-vm-modules' },
);

runTests(
  'Frontend Unit Tests + Coverage',
  'frontend',
  ['jest', '--config', 'jest.unit.config.js', '--coverage'],
);
