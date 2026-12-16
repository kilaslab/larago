package feature_test

import (
	"encoding/json"
	"net/url"
	"testing"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/support/twofactor"
	"app/tests"
)

// withTwoFactor turns two-factor authentication on for user and returns its
// secret and recovery codes.
func withTwoFactor(t *testing.T, client *laraveltest.Client, user *models.User) (string, []string) {
	t.Helper()

	secret := twofactor.NewSecret()
	codes, hashes := twofactor.NewRecoveryCodes()
	if err := model.Update(client.Context(), user, db.Values{
		"two_factor_secret":         secret,
		"two_factor_recovery_codes": hashes,
		"two_factor_confirmed_at":   date.Now(client.Context()),
	}); err != nil {
		t.Fatal(err)
	}

	return secret, codes
}

func codeFor(t *testing.T, client *laraveltest.Client, secret string, offset time.Duration) string {
	t.Helper()

	code, err := twofactor.Code(secret, client.Now().Add(offset))
	if err != nil {
		t.Fatal(err)
	}

	return code
}

func TestUsersCanTurnOnTwoFactorAuthentication(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/dashboard")

	client.Get("/user/profile").AssertProp("twoFactor.enabled", false).AssertProp("twoFactor.pending", false)

	client.From("/user/profile").Post("/user/two-factor-authentication", nil).AssertInvalid("password")

	client.PostJSON("/user/confirm-password", map[string]string{"password": "password"}).AssertNoContent()
	client.From("/user/profile").Post("/user/two-factor-authentication", nil).
		AssertRedirect("/user/profile").
		AssertSessionMissing("inertia.flash_data.recoveryCodes")

	pending, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if pending.HasTwoFactor() || pending.TwoFactorSecret == nil {
		t.Fatal("two-factor should wait for a confirmed code")
	}
	client.Get("/user/profile").AssertProp("twoFactor.pending", true).AssertProp("twoFactor.setup.secret", pending.TwoFactorSecret.Value)

	// The secret is stored encrypted.
	client.AssertDatabaseMissing("users", db.Values{"two_factor_secret": pending.TwoFactorSecret.Value})

	client.From("/user/profile").Post("/user/confirmed-two-factor-authentication", url.Values{"code": {"000000"}}).
		AssertInvalid("code")

	var codes []string
	client.From("/user/profile").Post("/user/confirmed-two-factor-authentication", url.Values{
		"code": {codeFor(t, client, pending.TwoFactorSecret.Value, 0)},
	}).AssertRedirect("/user/profile").
		AssertSessionWhere("inertia.flash_data.recoveryCodes", func(raw string) bool {
			return json.Unmarshal([]byte(raw), &codes) == nil && len(codes) == twofactor.RecoveryCodeCount
		})

	client.Get("/user/profile").AssertProp("twoFactor.enabled", true)

	// Recovery codes are stored only as hashes.
	confirmed, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	stored := confirmed.TwoFactorRecoveryCodes.Value
	if len(stored) != len(codes) {
		t.Fatalf("stored %d recovery codes, want %d", len(stored), len(codes))
	}
	for i, code := range codes {
		if stored[i] == code {
			t.Fatal("recovery codes must be stored as hashes")
		}
	}
}

// @lgs-if verification
func TestTurningOnTwoFactorNeedsAVerifiedEmail(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User.State(factories.Unverified))
	client.ActingAs(&user).WithSession(map[string]any{"auth.password_confirmed_at": client.Now().Unix()}).
		From("/user/profile").Post("/user/two-factor-authentication", nil).
		AssertRedirect("/email/verify")
	client.AssertDatabaseHas("users", db.Values{"id": user.ID, "two_factor_secret": nil})
}

// @lgs-end

func TestLoginAsksForTheSecondFactor(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	secret, _ := withTwoFactor(t, client, &user)

	client.Get("/two-factor-challenge").AssertRedirect("/login")

	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}, "remember": {"1"}}).
		AssertRedirect("/two-factor-challenge").
		AssertGuest()

	client.Get("/dashboard").AssertRedirect("/login")
	client.Get("/two-factor-challenge").AssertOK().AssertInertia("auth/two-factor-challenge")

	client.Post("/two-factor-challenge", url.Values{"code": {"123456"}}).AssertInvalid("code").AssertGuest()

	code := codeFor(t, client, secret, 0)
	client.Post("/two-factor-challenge", url.Values{"code": {code}}).
		AssertRedirect("/dashboard").
		AssertAuthenticatedAs(&user).
		AssertCookiePresent("remember_web")

	// The same code can't sign in twice.
	client.Post("/logout", nil)
	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/two-factor-challenge")
	client.Post("/two-factor-challenge", url.Values{"code": {code}}).AssertInvalid("code").AssertGuest()
}

