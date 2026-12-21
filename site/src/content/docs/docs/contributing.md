---
title: Contributing
description: How the starter and its installer are built.
---

The repository is a working app: the full dashboard with every database driver. The installer turns it into a smaller project by reading `@lgs` comments.

## Markers

```go
// @lgs-if dashboard | api
code kept for the dashboard or api template
// @lgs-end

"go.laravel.com/db/mysql" // @lgs mysql

return inertia.Render(r, "dashboard", nil) // @lgs-swap views: return web.View("dashboard", nil)
```

- A block runs from `@lgs-if EXPR` to `@lgs-end` and can nest. Any comment style works: `//`, `#`, `<!-- -->`, `/* */`.
- A trailing `@lgs EXPR` keeps that one line when true and strips the comment.
- A trailing `@lgs-swap EXPR: replacement` keeps the line as it is when false, and puts the replacement in its place (with the same indentation) when true. Use it for one line that differs, so the repository stays a working app.
- Flags: `dashboard`, `barebone`, `views`, `api`, `ui` (every template with web pages: dashboard, barebone or views), `inertia` (dashboard or barebone), `ssr` (Inertia pages rendered on the server), `sqlite`, `postgres`, `mysql`, `mongo`, `redis`, `svelte`, `react`, `vitest`, `playwright`, and one per account feature in `FEATURES` (`verification`, `two-factor`, `api-tokens`, `terms`), true only for the Inertia templates. Combine with `!`, `&`, `|` and parentheses.

Whole files that belong to one choice are listed in `cli/src/plan.js`. The React frontend lives in `frontends/react/` with the same layout as the project root; for `--frontend react` the installer copies it over the Svelte files. Whole-file swaps live in `cli/overlays/<flag>/`, with `.tmpl` added to Go files so they do not compile in the repository. The views template is mostly an overlay: `cli/overlays/views/` holds its `resources/views`, CSS, Vite config, `package.json` and the Go files that differ.

The repository renders pages on the server (`INERTIA_SSR=true`, `npm run build:ssr`). For `--rendering csr` and the views template, `CLIENT_RENDERING` in `cli/src/files.js` rewrites the Vite config, the scripts, the Dockerfile and CI.

## Checks

```bash
go vet ./... && go test ./...
npm run check && npm run build
cd cli && npm test             # markers, options, generated files
node test/smoke.js api-full    # generate, build and test one preset
```

CI runs every smoke preset (Svelte, React and views) against live PostgreSQL, MySQL, MongoDB and Redis, then server-renders each dashboard page with `cli/test/render-pages.sh`, fills in its forms in Chrome with `cli/test/forms.mjs` (with SSR and CSR), opens every views page and sends its forms with `cli/test/views-pages.sh`, and builds the Docker image of each kind of project.

## Releasing the installer

1. In a pull request, change `version` in `cli/package.json`.
2. Merge the pull request into `main`.

The `CLI publish` workflow then runs the CLI tests, publishes `create-larago` to npm with trusted publishing, and pushes the tag `create-larago@<version>`. If that version is already on npm, the workflow does nothing. To run it again after a failure, start it from the Actions tab.

The npm package must list `kilaslab/larago` and `cli-publish.yml` as its trusted publisher (npmjs.com → package → Settings → Trusted publishing).
