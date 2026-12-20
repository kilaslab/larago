#!/usr/bin/env bash
# Builds a generated views project, serves the binary, opens every page and
# sends the forms the way a browser does (form posts with the CSRF field), so
# a view that fails to render or a form that loses its errors fails here.
# Usage: cli/test/views-pages.sh <project-dir>
set -euo pipefail

app="$(cd "$1" && pwd)"
base=http://127.0.0.1:8000
jar="$(mktemp)"
page="$(mktemp)"
cd "$app"

test -f .env || cp .env.example .env
grep -q '^APP_KEY=.\+' .env || go run . key:generate
go run . migrate:fresh --seed >/dev/null
test -d node_modules || npm ci --no-audit --no-fund >/dev/null
npm run build >/dev/null
go build -o "$app/storage/views-app" .

"$app/storage/views-app" serve >"$app/storage/app.log" 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true; rm -f "$jar" "$page"' EXIT
for _ in $(seq 1 30); do curl -fsS "$base/up" >/dev/null 2>&1 && break; sleep 1; done

failed=0
fail() { echo "FAIL $1"; failed=1; }
get() { # path -> $page, follows redirects
    curl -fsSL -b "$jar" -c "$jar" -o "$page" "$base$1" || { fail "$1: request failed"; return 1; }
}
has() { # label text
    if grep -qF -- "$2" "$page"; then echo "ok   $1"; else fail "$1: \"$2\" is not on the page"; fi
}
token() { sed -n 's/.*name="_token" value="\([^"]*\)".*/\1/p' "$page" | head -n1; }
post() { # path then curl form args; the response lands in $page
    local path="$1"; shift
    curl -sSL -b "$jar" -c "$jar" -o "$page" "$base$path" --form-string "_token=$(token)" "$@" || fail "POST $path: request failed"
}

get /login && has /login 'Welcome back'
grep -q 'rel="stylesheet" href="/build/assets/app-' "$page" && echo "ok   stylesheet" || fail "the Vite stylesheet is not linked"
get /register && has /register 'Create an account'
get /forgot-password && has /forgot-password 'Forgot your password?'
get /reset-password/not-a-token && has '/reset-password (bad token)' 'Reset link invalid or expired'

get /login && post /login --form-string email=test@example.com --form-string password=wrong-password
has 'wrong password' 'Invalid email or password.'
has 'old input' 'value="test@example.com"'
grep -q 'id="email"[^>]*aria-invalid="true" aria-describedby="credentials-error"' "$page" \
    && grep -q 'id="password"[^>]*aria-invalid="true" aria-describedby="credentials-error"' "$page" && grep -q 'id="credentials-error"' "$page" \
    && echo "ok   the inputs point to the login error" || fail "the password input does not point to the login error"

get /login && post /login --form-string email=test@example.com --form-string password=password
has 'sign in' 'Welcome back, Test User.'
grep -q '<title>Dashboard' "$page" && echo "ok   dashboard title" || fail "the dashboard title is missing"

get /user/profile && has /user/profile 'Browser sessions'
post /user/profile-information --form-string _method=PUT --form-string name='Renamed User' --form-string email=test@example.com
has 'profile saved' 'Profile saved.'
has 'new name' 'value="Renamed User"'

get /user/profile && post /user/password --form-string _method=PUT --form-string current_password=password --form-string password=short --form-string password_confirmation=short
has 'password rule' 'field-error'
grep -q 'aria-invalid="true" aria-describedby="password-error"' "$page" && grep -q '<p id="password-error" class="field-error">' "$page" \
    && echo "ok   the input points to its error" || fail "the password input does not point to its error"

get /user/profile && post /user/other-browser-sessions --form-string _method=DELETE --form-string _form=logout-sessions --form-string password=wrong-password
grep -q 'id="logout-sessions-password"[^>]*aria-invalid="true"' "$page" && echo "ok   sessions error in its own form" || fail "the browser sessions form lost its error"
grep -q '<details[^>]* open' "$page" && fail "the delete account form opened for the sessions error" || echo "ok   delete account stays closed"

get /user/profile && post /user --form-string _method=DELETE --form-string _form=delete-account --form-string password=wrong-password
grep -q '<details[^>]* open' "$page" && echo "ok   delete account opens with its error" || fail "the delete account form did not open with its error"

if [ "$failed" != 0 ]; then
    echo "--- app log"; tail -n 50 "$app/storage/app.log"
    exit 1
fi
echo "all view checks passed"
