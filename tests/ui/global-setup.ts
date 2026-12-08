import { execSync } from 'node:child_process';
import path from 'node:path';

export default async function globalSetup() {
  const script = path.resolve('tests/support/generate-fixtures.mjs');
  execSync(`node "${script}"`, { stdio: 'inherit' });
}
