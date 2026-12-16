package handlers

import (
	"time"

	"go.laravel.com/date"
	"go.laravel.com/web"
)

// One password confirmation covers the sensitive actions for this long, as
// in Jetstream.
const passwordConfirmationTimeout = 3 * time.Hour

const passwordConfirmedAtKey = "auth.password_confirmed_at"

// PasswordConfirmationHandler confirms the signed-in user's password for the
// actions behind RequireConfirmedPassword.
type PasswordConfirmationHandler struct{}

func NewPasswordConfirmationHandler() *PasswordConfirmationHandler {
	return &PasswordConfirmationHandler{}
}

// Show tells the page whether the user still has a recent confirmation, so
// it asks for the password only when it must.
func (h *PasswordConfirmationHandler) Show(r *web.Request) *web.Response {
	return web.JSON(map[string]bool{"confirmed": passwordRecentlyConfirmed(r)})
}

func (h *PasswordConfirmationHandler) Store(r *web.Request) *web.Response {
	if _, err := r.Validate[ConfirmPasswordForm](); err != nil {
		return web.Fail(err)
	}

	r.Session().Put(passwordConfirmedAtKey, date.Now(r).Unix())

	if r.ExpectsJSON() {
		return web.NoContent()
	}

	return web.Back()
}

// RequireConfirmedPassword lets a request through only when the user
// confirmed their password in the last passwordConfirmationTimeout.
var RequireConfirmedPassword = web.MiddlewareFunc(func(r *web.Request, next web.Next) *web.Response {
	if !passwordRecentlyConfirmed(r) {
		return web.Invalid("password", "Confirm your password to continue.")
	}

	return next(r)
})

func passwordRecentlyConfirmed(r *web.Request) bool {
	at, ok := r.Session().Value[int64](passwordConfirmedAtKey)

	return ok && date.Now(r).Sub(time.Unix(at, 0)) < passwordConfirmationTimeout
}
