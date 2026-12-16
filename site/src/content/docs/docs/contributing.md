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
```

- A block runs from `@lgs-if EXPR` to `@lgs-end` and can nest. Any comment style works: `//`, `#`, `<!-- -->`, `/* */`.
- A trailing `@lgs EXPR` keeps that one line when true and strips the comment.
- Flags: `dashboard`, `barebone`, `api`, `ui` (dashboard or barebone), `sqlite`, `postgres`, `mysql`, `mongo`, `redis`, `svelte`, `react`, and one per account feature in `FEATURES` (`verification`, `two-factor`, `api-tokens`, `terms`), true only for the UI templates. Combine with `!`, `&`, `|` and parentheses.

Whole files that belong to one choice are listed in `cli/src/plan.js`. The React frontend lives in `frontends/react/` with the same layout as the project root; for `--frontend react` the installer copies it over the Svelte files. Whole-file swaps live in `cli/overlays/<flag>/`, with `.tmpl` added to Go files so they do not compile in the repository.

## Checks

```bash
go vet ./... && go test ./...
npm run check && npm run build
cd cli && npm test             # markers, options, generated files
node test/smoke.js api-full    # generate, build and test one preset
```

CI runs every smoke preset (Svelte and React) against live PostgreSQL, MySQL, MongoDB and Redis, then server-renders each dashboard page with `cli/test/render-pages.sh` and fills in its forms in Chrome with `cli/test/forms.mjs`.

## Releasing the installer

1. In a pull request, change `version` in `cli/package.json`.
2. Merge the pull request into `main`.

The `CLI publish` workflow then runs the CLI tests, publishes `create-larago` to npm with trusted publishing, and pushes the tag `create-larago@<version>`. If that version is already on npm, the workflow does nothing. To run it again after a failure, start it from the Actions tab.

The npm package must list `kilaslab/larago` and `cli-publish.yml` as its trusted publisher (npmjs.com → package → Settings → Trusted publishing).
