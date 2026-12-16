package handlers

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"strconv"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/cache"
	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/support/twofactor"
)

// A login waits this long for its second factor before the user has to
// enter their password again.
const twoFactorLoginTimeout = 10 * time.Minute

// Five guesses a minute, and fifty a day so a slow guesser cannot keep going.
var twoFactorLimits = []rate.Limit{rate.PerMinute(5), rate.PerDay(50)}

type TwoFactorHandler struct{}

func NewTwoFactorHandler() *TwoFactorHandler {
	return &TwoFactorHandler{}
}

type ConfirmTwoFactorForm struct {
	Code string `json:"code"`
}

func (f *ConfirmTwoFactorForm) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Code, rule.Required, rule.Max(16)))
}

type TwoFactorChallengeForm struct {
	Code         string `json:"code"`
	RecoveryCode string `json:"recovery_code"`
}

func (f *TwoFactorChallengeForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Max(16)),
		rule.Field(&f.RecoveryCode, rule.Max(64)),
	)
}

// Enable starts setting up two-factor authentication. The user then scans
// the QR code on their profile and confirms a code, which turns it on.
func (h *TwoFactorHandler) Enable(r *web.Request) *web.Response {
	if _, err := r.Validate[ConfirmPasswordForm](); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user.HasTwoFactor() {
		return web.Back()
	}

	// The recovery codes come with Confirm, so a reload or a wrong code here
	// cannot lose them.
	if err := model.Update(r, user, db.Values{
		"two_factor_secret":         twofactor.NewSecret(),
		"two_factor_recovery_codes": nil,
		"two_factor_confirmed_at":   nil,
	}); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}

