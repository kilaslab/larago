---
title: Deployment
description: One binary, or the Docker image.
---

## Binary

```bash
npm run build:ssr                  # dashboard and barebone with server-side rendering (the default)
npm run build                      # --rendering csr and the views template; skip for the api template
CGO_ENABLED=0 go build -o app .
```

The binary embeds `public/` and the Vite build (and, for the views template, `resources/views`). On a server, set `APP_ENV=production`, `APP_KEY`, `APP_URL` and `DATABASE_URL`, run `./app migrate --force`, then start `./app`. It creates `storage/` on first start. Uploaded profile photos live in `storage/app/public` and the binary serves them at `/storage`, so keep `storage/` across deploys.

## Docker

```bash
docker build -t my-saas .
docker run -p 8000:8000 -e APP_KEY=... -v app-storage:/app/storage my-saas
```

With server-side rendering (the default for dashboard and barebone), the image is `node:24-alpine` and runs the SSR server (`node bootstrap/ssr/app.js`) beside the binary, with `INERTIA_SSR=true`. `tini` runs as PID 1, and a loop starts the SSR server again if it stops. With `--rendering csr`, the views template and the api template, it is plain Alpine with the binary only. `/up` answers the health check.

## Server-side rendering

An SSR project runs two processes: `./app` and `npm run ssr` (or `node bootstrap/ssr/app.js`, which needs the built `bootstrap/ssr` folder but no `node_modules`). The Go app calls the SSR server at `INERTIA_SSR_URL` (default `http://127.0.0.1:13714`) for each first page load. The SSR server listens on 127.0.0.1 only, because it has no authentication. Run it on the same host as the app, and use a process manager (systemd, supervisord) that starts it again when it stops. If that server is down, pages still work: they render in the browser and the error goes to the log. To drop Node in production, set `INERTIA_SSR=false` and build with `npm run build`.

## Queue worker

Run a second process with `./app queue:work` when you use queued jobs.
