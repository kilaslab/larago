---
title: Use it with AI agents
description: One prompt that sets up the starter in Claude Code, Codex, Cursor or Gemini CLI.
---

The starter is built to save tokens. The installer removes what you did not pick, and `AGENTS.md` plus `.agents/skills/` tell the agent where things are and which framework docs to read, so it does not have to explore.

## Copy the prompt

```bash
npx create-laravel-go-svelte --print-prompt
```

Paste the output into your agent. It asks you three questions, runs the installer, then runs the tests and the build. To skip the questions, pass your choices:

```bash
npx create-laravel-go-svelte my-saas --template barebone --db postgres,redis --print-prompt
```

The [home page](../../#configure) builds the same prompt in the browser.

## What the agent reads

| File | What it holds |
| --- | --- |
| `AGENTS.md` | Project layout, commands and conventions. `CLAUDE.md` points to it. |
| `.agents/skills/writing-laravel-go-apps` | How to find the framework docs for the installed `go.laravel.com` version. |
| `.agents/skills/database-and-models`, `validation-and-input`, `auth-and-authorization`, `queues-and-workflows`, `testing-laravel-go-apps` | Backend topics. |
| `.agents/skills/inertia-frontend`, `svelte-core-bestpractices`, `svelte-code-writer`, `shadcn-svelte` | Frontend topics (not in the API template). |

The text of `AGENTS.md` matches your template, so an API project's agent never reads about Svelte.

## llms.txt

This site serves [`/llms.txt`](../../llms.txt), a short index of these docs for agents that read the web.
