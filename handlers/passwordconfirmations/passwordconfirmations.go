// Package passwordconfirmations confirms the signed-in user's password for
// the actions behind Required.
package passwordconfirmations

import (
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

// One password confirmation covers the sensitive actions for this long, as
// in Jetstream.
const timeout = 3 * time.Hour

const confirmedAtKey = "auth.password_confirmed_at"

type ConfirmPasswordForm struct {
	Password string `json:"password"`
}

func (f *ConfirmPasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Required, auth.CurrentPassword),
	)
}

// Show tells the page whether the user still has a recent confirmation, so
// it asks for the password only when it must.
func Show(r *web.Request) *web.Response {
	return web.JSON(map[string]bool{"confirmed": recentlyConfirmed(r)})
}

func Store(r *web.Request) *web.Response {
	if _, err := r.Validate[ConfirmPasswordForm](); err != nil {
		return web.Fail(err)
	}

	r.Session().Put(confirmedAtKey, date.Now(r).Unix())

	if r.ExpectsJSON() {
		return web.NoContent()
	}

	return web.Back()
}

// Required lets a request through only when the user confirmed their
// password in the last timeout.
var Required = web.MiddlewareFunc(func(r *web.Request, next web.Next) *web.Response {
	if !recentlyConfirmed(r) {
		return web.Invalid("password", "Confirm your password to continue.")
	}

	return next(r)
})

func recentlyConfirmed(r *web.Request) bool {
	at, ok := r.Session().Value[int64](confirmedAtKey)

	return ok && date.Now(r).Sub(time.Unix(at, 0)) < timeout
}
