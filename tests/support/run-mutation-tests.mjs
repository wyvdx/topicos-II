import { spawnSync } from 'node:child_process';
import path from 'node:path';

const isWindows = process.platform === 'win32';
const npxCmd = isWindows ? 'npx.cmd' : 'npx';

const result = spawnSync(npxCmd, ['stryker', 'run', 'stryker.config.mjs'], {
  cwd: path.join(process.cwd(), 'backend'),
  stdio: 'inherit',
  shell: isWindows,
});

process.exit(result.status ?? 1);
