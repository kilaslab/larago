---
title: Account pages
description: The profile page, password confirmation, browser sessions, account deletion, and optional email verification, two-factor authentication, API tokens, and terms and privacy pages.
---

The `dashboard`, `barebone` and `views` templates come with a profile page at `/user/profile`, linked from the user menu. The `api` template has none. The optional features below (`--features`) and the password confirmation dialog are in `dashboard` and `barebone` only for now; the views template keeps the confirmation routes for your own pages.

## Profile page

| Card | What it does |
| --- | --- |
| Profile information | Changes the name and the email address. |
| Profile photo | Uploads a JPEG, PNG, GIF or WebP of at most 1 MB, replaces it or removes it. The user menu shows it, or the initials when there is none. |
| Update password | Needs the current password. Signs out every other browser and makes old "remember me" cookies stop working. |
| Browser sessions | Lists where the user is signed in (browser, system, IP address, last activity, this device) and, after the password is entered, signs out all the others and revokes the user's API tokens. |
| Delete account | After the password is entered, deletes the user, their sessions, API tokens and photo, signs them out and goes to the login page. |

The routes all act on the signed-in user, never on an ID from the request. Each handler is a function in its own package under `handlers/`:

| Method | Path | Handler |
| --- | --- | --- |
| `GET` | `/user/profile` | `profile.Show` |
| `PUT` | `/user/profile-information` | `profile.Update` |
| `POST` | `/user/profile-photo` | `profilephotos.Update` |
| `DELETE` | `/user/profile-photo` | `profilephotos.Destroy` |
| `PUT` | `/user/password` | `passwords.Update` |
| `DELETE` | `/user/other-browser-sessions` | `browsersessions.Destroy` |
| `DELETE` | `/user` | `account.Destroy` |

`/change-password` from earlier versions redirects to `/user/profile`.

### Password confirmation

Some sensitive actions need a recent password confirmation, as in Jetstream. One confirmation lasts 3 hours. In that time, the actions run without the password.

| Method | Path | Handler |
| --- | --- | --- |
| `GET` | `/user/confirmed-password-status` | `passwordconfirmations.Show` returns `{"confirmed": true}` or `false` |
| `POST` | `/user/confirm-password` | `passwordconfirmations.Store` checks `password` and stores the time in the session (`auth.password_confirmed_at`) |

- Put `passwordconfirmations.Required` on a route to guard it. After 3 hours, the route answers with a validation error on `password`.
- In the frontend, `components/confirm-password-dialog` reads the status. It asks for the password only when the confirmation ran out, then runs the action.
- Turning two-factor on or off and new recovery codes use this window.
- Deleting the account and logging out other browser sessions ask for the password every time, as in Jetstream. Logging out other sessions also needs the plain password to make a new password hash.
- Logging out ends the confirmation, because the session ends.

### Profile photos

Uploads are checked by their bytes with `rule.Image`, so an SVG or an HTML file renamed to `.png` is turned away, and by size with `rule.Max(1024)`. The file is stored under a random name in `storage/app/public/profile-photos` (the `public` disk) and served at `/storage/...` with `nosniff` and a sandboxing Content-Security-Policy. The binary serves that folder itself, so nothing changes in production; keep `storage/` on a persistent volume, as the [deployment guide](../deployment/) says.

`User.WithPhotoURL` fills `profile_photo_url` on the shared `auth.user` prop.

### Browser sessions

The list needs the database session driver (`SESSION_DRIVER=database`, the default in `.env.example`). With `redis`, `cookie` or another driver the list is hidden and the "Log out other browser sessions" button still works, because the password change behind it signs out every other session whatever the driver.

Resetting the password also revokes every API token of the user, as "Log out other browser sessions" does. Changing the password on the profile page keeps them.

## Rate limits

| Routes | Limit |
| --- | --- |
| `POST /login` | 20 a minute per IP, on top of the framework's per-email limit |
| `POST /register` | 10 a minute per IP |
| `POST /forgot-password`, `POST /reset-password` | 6 a minute per IP |
| Password, password confirmation, other sessions, delete account | 6 a minute per user, shared |
| Profile photo upload | 10 a minute per user |
| Verification email, verification link | 6 a minute each |
| Confirming two-factor with a code | 6 a minute per user, shared with the password routes |
| `POST /two-factor-challenge` | 10 a minute per IP, and 5 codes a minute per user, shared with `POST /api/login` |
| `POST /user/api-tokens` | 20 a minute per user |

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

## Two-factor authentication

Pass `--features two-factor` (or tick it in the wizard) to let users protect their account with an authenticator app such as 1Password, Google Authenticator or Authy:

```bash
npx create-larago my-saas --template dashboard --features two-factor,verification --yes
```

How a user turns it on, from the "Two-factor authentication" card on the profile page:

1. **Turn on** asks for their password (when the [password confirmation](#password-confirmation) ran out), makes a new secret and shows a QR code (and the key, to type by hand). It also shows 8 recovery codes once.
2. They scan the code and enter the 6-digit code from the app. Only then is two-factor on, so a half-finished setup never locks anyone out.
3. **New recovery codes** replaces all the old codes. **Turn off** removes the secret and the codes. Both ask for the password again only when the confirmation ran out.

From then on, signing in takes two steps:

- The password check sends the browser to `/two-factor-challenge` without signing it in. The page asks for the app's code, or one recovery code.
- The waiting sign-in lasts 10 minutes and remembers the "Remember me" box. After that the user enters the password again.
- `POST /api/login` asks for the same thing: send `code` (or `recovery_code`) with the email and password, or the answer is a 422 on `code`.

| Method | Path | Name |
| --- | --- | --- |
| `GET` | `/two-factor-challenge` | `two-factor.login` |
| `POST` | `/two-factor-challenge` | |
| `POST` | `/user/two-factor-authentication` | `two-factor.enable` |
| `POST` | `/user/confirmed-two-factor-authentication` | `two-factor.confirm` |
| `DELETE` | `/user/two-factor-authentication` | `two-factor.disable` |
| `POST` | `/user/two-factor-recovery-codes` | `two-factor.recovery-codes` |

How it is kept safe:

- Codes follow RFC 6238 (SHA-1, 6 digits, 30 seconds) and accept one step of clock drift either way. Codes are compared in constant time.
- Each app code works once: the time step it matched is kept in the cache for two minutes, so a code someone saw being typed can't be used again.
- The secret is stored encrypted with `APP_KEY` (`crypt.Encrypted`). Recovery codes are stored only as SHA-256 hashes, inside an encrypted column, and each one is deleted when it is used.
- New recovery codes reach the page through the session once. `SESSION_ENCRYPT=true` in `.env.example` keeps them encrypted in the sessions table; leave it on.
- A wrong code counts against the user, not the browser, and the sign-in page and `POST /api/login` share the count, so starting the sign-in again or switching endpoints or IP addresses doesn't reset it.
- Recovery codes are used up under a lock, so two sign-ins at once can't both use the same code.
- A waiting sign-in remembers a fingerprint of the password hash. If the password is reset or changed in those 10 minutes, the sign-in ends.
- The secret and recovery codes never leave the server in `auth.user`: the columns are left out of the user's JSON.

The code lives in `support/twofactor` (TOTP, recovery codes, QR code and the sign-in steps) and in four handler packages: `handlers/twofactor`, `confirmedtwofactor`, `recoverycodes` and `twofactorchallenges`. Without the flag, the installer leaves out all of them, the migration that adds the `two_factor_*` columns, the challenge page, the profile card and the tests.

Turning two-factor on doesn't sign out other browsers. Users who think someone else has their session should also use "Log out other browser sessions".

## API tokens

Pass `--features api-tokens` to add a page at `/user/api-tokens`, linked from the user menu, where users make tokens for scripts and other apps:

```bash
npx create-larago my-saas --template dashboard --features api-tokens --yes
```

- A user names the token and ticks its permissions (`create`, `read`, `update`, `delete`; `read` is ticked by default). The token is shown once, in a dialog with a copy button. Only its SHA-256 hash is stored, and the plain text reaches the page through the session flash once.
- The list shows each token with when it was last used. Users change a token's permissions or delete it; a deleted token gets `401` from then on.
- Tokens from `POST /api/login` show up too, marked "Full access".
- Every query is scoped to the signed-in user, so another user's token ID answers `404`.
- With email verification on, the page needs a verified email.

| Method | Path | Name |
| --- | --- | --- |
| `GET` | `/user/api-tokens` | `api-tokens.index` |
| `POST` | `/user/api-tokens` | `api-tokens.store` |
| `PUT` | `/user/api-tokens/{token}` | `api-tokens.update` |
| `DELETE` | `/user/api-tokens/{token}` | `api-tokens.destroy` |

How permissions are checked on API routes is in [API auth](../api-auth/#permissions). Without the flag, the installer leaves out the page, its handler and its tests; permissions on tokens still work.

## Terms and privacy

Pass `--features terms` (or tick it in the wizard) to add a Terms of Service page and a Privacy Policy page:

```bash
npx create-larago my-saas --template dashboard --features terms --yes
```

- The register form gets a required "I agree to the Terms of Service and Privacy Policy" box. The Go handler checks it with `rule.Accepted`, so a request without it gets a validation error on `terms`.
- `POST /api/register` also needs `terms` (`true`, `"1"`, `"yes"` or `"on"`).
- Write your text in `resources/markdown/terms.md` and `resources/markdown/policy.md`. The binary embeds them. `resources.MarkdownHTML` converts them to HTML with goldmark, and `handlers/terms` and `handlers/privacypolicy` show them.
- The pages are public, so guests can read them before they sign up.

| Method | Path | Name |
| --- | --- | --- |
| `GET` | `/terms-of-service` | `terms.show` |
| `GET` | `/privacy-policy` | `policy.show` |

The page shows the HTML as it is, so only put text that you trust in these files. Without the flag, the installer leaves out the pages, the Markdown files, the handler and the checkbox.

