#!/usr/bin/env bash
# Server-side renders every page of a generated dashboard project and checks
# that each one comes back with its heading, so a page that throws while
# rendering fails here. Projects made with --features verification also get
# the email verification notice checked. Usage: cli/test/render-pages.sh <project-dir>
set -euo pipefail

app="$(cd "$1" && pwd)"
base=http://127.0.0.1:8000
jar="$(mktemp)"
cd "$app"

test -f .env || cp .env.example .env
grep -q '^APP_KEY=.\+' .env || go run . key:generate
go run . migrate:fresh --seed >/dev/null
sed -i.bak 's/^INERTIA_SSR=.*/INERTIA_SSR=true/' .env && rm -f .env.bak
npm run build:ssr >/dev/null
go build -o "$app/storage/render-app" .

node bootstrap/ssr/app.js >"$app/storage/ssr.log" 2>&1 &
ssr=$!
"$app/storage/render-app" serve >"$app/storage/app.log" 2>&1 &
server=$!
trap 'kill $ssr $server 2>/dev/null || true; rm -f "$jar"' EXIT

for _ in $(seq 1 30); do curl -fsS "$base/up" >/dev/null 2>&1 && curl -fsS http://127.0.0.1:13714/health >/dev/null 2>&1 && break; sleep 1; done

failed=0
check() { # path expected-text
    local html
    html="$(curl -fsS -b "$jar" -c "$jar" "$base$1")" || { echo "FAIL $1: request failed"; failed=1; return; }
    if grep -q "$2" <<<"$html"; then echo "ok   $1"; else echo "FAIL $1: \"$2\" was not rendered"; failed=1; fi
}

check /login 'Welcome back'
check /register 'Create an account'
check /forgot-password 'Reset your password'

token="$(awk '$6 == "XSRF-TOKEN" { print $7 }' "$jar" | python3 -c 'import sys, urllib.parse; print(urllib.parse.unquote(sys.stdin.read().strip()))')"
status="$(curl -sS -o /dev/null -w '%{http_code}' -b "$jar" -c "$jar" -X POST "$base/login" \
    -H 'Content-Type: application/json' -H 'X-Inertia: true' -H "X-XSRF-TOKEN: $token" \
    -d '{"email":"test@example.com","password":"password"}')"
[ "$status" = 302 ] || { echo "FAIL login: HTTP $status"; exit 1; }

check /dashboard 'Analytics'
check /user/profile 'Browser sessions'
check /users 'User management'
check /users/create 'New user account'
check /users/1 'Test User'
check /users/1/edit 'Edit user'
check /user-access-levels 'User access levels'
check /user-access-levels/create 'New access level'
check /user-access-levels/1/edit 'Edit access level'
check /sidebar-menus 'Sidebar menus'
check /sidebar-menus/create 'New sidebar menu'
check /sidebar-menus/1/edit 'Edit sidebar menu'
if [ -d handlers/apitokens ]; then
    check /user/api-tokens 'Create API token'
fi
if [ -d handlers/assistant ]; then
    check /assistant 'What can I help with'
fi

# A new account starts unverified, so it lands on the notice page.
if [ -d handlers/emailverification ]; then
    : >"$jar"
    check /register 'Create an account'
    token="$(awk '$6 == "XSRF-TOKEN" { print $7 }' "$jar" | python3 -c 'import sys, urllib.parse; print(urllib.parse.unquote(sys.stdin.read().strip()))')"
    status="$(curl -sS -o /dev/null -w '%{http_code}' -b "$jar" -c "$jar" -X POST "$base/register" \
        -H 'Content-Type: application/json' -H 'X-Inertia: true' -H "X-XSRF-TOKEN: $token" \
        -d '{"name":"New User","email":"new@example.com","password":"password123","password_confirmation":"password123","terms":true}')"
    [ "$status" = 302 ] || { echo "FAIL register: HTTP $status"; exit 1; }
    location="$(curl -sS -o /dev/null -w '%{redirect_url}' -b "$jar" -c "$jar" "$base/dashboard")"
    case "$location" in */email/verify) echo "ok   /dashboard redirects to /email/verify" ;; *) echo "FAIL /dashboard: redirected to \"$location\""; failed=1 ;; esac
    check /email/verify 'Verify your email'
    check /user/profile 'Your email address is not verified'
fi

if [ -d handlers/terms ]; then
    check /terms-of-service 'Terms of Service'
    check /privacy-policy 'Privacy Policy'
fi

if [ -d handlers/twofactor ]; then
    check /user/profile 'Two-factor authentication'
fi

if [ "$failed" != 0 ]; then
    echo '--- ssr log'; cat "$app/storage/ssr.log"
    echo '--- app log'; tail -50 "$app/storage/app.log"
    exit 1
fi
