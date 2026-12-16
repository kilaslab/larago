package twofactor

import (
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/support/twofactor"
)

// Store starts setting up two-factor authentication. The user then scans
// the QR code on their profile and confirms a code, which turns it on.
func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.HasTwoFactor() {
		return web.Back()
	}

	// The recovery codes come with the confirmation, so a reload or a wrong
	// code here cannot lose them.
	if err := model.Update(r, user, db.Values{
		"two_factor_secret":         twofactor.NewSecret(),
		"two_factor_recovery_codes": nil,
		"two_factor_confirmed_at":   nil,
	}); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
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
