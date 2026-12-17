import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import * as p from '@clack/prompts';

import { cleanup, generate } from './generate.js';
import { parseCli, usage } from './args.js';
import { dropNpmLockfile, installFrontend } from './install.js';
import { DATABASES, DEFAULTS, FEATURES, FRONTENDS, INERTIA_TEMPLATES, normalize, PACKAGE_MANAGERS, RENDERINGS, TEMPLATES, TESTING, THEMES } from './options.js';
import { commandsFor, detectPackageManager } from './pm.js';
import { agentPrompt, commandFor } from './prompt.js';
import { nextSteps, signIn, verifyCommands } from './steps.js';

function has(cmd) {
    return spawnSync(cmd, ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' }).status === 0
        || spawnSync(cmd, ['version'], { stdio: 'ignore' }).status === 0;
}

// With --json, stdout carries only the JSON summary, so child processes and
// progress messages go to stderr.
let quiet = false;

function run(cmd, args, cwd) {
    const stdio = quiet ? ['ignore', 2, 2] : 'inherit';
    const result = spawnSync(cmd, args, { cwd, stdio, shell: process.platform === 'win32' });
    return result.status === 0;
}

function cancelled(value) {
    if (p.isCancel(value)) {
        p.cancel('Cancelled.');
        process.exit(1);
    }
    return value;
}

// ask walks through every choice the flags did not settle. prev holds the
// earlier answers when the person goes back to change them.
async function ask(cli, prev = {}) {
    const initial = (key) => prev[key] ?? DEFAULTS[key];
    const directory =
        cli.directory ??
        cancelled(
            await p.text({
                message: 'Project folder',
                placeholder: 'my-saas',
                initialValue: prev.directory,
                defaultValue: prev.directory ?? 'my-saas',
                validate: (value) => {
                    const target = resolve(value || prev.directory || 'my-saas');
                    if (!existsSync(target)) return;
                    if (!statSync(target).isDirectory()) return `${target} is a file.`;
                    if (readdirSync(target).length) return `${target} is not empty.`;
                },
            }),
        );
    const template =
        cli.template ??
        cancelled(
            await p.select({
                message: 'Template',
                initialValue: initial('template'),
                options: Object.entries(TEMPLATES).map(([value, label]) => ({ value, label: label.split(': ')[0], hint: label.split(': ')[1] })),
            }),
        );
    const ui = template !== 'api';
    // Only the Inertia templates have a frontend, rendering, features and tests to pick.
    const inertia = INERTIA_TEMPLATES.includes(template);
    const frontend =
        cli.frontend ??
        (inertia
            ? cancelled(
                  await p.select({
                      message: 'Frontend',
                      initialValue: initial('frontend') ?? DEFAULTS.frontend,
                      options: Object.entries(FRONTENDS).map(([value, label]) => ({ value, label })),
                  }),
              )
            : DEFAULTS.frontend);
    const rendering =
        cli.rendering ??
        (inertia
            ? cancelled(
                  await p.select({
                      message: 'Rendering',
                      initialValue: initial('rendering') ?? DEFAULTS.rendering,
                      options: Object.entries(RENDERINGS).map(([value, label]) => ({ value, label: label.split(': ')[0], hint: label.split(': ')[1] })),
                  }),
              )
            : DEFAULTS.rendering);
    const databases =
        cli.databases ??
        cancelled(
            await p.multiselect({
                message: 'Databases (space to toggle, enter to confirm)',
                initialValues: initial('databases'),
                required: true,
                options: Object.entries(DATABASES).map(([value, label]) => ({ value, label })),
            }),
        );
    const theme =
        cli.theme ??
        (ui
            ? cancelled(
                  await p.select({
                      message: 'Colour preset',
                      initialValue: initial('theme') ?? DEFAULTS.theme,
                      options: Object.entries(THEMES).map(([value, label]) => ({ value, label })),
                  }),
              )
            : DEFAULTS.theme);
    const features =
        cli.features ??
        (inertia
            ? cancelled(
                  await p.multiselect({
                      message: 'Account features (space to toggle, enter to confirm; none is fine)',
                      initialValues: initial('features') ?? DEFAULTS.features,
                      required: false,
                      options: Object.entries(FEATURES).map(([value, label]) => ({ value, label: label.split(': ')[0], hint: label.split(': ')[1] })),
                  }),
              )
            : DEFAULTS.features);
    const testing =
        cli.testing ??
        (inertia
            ? cancelled(
                  await p.multiselect({
                      message: 'Testing (space to toggle, enter to confirm; none is fine)',
                      initialValues: initial('testing'),
                      required: false,
                      options: Object.entries(TESTING).map(([value, label]) => ({ value, label: label.split(': ')[0], hint: label.split(': ')[1] })),
                  }),
              )
            : undefined);
    const packageManager =
        cli.packageManager ??
        (ui
            ? cancelled(
                  await p.select({
                      message: 'Package manager',
                      initialValue: prev.packageManager ?? cli.detectedPackageManager,
                      options: Object.entries(PACKAGE_MANAGERS).map(([value, label]) => ({ value, label, hint: has(value) ? undefined : 'not installed' })),
                  }),
              )
            : cli.detectedPackageManager);
    const install =
        cli.installGiven
            ? cli.install
            : cancelled(
                  await p.confirm({
                      message: ui ? 'Install dependencies and set up the database now?' : 'Run go mod tidy and set up the database now?',
                      initialValue: prev.install ?? true,
                  }),
              );
    const git =
        cli.git ??
        (gitAvailable(directory)
            ? cancelled(await p.confirm({ message: 'Initialise a git repository?', initialValue: prev.git ?? true }))
            : false);
    return { directory, template, frontend, rendering, databases, theme, features, testing, packageManager, install, git };
}

// wizard asks, shows the answers and lets the person create, go back or stop.
async function wizard(cli) {
    let answers = await ask(cli);
    for (;;) {
        let opts;
        try {
            opts = normalize(answers);
        } catch (error) {
            p.log.error(error.message);
            answers = await ask(blank(cli), answers);
            continue;
        }
        p.note(summaryLines(opts, answers).join('\n'), 'Your project');
        const next = cancelled(
            await p.select({
                message: 'Create it?',
                initialValue: 'create',
                options: [
                    { value: 'create', label: 'Create the project' },
                    { value: 'change', label: 'Change an answer' },
                    { value: 'cancel', label: 'Cancel' },
                ],
            }),
        );
        if (next === 'create') return answers;
        if (next === 'cancel') {
            p.cancel('Cancelled.');
            process.exit(1);
        }
        answers = await ask(blank(cli), answers);
    }
}

// blank keeps only what ask needs to know about the environment, so going
// back asks every question again, the flags' answers preselected.
function blank(cli) {
    return { detectedPackageManager: cli.detectedPackageManager };
}

function summaryLines(opts, answers) {
    const lines = [`Folder       ${answers.directory} (${resolve(answers.directory)})`, `Template     ${opts.template}`];
    if (INERTIA_TEMPLATES.includes(opts.template)) {
        lines.push(
            `Frontend     ${opts.frontend}`,
            `Rendering    ${opts.rendering}`,
            `Theme        ${opts.theme}`,
            `Features     ${opts.features.join(', ') || 'none'}`,
            `Testing      ${opts.testing.join(', ') || 'none'}`,
        );
    } else if (opts.template === 'views') {
        lines.push(`Theme        ${opts.theme}`);
    }
    lines.push(`Databases    ${opts.databases.join(', ')}`);
    if (opts.template !== 'api') lines.push(`Packages     ${opts.packageManager}`);
    lines.push(`Install      ${answers.install ? 'yes' : 'no'}`, `Git          ${answers.git ? 'yes' : 'no'}`);
    return lines;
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
        const given = cli.template || cli.frontend || cli.rendering || cli.databases || cli.features || cli.testing || cli.theme || cli.packageManager;
        try {
            console.log(agentPrompt(given ? normalize({ ...cli, packageManager: cli.packageManager ?? cli.detectedPackageManager }) : null, cli.directory));
        } catch (error) {
            console.error(error.message);
            return 1;
        }
        return 0;
    }

    quiet = cli.json;
    const interactive = !cli.yes && !cli.json && process.stdin.isTTY;
    if (interactive) p.intro('create-larago');
    const choices = interactive
        ? await wizard(cli)
        : {
              ...cli,
              directory: cli.directory ?? 'my-saas',
              packageManager: cli.packageManager ?? cli.detectedPackageManager,
              git: cli.git ?? true,
          };

    let opts;
    try {
        opts = normalize(choices);
    } catch (error) {
        console.error(error.message);
        return 1;
    }
    const target = resolve(choices.directory);
    const name = basename(target);
    const features = opts.features.length ? `, ${opts.features.join(' + ')}` : '';
    const testing = `, tests: ${opts.testing.join(' + ') || 'none'}`;
    let summary = `${opts.template}, ${opts.databases.join(' + ')}`;
    if (INERTIA_TEMPLATES.includes(opts.template)) summary += `, ${opts.frontend} (${opts.rendering}), ${opts.theme}, ${opts.packageManager}${features}${testing}`;
    else if (opts.template === 'views') summary += `, ${opts.theme}, ${opts.packageManager}`;

    if (cli.dryRun) return dryRun({ cli, opts, target, name, summary, directory: choices.directory, interactive });

    let files;
    try {
        ({ files } = generate({ source: cli.source, target, opts, name }));
        log(interactive, `Created ${name} (${files} files): ${summary}`);
    } catch (error) {
        console.error(error.message);
        return 1;
    }
    for (const note of opts.notes) log(interactive, note);

    const go = has('go');
    if (go) execFileSync('gofmt', ['-w', '.'], { cwd: target, stdio: quiet ? ['ignore', 2, 2] : 'inherit' });
    if (choices.install) {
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
    if (frontend && choices.install && has(opts.packageManager)) {
        installed = installFrontend(target, opts.packageManager, run);
        if (!installed) log(interactive, `${pm.install} failed. Fix the error above, then run it again in the project.`);
    } else if (frontend) {
        if (choices.install) log(interactive, `${opts.packageManager} was not found. Install it, then run ${pm.install} in the project.`);
        dropNpmLockfile(target, opts.packageManager);
    }
    const goDone = choices.install && go;
    const git = choices.git && initGit(target, (message) => log(interactive, message));
    const steps = nextSteps(opts, { directory: choices.directory, goDone, installed });

    if (cli.json) {
        console.log(JSON.stringify(report({ opts, target, name, files, steps, dryRun: false, done: { go: goDone, frontend: installed, git } }), null, 2));
        return 0;
    }
    const next = `${steps.join('\n')}\n\n${signIn(opts)}\n\nSame setup again: ${commandFor(opts, name)}\nPrompt for AI agents: ${pm.exec} create-larago --print-prompt`;
    if (interactive) {
        p.note(next, 'Next steps');
        p.outro('Happy building.');
    } else {
        console.log(`\nNext steps:\n${next}`);
    }
    return 0;
}

// dryRun renders the project into a temporary folder to count what would be
// written, then removes it. Nothing is installed and the target is untouched.
function dryRun({ cli, opts, target, name, summary, directory, interactive }) {
    if (existsSync(target) && readdirSync(target).length) {
        console.error(`${target} is not empty.`);
        return 1;
    }
    const scratch = join(mkdtempSync(join(tmpdir(), 'lgs-dry-')), name);
    let files;
    let top;
    try {
        ({ files } = generate({ source: cli.source, target: scratch, opts, name }));
        if (opts.template !== 'api') dropNpmLockfile(scratch, opts.packageManager);
        top = readdirSync(scratch).sort();
    } catch (error) {
        console.error(error.message);
        return 1;
    } finally {
        cleanup(join(scratch, '..'));
    }
    const steps = nextSteps(opts, { directory });
    if (cli.json) {
        console.log(JSON.stringify(report({ opts, target, name, files, steps, dryRun: true, top }), null, 2));
        return 0;
    }
    const lines = [
        `Dry run, nothing written. Would create ${name} (${files} files): ${summary}`,
        ...opts.notes,
        `Top level: ${top.join(' ')}`,
        '',
        'Then run:',
        ...steps,
        '',
        `Same setup for real: ${commandFor(opts, name)}`,
    ];
    if (interactive) p.note(lines.join('\n'), 'Dry run');
    else console.log(lines.join('\n'));
    return 0;
}

// report is the --json output: the resolved options plus what is left to do,
// so an agent can carry on without parsing prose.
function report({ opts, target, name, files, steps, dryRun, done, top }) {
    const { notes, primary, ...options } = opts;
    if (opts.template === 'api') for (const key of ['frontend', 'rendering', 'theme', 'packageManager', 'features', 'testing']) delete options[key];
    if (opts.template === 'views') for (const key of ['frontend', 'rendering', 'features', 'testing']) delete options[key];
    return {
        dryRun,
        name,
        path: target,
        files,
        ...(top ? { topLevel: top } : {}),
        options: { ...options, primary },
        notes,
        ...(done ? { done } : {}),
        nextSteps: steps,
        signIn: signIn(opts),
        verify: verifyCommands(opts),
        command: commandFor(opts, name),
    };
}

// initGit makes the first commit of a new project. It does nothing inside an
// existing repository, and keeps the repository when git has no identity yet.
function initGit(target, say) {
    if (!has('git')) {
        say('git was not found, so no repository was made.');
        return false;
    }
    const git = (args, cwd = target) => spawnSync('git', args, { cwd, stdio: 'ignore' }).status === 0;
    if (insideWorkTree(target)) {
        say('Skipped git init: the folder is already inside a git repository.');
        return false;
    }
    if (!git(['init', '-q']) || !git(['add', '-A'])) {
        say('git init failed, so no repository was made.');
        return false;
    }
    if (!git(['commit', '-q', '-m', 'Initial commit from create-larago'])) {
        say('Made a git repository with the files staged. Set your git name and email, then commit.');
        return false;
    }
    return true;
}

// insideWorkTree asks git about the nearest existing parent of the target,
// which may not exist yet while the wizard is still asking.
function insideWorkTree(target) {
    let parent = resolve(target, '..');
    while (!existsSync(parent) && dirname(parent) !== parent) parent = dirname(parent);
    return spawnSync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: parent, stdio: 'ignore' }).status === 0;
}

// gitAvailable is false when git is missing or the target would sit inside a
// repository, so the wizard does not ask a question initGit would skip.
function gitAvailable(directory) {
    return has('git') && !insideWorkTree(resolve(directory));
}

function log(interactive, message) {
    if (interactive) p.log.info(message);
    else if (quiet) console.error(message);
    else console.log(message);
}
