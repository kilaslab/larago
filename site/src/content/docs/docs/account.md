---
title: Account pages
description: The profile page, browser sessions, account deletion and optional email verification.
---

The `dashboard` and `barebone` templates come with a profile page at `/user/profile`, linked from the user menu. The `api` template has none.

## Profile page

| Card | What it does |
| --- | --- |
| Profile information | Changes the name and the email address. |
| Profile photo | Uploads a JPEG, PNG, GIF or WebP of at most 1 MB, replaces it or removes it. The user menu shows it, or the initials when there is none. |
| Update password | Needs the current password. Signs out every other browser and makes old "remember me" cookies stop working. |
| Browser sessions | Lists where the user is signed in (browser, system, IP address, last activity, this device) and signs out all the others after the password is entered. |
| Delete account | After the password is entered, deletes the user, their sessions, API tokens and photo, signs them out and goes to the login page. |

The routes all act on the signed-in user, never on an ID from the request:

| Method | Path | Handler |
| --- | --- | --- |
| `GET` | `/user/profile` | `ProfileHandler.Show` |
| `PUT` | `/user/profile-information` | `ProfileHandler.Update` |
| `POST` | `/user/profile-photo` | `ProfilePhotoHandler.Update` |
| `DELETE` | `/user/profile-photo` | `ProfilePhotoHandler.Destroy` |
| `PUT` | `/user/password` | `PasswordHandler.Update` |
| `DELETE` | `/user/other-browser-sessions` | `BrowserSessionHandler.Destroy` |
| `DELETE` | `/user` | `AccountHandler.Destroy` |

`/change-password` from earlier versions redirects to `/user/profile`.

### Profile photos

Uploads are checked by their bytes with `rule.Image`, so an SVG or an HTML file renamed to `.png` is turned away, and by size with `rule.Max(1024)`. The file is stored under a random name in `storage/app/public/profile-photos` (the `public` disk) and served at `/storage/...` with `nosniff` and a sandboxing Content-Security-Policy. The binary serves that folder itself, so nothing changes in production; keep `storage/` on a persistent volume, as the [deployment guide](../deployment/) says.

`User.WithPhotoURL` fills `profile_photo_url` on the shared `auth.user` prop.

### Browser sessions

The list needs the database session driver (`SESSION_DRIVER=database`, the default in `.env.example`). With `redis`, `cookie` or another driver the list is hidden and the "Log out other browser sessions" button still works, because the password change behind it signs out every other session whatever the driver.

## Rate limits

| Routes | Limit |
| --- | --- |
| `POST /login` | 20 a minute per IP, on top of the framework's per-email limit |
| `POST /register` | 10 a minute per IP |
| `POST /forgot-password`, `POST /reset-password` | 6 a minute per IP |
| Password, other sessions, delete account | 6 a minute per user, shared |
| Profile photo upload | 10 a minute per user |
| Verification email, verification link | 6 a minute each |

## Email verification

Pass `--features verification` (or tick it in the wizard) to require a confirmed email address:

```bash
npx create-larago my-saas --template dashboard --features verification --yes
```

- Registering sends a signed link that expires after an hour. Until it is opened, the app routes redirect to `/email/verify`, which can send the link again.
- Changing the email on the profile page marks the new address unverified and sends a link to it.
- The profile page, logout and the verification routes stay open to unverified users, so they can fix a mistyped address.
- The seeded `test@example.com` user is verified.

| Method | Path | Name |
| --- | --- | --- |
| `GET` | `/email/verify` | `verification.notice` |
| `POST` | `/email/verification-notification` | `verification.send` |
| `GET` | `/email/verify/{id}/{hash}` | `verification.verify` |

`MAIL_MAILER=log` is the default, so in development the link is in the log. Set a real mailer before you go live.

Without the flag, the installer leaves out the handler, the page, the tests and the `RequireVerifiedEmail` middleware. The `email_verified_at` column stays, as part of the users table.
