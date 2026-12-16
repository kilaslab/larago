package recoverycodes

import (
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
	"app/support/twofactor"
)

// Store replaces the user's recovery codes with new ones.
func Store(r *web.Request) *web.Response {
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
