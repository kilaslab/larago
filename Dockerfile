# syntax=docker/dockerfile:1

# @lgs-if ui
# 1. Build the frontend (Inertia + Vite) into public/build.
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
COPY resources ./resources
COPY public ./public

RUN rm -f public/hot && npm run build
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

# 3. Runtime: the binary only. It creates storage/ on first start.
FROM alpine:3.21 AS runtime

RUN apk add --no-cache ca-certificates tzdata \
    && addgroup -S app \
    && adduser -S app -G app \
    && mkdir -p /app/storage \
    && chown -R app:app /app

WORKDIR /app
COPY --from=backend-builder /app/bin/app /app/app

ENV APP_ENV=production \
    APP_DEBUG=false \
    SERVER_HOST=0.0.0.0 \
    SERVER_PORT=8000 \
    LOG_CHANNEL=stderr \
    DATABASE_URL=sqlite:storage/database.sqlite

USER app
VOLUME ["/app/storage"]
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${SERVER_PORT:-8000}/up" >/dev/null || exit 1

CMD ["./app"]
