import { existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { commandsFor } from './pm.js';

// The template ships npm's package-lock.json, which CI tests. pnpm and Bun
// turn it into their own lockfile, so every package manager installs the same
// versions, then the npm lockfile goes.
const STEPS = {
    npm: [['npm', ['install']]],
    pnpm: [['pnpm', ['import']], 'drop', ['pnpm', ['install']]],
    bun: [['bun', ['install']]],
};

// installFrontend runs the picked package manager in target. run(cmd, args,
// cwd) returns true on success. It returns false at the first failed step.
export function installFrontend(target, pm, run) {
    commandsFor(pm);
    for (const step of STEPS[pm]) {
        if (step === 'drop') dropNpmLockfile(target, pm);
        else if (!run(step[0], step[1], target)) return false;
    }
    dropNpmLockfile(target, pm);
    return true;
}

// dropNpmLockfile removes package-lock.json when another package manager owns
// the project, so the two lockfiles never disagree.
export function dropNpmLockfile(target, pm) {
    if (pm === 'npm') return;
    const lock = join(target, 'package-lock.json');
    if (existsSync(lock)) rmSync(lock);
}
