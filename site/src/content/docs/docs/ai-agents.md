---
title: Use it with AI agents
description: One prompt that sets up the starter in Claude Code, Codex, Cursor or Gemini CLI.
---

The starter is built to save tokens. The installer removes what you did not pick, and `AGENTS.md` plus `.agents/skills/` tell the agent where things are and which framework docs to read, so it does not have to explore.

## Copy the prompt

```bash
npx create-larago --print-prompt
```

Paste the output into your agent. It asks you seven questions, runs the installer, then runs the tests and the build. To skip the questions, pass your choices:

```bash
npx create-larago my-saas --template barebone --db postgres,redis --print-prompt
```

The [home page](../../#configure) builds the same prompt in the browser.

## What the agent reads

| File | What it holds |
| --- | --- |
| `AGENTS.md` | Project layout, commands and conventions. `CLAUDE.md` points to it. |
| `.agents/skills/writing-laravel-go-apps` | How to find the framework docs for the installed `go.laravel.com` version. |
| `.agents/skills/database-and-models`, `validation-and-input`, `auth-and-authorization`, `queues-and-workflows`, `testing-laravel-go-apps` | Backend topics. |
| `.agents/skills/inertia-frontend`, `svelte-core-bestpractices`, `svelte-code-writer`, `shadcn-svelte` | Frontend topics for Svelte projects: pages, forms with zod + Inertia `useForm`, shadcn-svelte. |
| `.agents/skills/inertia-frontend`, `shadcn` | Frontend topics for React projects: pages, forms with react-hook-form + zod, shadcn/ui. |

Views projects get only the backend skills; their `AGENTS.md` explains the layouts, components and helpers in `resources/views`.

The text of `AGENTS.md` matches your template and frontend, so an API project's agent never reads about Svelte, and a React project's agent never reads about runes.

## A working loop that stays cheap

Agents spend most of their tokens reading code to find out where things go and then guessing APIs. The starter answers both up front, so keep the loop short:

1. **Plan in one message.** Ask for a plan that names the files it will touch, and correct it before any code is written.
2. **Point at the skill.** "Add a billing page, follow the inertia-frontend and database-and-models skills" beats "add billing".
3. **One feature per change.** Small diffs are easier to review and roll back.
4. **Verify every time.** `go vet ./...`, `go test ./...`, then `npm run check` and `npm run build` for dashboard and barebone, or only `npm run build` for views (your package manager's `run`). The installer prints these under `verify` with `--json`.
5. **No guessing framework APIs.** Laravel for Go is not PHP Laravel. The `writing-laravel-go-apps` skill tells the agent to read the docs for the installed version in the Go module cache.
6. **Sign in as the seeded user** (`test@example.com` / `password`) to check UI changes in the browser.

Agents that run shell commands can call the installer with `--json` and read `nextSteps` and `verify` instead of parsing text.

## llms.txt

This site serves [`/llms.txt`](../../llms.txt), a short index of these docs, and [`/llms-full.txt`](../../llms-full.txt), every page in one plain-text file to paste into an agent's context.
