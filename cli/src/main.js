import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import * as p from '@clack/prompts';

import { generate } from './generate.js';
import { parseCli, usage } from './args.js';
import { dropNpmLockfile, installFrontend } from './install.js';
import { needsReformat } from './linters.js';
import { DATABASES, DEFAULTS, LINTERS, normalize, PACKAGE_MANAGERS, TEMPLATES, THEMES } from './options.js';
import { commandsFor, detectPackageManager } from './pm.js';
import { agentPrompt, commandFor } from './prompt.js';

function has(cmd) {
    return spawnSync(cmd, ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0
        || spawnSync(cmd, ['version'], { stdio: 'ignore' }).status === 0;
}

function run(cmd, args, cwd) {
    const result = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
    return result.status === 0;
}

function cancelled(value) {
    if (p.isCancel(value)) {
        p.cancel('Cancelled.');
        process.exit(1);
    }
    return value;
}

async function ask(cli) {
    const directory =
        cli.directory ??
        cancelled(await p.text({ message: 'Project folder', placeholder: 'my-saas', defaultValue: 'my-saas' }));
    const template =
        cli.template ??
        cancelled(
            await p.select({
                message: 'Template',
                initialValue: DEFAULTS.template,
                options: Object.entries(TEMPLATES).map(([value, label]) => ({ value, label: label.split(': ')[0], hint: label.split(': ')[1] })),
            }),
        );
    const databases =
        cli.databases ??
        cancelled(
            await p.multiselect({
                message: 'Databases (space to toggle)',
                initialValues: DEFAULTS.databases,
                required: true,
                options: Object.entries(DATABASES).map(([value, label]) => ({ value, label })),
            }),
        );
    const theme =
        cli.theme ??
        (template === 'api'
            ? DEFAULTS.theme
            : cancelled(
                  await p.select({
                      message: 'Colour preset',
                      initialValue: DEFAULTS.theme,
                      options: Object.entries(THEMES).map(([value, label]) => ({ value, label })),
                  }),
              ));
    const packageManager =
        cli.packageManager ??
        (template === 'api'
            ? cli.detectedPackageManager
            : cancelled(
                  await p.select({
                      message: 'Package manager',
                      initialValue: cli.detectedPackageManager,
                      options: Object.entries(PACKAGE_MANAGERS).map(([value, label]) => ({ value, label, hint: has(value) ? undefined : 'not installed' })),
                  }),
              ));
    const lint =
        cli.lint ??
        (template === 'api'
            ? DEFAULTS.lint
            : cancelled(
                  await p.select({
                      message: 'Lint and format',
                      initialValue: DEFAULTS.lint,
                      options: Object.entries(LINTERS).map(([value, label]) => ({ value, label: label.split(' (')[0], hint: label.match(/\((.*)\)/)?.[1] })),
                  }),
              ));
    return { directory, template, databases, theme, packageManager, lint };
}

export async function main(argv) {
    let cli;
    try {
        cli = parseCli(argv);
    } catch (error) {
        console.error(`${error.message}\n\n${usage()}`);
        return 1;
    }
    if (cli.help) {
        console.log(usage());
        return 0;
    }
    // pnpm create and bun create pass themselves on in npm_config_user_agent.
    cli.detectedPackageManager = detectPackageManager(process.env.npm_config_user_agent);
    if (cli.printPrompt) {
        const given = cli.template || cli.databases || cli.theme || cli.packageManager || cli.lint;
        console.log(agentPrompt(given ? normalize({ ...cli, packageManager: cli.packageManager ?? cli.detectedPackageManager }) : null, cli.directory));
        return 0;
    }

    const interactive = !cli.yes && process.stdin.isTTY;
    if (interactive) p.intro('create-laravel-go-svelte');
    const choices = interactive
        ? await ask(cli)
        : { ...cli, directory: cli.directory ?? 'my-saas', packageManager: cli.packageManager ?? cli.detectedPackageManager };

    let opts;
    try {
        opts = normalize(choices);
    } catch (error) {
        console.error(error.message);
        return 1;
    }
    const target = resolve(choices.directory);
    const name = basename(target);

    try {
        const { files } = generate({ source: cli.source, target, opts, name });
        log(interactive, `Created ${name} (${files} files): ${opts.template}, ${opts.databases.join(' + ')}${opts.template === 'api' ? '' : `, ${opts.theme}`}`);
    } catch (error) {
        console.error(error.message);
        return 1;
    }
    for (const note of opts.notes) log(interactive, note);

    const go = has('go');
    if (go) execFileSync('gofmt', ['-w', '.'], { cwd: target });
    if (cli.install) {
        if (go) {
            run('go', ['mod', 'tidy'], target);
            copyFileSync(join(target, '.env.example'), join(target, '.env'));
            run('go', ['run', '.', 'key:generate'], target);
            if (opts.primary === 'sqlite') run('go', ['run', '.', 'migrate', '--seed', '--force'], target);
        } else {
            log(interactive, 'Go was not found. Install Go 1.27+ and run go mod tidy in the project.');
        }
    }
    const frontend = opts.template !== 'api' && existsSync(join(target, 'package.json'));
    const pm = commandsFor(opts.packageManager);
    let installed = false;
    if (frontend && cli.install && has(opts.packageManager)) {
        installed = installFrontend(target, opts.packageManager, run);
        if (!installed) log(interactive, `${pm.install} failed. Fix the error above, then run it again in the project.`);
        else if (needsReformat(opts.lint) && !run(pm.run.split(' ')[0], [...pm.run.split(' ').slice(1), 'check:fix'], target)) {
            log(interactive, `${pm.run} check:fix failed. Run it again in the project.`);
        }
    } else if (frontend) {
        if (cli.install) log(interactive, `${opts.packageManager} was not found. Install it, then run ${pm.install} in the project.`);
        dropNpmLockfile(target, opts.packageManager);
    }
    const goDone = cli.install && go;

    const steps = [`cd ${choices.directory}`];
    if (opts.databases.some((db) => db !== 'sqlite')) steps.push('docker compose up -d');
    if (!goDone) steps.push('go mod tidy', 'cp .env.example .env', 'go run . key:generate');
    if (!goDone || opts.primary !== 'sqlite') steps.push('go run . migrate --seed');
    if (opts.template !== 'api') {
        if (!installed) steps.push(pm.install);
        if (!installed && needsReformat(opts.lint)) steps.push(`${pm.run} check:fix`);
        steps.push(`${pm.run} dev`);
    } else {
        steps.push('go run github.com/air-verse/air@v1.67.4');
    }

    const next = `${steps.join('\n')}\n\nSame setup again: ${commandFor(opts, name)}\nPrompt for AI agents: ${pm.exec} create-laravel-go-svelte --print-prompt`;
    if (interactive) {
        p.note(next, 'Next steps');
        p.outro('Happy building.');
    } else {
        console.log(`\nNext steps:\n${next}`);
    }
    return 0;
}

function log(interactive, message) {
    if (interactive) p.log.info(message);
    else console.log(message);
}