func (h *TwoFactorHandler) Confirm(r *web.Request) *web.Response {
	form, err := r.Validate[ConfirmTwoFactorForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user.TwoFactorSecret == nil || user.HasTwoFactor() {
		return web.Back()
	}

	ok, err := checkTwoFactorCode(r, user, form.Code, "")
	if err != nil {
		return web.Fail(err)
	}
	if !ok {
		return web.Invalid("code", "That code didn't match. Check the time on your phone and try again.")
	}

	codes, hashes := twofactor.NewRecoveryCodes()
	if err := model.Update(r, user, db.Values{
		"two_factor_recovery_codes": hashes,
		"two_factor_confirmed_at":   date.Now(r),
	}); err != nil {
		return web.Fail(err)
	}

	// Only hashes are stored, so this is the one time the codes can be shown.
	inertia.Flash(r, "recoveryCodes", codes)
	inertia.Flash(r, "toast", "Two-factor authentication is on.")

	return web.Back()
}

func (h *TwoFactorHandler) Disable(r *web.Request) *web.Response {
	if _, err := r.Validate[ConfirmPasswordForm](); err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, models.CurrentUser(r), db.Values{
		"two_factor_secret":         nil,
		"two_factor_recovery_codes": nil,
		"two_factor_confirmed_at":   nil,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Two-factor authentication is off.")

	return web.Back()
}

func (h *TwoFactorHandler) RegenerateRecoveryCodes(r *web.Request) *web.Response {
	if _, err := r.Validate[ConfirmPasswordForm](); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user.TwoFactorSecret == nil {
		return web.Back()
	}

	codes, hashes := twofactor.NewRecoveryCodes()
	if err := model.Update(r, user, db.Values{"two_factor_recovery_codes": hashes}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "recoveryCodes", codes)

	return web.Back()
}

func (h *TwoFactorHandler) ShowChallenge(r *web.Request) *web.Response {
	if _, err := pendingTwoFactorUser(r); err != nil {
		if !errors.Is(err, errNoPendingLogin) {
			return web.Fail(err)
		}

		return web.RedirectRoute("login")
	}

	head.Merge(r, head.Head{Title: "Two-factor authentication"})

	return inertia.Render("auth/two-factor-challenge")
}

func (h *TwoFactorHandler) Challenge(r *web.Request) *web.Response {
	form, err := r.Validate[TwoFactorChallengeForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := pendingTwoFactorUser(r)
	if err != nil {
		if !errors.Is(err, errNoPendingLogin) {
			return web.Fail(err)
		}
		inertia.Flash(r, "status", "Your sign-in timed out. Please sign in again.")

		return web.RedirectRoute("login")
	}

	field := "code"
	if form.RecoveryCode != "" {
		field = "recovery_code"
	}
	if failed := verifySecondFactor(r, user, form.Code, form.RecoveryCode, field); failed != nil {
		return failed
	}

	remember, _ := r.Session().Value[bool]("login.remember")
	r.Session().Forget(pendingLoginKeys...)

	if err := auth.Login(r, user, remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}

var pendingLoginKeys = []string{"login.id", "login.remember", "login.at", "login.password"}

// startTwoFactorLogin parks a user who passed the password check until they
// enter their second factor. They are not logged in yet.
func startTwoFactorLogin(r *web.Request, user *models.User, remember bool) *web.Response {
	r.Session().Regenerate()
	r.Session().Put("login.id", user.ID)
	r.Session().Put("login.remember", remember)
	r.Session().Put("login.at", date.Now(r).Unix())
	r.Session().Put("login.password", passwordFingerprint(user))

	return web.RedirectRoute("two-factor.login")
}

var errNoPendingLogin = errors.New("no sign-in is waiting for a second factor")

func pendingTwoFactorUser(r *web.Request) (*models.User, error) {
	id, ok := r.Session().Value[int64]("login.id")
	if !ok {
		return nil, errNoPendingLogin
	}
	at, ok := r.Session().Value[int64]("login.at")
	if !ok || date.Now(r).Sub(time.Unix(at, 0)) > twoFactorLoginTimeout {
		r.Session().Forget(pendingLoginKeys...)

		return nil, errNoPendingLogin
	}

	user, err := model.Query[models.User]().WhereEq("id", id).First(r)
	if db.IsNotFound(err) || (err == nil && !user.HasTwoFactor()) {
		return nil, errNoPendingLogin
	}
	if err != nil {
		return nil, err
	}

	// A password reset or change since the first step ends the waiting sign-in.
	fingerprint, _ := r.Session().Value[string]("login.password")
	if subtle.ConstantTimeCompare([]byte(fingerprint), []byte(passwordFingerprint(&user))) != 1 {
		r.Session().Forget(pendingLoginKeys...)

		return nil, errNoPendingLogin
	}

	return &user, nil
}

// passwordFingerprint stands for the user's current password hash, so a
// waiting sign-in can tell when the password changed under it.
func passwordFingerprint(user *models.User) string {
	sum := sha256.Sum256([]byte(user.Password))

	return hex.EncodeToString(sum[:])
}

// verifySecondFactor checks a code or recovery code for a user who already
// passed the password check, and returns nil when it is valid. Every attempt
// counts against the user, whichever browser, IP address or endpoint it
// comes from, so the web and API sign-ins share one budget of guesses.
func verifySecondFactor(r *web.Request, user *models.User, code, recoveryCode, field string) *web.Response {
	key := "two-factor:" + user.AuthIdentifier()
	if _, err := rate.Attempt(r, key, twoFactorLimits[0], twoFactorLimits[1:]...); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On(field, "Too many attempts. Please try again later."))
		}

		return web.Fail(err)
	}

	ok, err := checkTwoFactorCode(r, user, code, recoveryCode)
	if err != nil {
		return web.Fail(err)
	}
	if !ok {
		if recoveryCode != "" {
			return web.Invalid(field, "That recovery code is not valid.")
		}

		return web.Invalid(field, "That code is not valid.")
	}

	_ = rate.Clear(r, key)

	return nil
}

// checkTwoFactorCode accepts either a code from the authenticator app or one
// unused recovery code. Each app code works once, and each recovery code is
// removed when it is used.
func checkTwoFactorCode(r *web.Request, user *models.User, code, recoveryCode string) (bool, error) {
	if user.TwoFactorSecret == nil {
		return false, nil
	}

	if code != "" {
		step, ok := twofactor.Verify(user.TwoFactorSecret.Value, code, date.Now(r))
		if !ok {
			return false, nil
		}

		// Remember the step, so a code someone watched being typed can't be
		// used again while it is still valid.
		return cache.Add(r, "two-factor:used:"+user.AuthIdentifier()+":"+strconv.FormatInt(step, 10), true, 2*time.Minute)
	}

	if recoveryCode == "" {
		return false, nil
	}

	// Read, remove and write back under a lock, so two sign-ins at once
	// can't each put back the code the other one used.
	used := false
	err := cache.Lock("two-factor:recovery:"+user.AuthIdentifier(), 10*time.Second).BlockRun(r, 5*time.Second, func(ctx context.Context) error {
		fresh, err := model.Query[models.User]().WhereEq("id", user.ID).First(ctx)
		if err != nil || fresh.TwoFactorRecoveryCodes == nil {
			return err
		}
		rest, ok := twofactor.UseRecoveryCode(fresh.TwoFactorRecoveryCodes.Value, recoveryCode)
		if !ok {
			return nil
		}
		used = true

		return model.Update(ctx, user, db.Values{"two_factor_recovery_codes": rest})
	})

	return used, err
}

// twoFactorSetup is what the profile page needs while the user scans the QR
// code: the image, and the secret to type in by hand.
func twoFactorSetup(r *web.Request, user *models.User) (inertia.Props, error) {
	if user.TwoFactorSecret == nil || user.HasTwoFactor() {
		return nil, nil
	}

	secret := user.TwoFactorSecret.Value
	qr, err := twofactor.QRCode(twofactor.URL(config.From(r).App.Name, user.Email, secret))
	if err != nil {
		return nil, err
	}

	return inertia.Props{"qrCode": qr, "secret": secret}, nil
}
