import { firefox } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';

if (!process.env.P10_ROOT) throw new Error('Run . ./frontend/tools/activate.ps1 first.');
export const root = resolve(process.env.P10_ROOT);
export const state = join(root, 'private');
export const site = 'https://127.0.0.1:4443';
export function prepareBrowser() {
  const binary = firefox.executablePath();
  if (!binary.startsWith(resolve(root, 'browsers') + (process.platform === 'win32' ? '\\' : '/'))) {
    throw new Error(
      'Run . ./frontend/tools/activate.ps1 and install the isolated Firefox build first.',
    );
  }
  const directory = join(dirname(binary), 'distribution');
  mkdirSync(directory, { recursive: true });
  writeFileSync(
    join(directory, 'policies.json'),
    JSON.stringify({
      policies: { Certificates: { Install: [join(state, 'ca.pem')] } },
    }),
  );
}
