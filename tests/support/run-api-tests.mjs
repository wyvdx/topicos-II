import { spawnSync } from 'node:child_process';

const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];
const pythonCmd = candidates.find(
  (cmd) => spawnSync(cmd, ['-m', 'pytest', '--version'], { stdio: 'ignore' }).status === 0,
);

if (!pythonCmd) {
  console.error('Python com pytest nao encontrado. Instale as dependencias de requirements-test.txt.');
  process.exit(1);
}

const result = spawnSync(pythonCmd, ['-m', 'pytest', ...process.argv.slice(2)], {
  stdio: 'inherit',
});

process.exit(result.status ?? 1);
