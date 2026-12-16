package confirmedtwofactor

import (
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/support/twofactor"
)

type ConfirmTwoFactorForm struct {
	Code string `json:"code"`
}

func (f *ConfirmTwoFactorForm) Rules() validation.Rules {
	return validation.For(f, rule.Field(&f.Code, rule.Required, rule.Max(16)))
}

// Store turns two-factor authentication on once the user enters a code from
// the app they just set up.
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ConfirmTwoFactorForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	if user.TwoFactorSecret == nil || user.HasTwoFactor() {
		return web.Back()
	}

	ok, err := twofactor.CheckCode(r, user, form.Code, "")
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
