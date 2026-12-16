---
title: API auth
description: Bearer tokens for mobile apps, CLIs and other clients.
---

Every template has token auth under `/api`. Tokens are random, stored as SHA-256 hashes, and look like `12|<secret>`.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| `POST` | `/api/register` | `name`, `email`, `password`, optional `device_name`; also `terms` with `--features terms` | `201` with `token` and `user` |
| `POST` | `/api/login` | `email`, `password`, optional `device_name`; `code` or `recovery_code` when the user has [two-factor authentication](../account/#two-factor-authentication) on | `token` and `user` (5 tries a minute per email and IP, 20 a minute per IP) |
| `GET` | `/api/user` | | the signed-in user; the token needs the `read` permission |
| `POST` | `/api/logout` | | `204`, deletes the token |

```bash
curl -X POST localhost:8000/api/login -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"password"}'

curl localhost:8000/api/user -H 'Authorization: Bearer 1|...'
```

Protect your own routes with the same guard in `routes/api.go`. The `apitokens` package is `app/support/apitokens`:

```go
route.Middleware(auth.Via(apitokens.User)).Group(func(route *routing.Router) {
    route.Get("/projects", projects.Index)
})
```

## Permissions

Every token carries a list of abilities (permissions), stored in the `abilities` JSON column. Tokens from `/api/register` and `/api/login` get `*`, which grants every ability, because the user signed in with their password. Ask for an ability on a route with `apitokens.Require`, after the guard:

```go
route.Middleware(auth.Via(apitokens.User)).Group(func(route *routing.Router) {
    route.Get("/projects", projects.Index).Middleware(apitokens.Require("read"))
    route.Post("/projects", projects.Store).Middleware(apitokens.Require("create"))
})
```

A token without the ability gets `403`. A token with no abilities at all can't use any route that asks for one. Inside a handler, `apitokens.Current(r)` returns the token and `token.Can("delete")` checks one ability.

`apitokens.Issue(ctx, user, name, abilities...)` creates a token. The guard also records `last_used_at`, at most once a minute per token.

`--features api-tokens` adds an [API tokens page](../account/#api-tokens) where users make tokens with chosen permissions. The list it offers is `apitokens.Abilities` (`create`, `read`, `update`, `delete`); add your own there.

A password reset, "Log out other browser sessions" and deleting the account revoke all of the user's tokens.
