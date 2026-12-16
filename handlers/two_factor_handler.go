package handlers

import (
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

var twoFactorLimit = rate.PerMinute(5)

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

	codes, hashes := twofactor.NewRecoveryCodes()
	if err := model.Update(r, user, db.Values{
		"two_factor_secret":         twofactor.NewSecret(),
		"two_factor_recovery_codes": hashes,
		"two_factor_confirmed_at":   nil,
	}); err != nil {
		return web.Fail(err)
	}

	// Only hashes are stored, so this is the one time the codes can be shown.
	inertia.Flash(r, "recoveryCodes", codes)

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

	if err := model.Update(r, user, db.Values{"two_factor_confirmed_at": date.Now(r)}); err != nil {
		return web.Fail(err)
	}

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
		return web.RedirectRoute("login")
	}

	head.Merge(r, head.Head{Title: "Two-factor authentication"})

	return inertia.Render("Auth/TwoFactorChallenge")
}

func (h *TwoFactorHandler) Challenge(r *web.Request) *web.Response {
	form, err := r.Validate[TwoFactorChallengeForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := pendingTwoFactorUser(r)
	if err != nil {
		inertia.Flash(r, "status", "Your sign-in timed out. Please sign in again.")

		return web.RedirectRoute("login")
	}

	key := "two-factor:" + user.AuthIdentifier()
	if _, err := rate.Check(r, key, twoFactorLimit); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On("code", "Too many attempts. Please try again later."))
		}

		return web.Fail(err)
	}

	ok, err := checkTwoFactorCode(r, user, form.Code, form.RecoveryCode)
	if err != nil {
		return web.Fail(err)
	}
	if !ok {
		_ = rate.Hit(r, key, twoFactorLimit)
		if form.RecoveryCode != "" {
			return web.Invalid("recovery_code", "That recovery code is not valid.")
		}

		return web.Invalid("code", "That code is not valid.")
	}

	remember, _ := r.Session().Value[bool]("login.remember")
	r.Session().Forget("login.id", "login.remember", "login.at")

	if err := auth.Login(r, user, remember); err != nil {
		return web.Fail(err)
	}

	_ = rate.Clear(r, key)

	return auth.RedirectIntendedRoute("dashboard")
}

// startTwoFactorLogin parks a user who passed the password check until they
// enter their second factor. They are not logged in yet.
func startTwoFactorLogin(r *web.Request, user *models.User, remember bool) *web.Response {
	r.Session().Regenerate()
	r.Session().Put("login.id", user.ID)
	r.Session().Put("login.remember", remember)
	r.Session().Put("login.at", date.Now(r).Unix())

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
		r.Session().Forget("login.id", "login.remember", "login.at")

		return nil, errNoPendingLogin
	}

	user, err := model.Query[models.User]().WhereEq("id", id).First(r)
	if err != nil || !user.HasTwoFactor() {
		return nil, errNoPendingLogin
	}

	return &user, nil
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

	if recoveryCode == "" || user.TwoFactorRecoveryCodes == nil {
		return false, nil
	}

	rest, ok := twofactor.UseRecoveryCode(user.TwoFactorRecoveryCodes.Value, recoveryCode)
	if !ok {
		return false, nil
	}
	first, err := cache.Add(r, "two-factor:recovery:"+user.AuthIdentifier()+":"+twofactor.HashRecoveryCode(recoveryCode), true, time.Hour)
	if err != nil || !first {
		return false, err
	}

	return true, model.Update(r, user, db.Values{"two_factor_recovery_codes": rest})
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
