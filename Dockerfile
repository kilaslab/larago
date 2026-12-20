# syntax=docker/dockerfile:1

# @lgs-if ui
# 1. Build the frontend with Vite into public/build.
# @lgs-if ssr
#    The SSR build also writes the Node render server to bootstrap/ssr.
# @lgs-end
FROM node:24-alpine AS frontend-builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# @lgs-if svelte
COPY vite.config.ts svelte.config.js tsconfig.json components.json ./
# @lgs-end
# @lgs-if react
COPY vite.config.ts tsconfig.json components.json ./
# @lgs-end
# @lgs-if views
COPY vite.config.ts ./
# @lgs-end
COPY resources ./resources
COPY public ./public

RUN rm -f public/hot && npm run build:ssr
# @lgs-end

# 2. Build one static Go binary. It embeds the views, the schema and public/,
#    including the Vite build from stage 1.
FROM golang:1.27-alpine AS backend-builder
WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .
# @lgs-if ui
COPY --from=frontend-builder /app/public/build ./public/build
# @lgs-end
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /app/bin/app .

# 3. Runtime: the binary, which creates storage/ on first start.
# @lgs-if ssr
#    The SSR server beside it bundles its packages, so the image needs node
#    but no node_modules. If it stops, pages still render in the browser.
# @lgs-end
FROM node:24-alpine AS runtime

RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S app \
    && adduser -S app -G app \
    && mkdir -p /app/storage \
    && chown -R app:app /app
# @lgs-if ssr
RUN apk add --no-cache tini
# @lgs-end

WORKDIR /app
COPY --from=backend-builder /app/bin/app /app/app
# @lgs-if ssr
COPY --from=frontend-builder /app/bootstrap/ssr /app/bootstrap/ssr
# @lgs-end

ENV APP_ENV=production \
    APP_DEBUG=false \
    SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000 \
    LOG_CHANNEL=stderr \
    DATABASE_URL=sqlite:storage/database.sqlite
# @lgs-if ssr
ENV INERTIA_SSR=true
# @lgs-end

USER app
VOLUME ["/app/storage"]
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${SERVER_PORT:-8000}/up" >/dev/null || exit 1

# @lgs-if ssr
# The SSR server listens on 127.0.0.1:13714 (INERTIA_SSR_URL) beside the app,
# and the loop starts it again when it stops. tini, as PID 1, collects the
# exited processes and sends a stop signal to the whole group.
ENTRYPOINT ["/sbin/tini", "-g", "--"]
# @lgs-end
CMD ["sh", "-c", "while :; do node bootstrap/ssr/app.js; sleep 1; done & exec ./app"]