func TestRecoveryCodesWorkOnce(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	_, codes := withTwoFactor(t, client, &user)

	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/two-factor-challenge")
	client.Post("/two-factor-challenge", url.Values{"recovery_code": {codes[0]}}).AssertRedirect("/dashboard").AssertAuthenticated()

	client.Post("/logout", nil)
	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/two-factor-challenge")
	client.Post("/two-factor-challenge", url.Values{"recovery_code": {codes[0]}}).AssertInvalid("recovery_code").AssertGuest()
	// Logging out sent us to "/", so that is the intended page now.
	client.Post("/two-factor-challenge", url.Values{"recovery_code": {codes[1]}}).AssertRedirect("/").AssertAuthenticated()
}

func TestTheSecondFactorTimesOutAndIsRateLimited(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	secret, _ := withTwoFactor(t, client, &user)

	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/two-factor-challenge")
	for range 5 {
		client.Post("/two-factor-challenge", url.Values{"code": {"000000"}}).AssertInvalid("code")
	}
	client.Post("/two-factor-challenge", url.Values{"code": {codeFor(t, client, secret, 0)}}).
		AssertInvalid("code").
		AssertGuest()

	client.Travel(11 * time.Minute)
	client.Post("/two-factor-challenge", url.Values{"code": {codeFor(t, client, secret, 0)}}).
		AssertRedirect("/login").
		AssertGuest()
}

func TestUsersCanTurnOffTwoFactorAndRenewRecoveryCodes(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	secret, codes := withTwoFactor(t, client, &user)

	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}})
	client.Post("/two-factor-challenge", url.Values{"code": {codeFor(t, client, secret, 0)}}).AssertAuthenticated()

	client.From("/user/profile").Post("/user/two-factor-recovery-codes", nil).AssertInvalid("password")
	client.PostJSON("/user/confirm-password", map[string]string{"password": "password"}).AssertNoContent()
	client.From("/user/profile").Post("/user/two-factor-recovery-codes", nil).
		AssertRedirect("/user/profile").
		AssertSessionPresent("inertia.flash_data.recoveryCodes")

	reloaded, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if _, ok := twofactor.UseRecoveryCode(reloaded.TwoFactorRecoveryCodes.Value, codes[0]); ok {
		t.Fatal("old recovery codes should stop working")
	}

	// The confirmation ends after three hours, even for an active user.
	client.Travel(100 * time.Minute).Get("/user/profile").AssertOK()
	client.Travel(81 * time.Minute)
	client.From("/user/profile").Delete("/user/two-factor-authentication").AssertInvalid("password")
	client.AssertDatabaseMissing("users", db.Values{"id": user.ID, "two_factor_secret": nil})

	client.PostJSON("/user/confirm-password", map[string]string{"password": "password"}).AssertNoContent()
	client.From("/user/profile").Delete("/user/two-factor-authentication").AssertRedirect("/user/profile")

	client.AssertDatabaseHas("users", db.Values{"id": user.ID, "two_factor_secret": nil, "two_factor_confirmed_at": nil})

	client.Post("/logout", nil)
	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/").AssertAuthenticated()
}

func TestAPILoginNeedsTheSecondFactor(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	secret, _ := withTwoFactor(t, client, &user)

	client.PostJSON("/api/login", map[string]string{"email": user.Email, "password": "password"}).
		AssertInvalid("code")
	client.PostJSON("/api/login", map[string]string{"email": user.Email, "password": "password", "code": "000000"}).
		AssertInvalid("code")
	client.PostJSON("/api/login", map[string]string{
		"email": user.Email, "password": "password", "code": codeFor(t, client, secret, 0),
	}).AssertOK().AssertJSONPath("user.id", user.ID)
}

func TestWrongCodesCountAgainstTheUserOnTheWebAndTheAPI(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	secret, _ := withTwoFactor(t, client, &user)

	// Guesses through the API use up the same budget as the sign-in page.
	for range 5 {
		client.PostJSON("/api/login", map[string]string{"email": user.Email, "password": "password", "code": "000000"}).
			AssertInvalid("code")
	}

	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/two-factor-challenge")
	client.Post("/two-factor-challenge", url.Values{"code": {codeFor(t, client, secret, 0)}}).
		AssertInvalid("code").
		AssertGuest()
}

func TestAPasswordChangeEndsAWaitingSignIn(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	secret, _ := withTwoFactor(t, client, &user)

	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).AssertRedirect("/two-factor-challenge")

	hashed, err := hash.Make(client.Context(), "a-new-password-123")
	if err != nil {
		t.Fatal(err)
	}
	if err := model.Update(client.Context(), &user, db.Values{"password": hashed}); err != nil {
		t.Fatal(err)
	}

	client.Post("/two-factor-challenge", url.Values{"code": {codeFor(t, client, secret, 0)}}).
		AssertRedirect("/login").
		AssertGuest()
}
