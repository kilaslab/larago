---
title: Deployment
description: One binary, or the Docker image.
---

## Binary

```bash
npm run build                      # skip for the api template
CGO_ENABLED=0 go build -o app .
```

The binary embeds `public/` and the Vite build. On a server, set `APP_ENV=production`, `APP_KEY`, `APP_URL` and `DATABASE_URL`, run `./app migrate --force`, then start `./app`. It creates `storage/` on first start. Uploaded profile photos live in `storage/app/public` and the binary serves them at `/storage`, so keep `storage/` across deploys.

## Docker

```bash
docker build -t my-saas .
docker run -p 8000:8000 -e APP_KEY=... -v app-storage:/app/storage my-saas
```

The image is Alpine with the binary only. `/up` answers the health check.

## Queue worker

Run a second process with `./app queue:work` when you use queued jobs.
