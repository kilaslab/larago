---
title: API auth
description: Bearer tokens for mobile apps, CLIs and other clients.
---

Every template has token auth under `/api`. Tokens are random, stored as SHA-256 hashes, and look like `12|<secret>`.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| `POST` | `/api/register` | `name`, `email`, `password`, optional `device_name` | `201` with `token` and `user` |
| `POST` | `/api/login` | `email`, `password`, optional `device_name`; `code` or `recovery_code` when the user has [two-factor authentication](../account/#two-factor-authentication) on | `token` and `user` (5 tries a minute per email and IP, 20 a minute per IP) |
| `GET` | `/api/user` | | the signed-in user |
| `POST` | `/api/logout` | | `204`, deletes the token |

```bash
curl -X POST localhost:8000/api/login -H 'Content-Type: application/json' \
  -d '{"email":"test@example.com","password":"password"}'

curl localhost:8000/api/user -H 'Authorization: Bearer 1|...'
```

Protect your own routes with the same guard in `routes/api.go`:

```go
route.Middleware(auth.Via(apitokens.User)).Group(func(route *routing.Router) {
    route.Get("/projects", projects.Index)
})
```

`apitokens.Issue(ctx, user, name)` creates a token, for example from a settings page.

A password reset, "Log out other browser sessions" and deleting the account revoke all of the user's tokens.
