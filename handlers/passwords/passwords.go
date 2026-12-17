// Package passwords changes the signed-in user's password.
package passwords

import (
	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type UpdatePasswordForm struct {
	CurrentPassword string `json:"current_password"`
	Password        string `json:"password"`
}

func (f *UpdatePasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CurrentPassword, rule.Required, auth.CurrentPassword),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
	)
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdatePasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	// UpdatePassword keeps this browser signed in and ends every other
	// session and "remember me" cookie.
	if err := auth.UpdatePassword(r, form.Password); err != nil {
		return web.Fail(err)
	}
	if err := actions.RotateRememberToken(r); err != nil {
		return web.Fail(err)
	}
	if err := actions.RevokeAPITokens(r, models.CurrentUser(r).ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Password updated. Your other browser sessions have been logged out.") // @lgs-swap views: r.Session().Flash("toast", "Password updated. Your other browser sessions have been logged out.")

	return web.Back()
}
