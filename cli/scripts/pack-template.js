// prepack: copy the repository (tracked files only) into template/ so the
// published package carries the starter. npm drops .gitignore files, so they
// travel as _gitignore and the installer renames them back.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('..', import.meta.url));
const repo = join(cli, '..');
const out = join(cli, 'template');

rmSync(out, { recursive: true, force: true });
const files = execFileSync('git', ['ls-files', '-z'], { cwd: repo, encoding: 'utf8' })
    .split('\0')
    .filter((file) => file && !file.startsWith('cli/') && !file.startsWith('site/') && !file.startsWith('.github/workflows/cli') && !file.startsWith('.github/workflows/site') && file !== '.github/workflows/screenshots.yml');

for (const file of files) {
    const target = join(out, file.replace(/(^|\/)\.gitignore$/, '$1_gitignore'));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(repo, file), target);
}
console.log(`template/: ${files.length} files`);
