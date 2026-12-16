package handlers

import (
	"context"
	"crypto/rand"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// PasswordHandler changes the signed-in user's password.
type PasswordHandler struct{}

func NewPasswordHandler() *PasswordHandler {
	return &PasswordHandler{}
}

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

// ConfirmPasswordForm guards actions that need the user's current password,
// such as logging out other devices or deleting the account.
type ConfirmPasswordForm struct {
	Password string `json:"password"`
}

func (f *ConfirmPasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Required, auth.CurrentPassword),
	)
}

func (h *PasswordHandler) Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdatePasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	// UpdatePassword keeps this browser signed in and ends every other
	// session and "remember me" cookie.
	if err := auth.UpdatePassword(r, form.Password); err != nil {
		return web.Fail(err)
	}
	if err := rotateRememberToken(r); err != nil {
		return web.Fail(err)
	}
	if err := revokeAPITokens(r, models.CurrentUser(r).ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Password updated. Your other browser sessions have been logged out.")

	return web.Back()
}

// rotateRememberToken gives the signed-in user a new remember token, so no
// "remember me" cookie issued before now can sign anyone in again, then signs
// this browser in afresh: a new session ID and, if it was remembered, a new
// cookie.
func rotateRememberToken(r *web.Request) error {
	user := models.CurrentUser(r)
	if err := model.Update(r, user, db.Values{"remember_token": rand.Text() + rand.Text()}); err != nil {
		return err
	}
	_, err := r.Cookie("remember_web")

	return auth.Login(r, user, err == nil)
}

// revokeAPITokens deletes every API token of the user, for the actions that
// promise to sign them out everywhere.
func revokeAPITokens(ctx context.Context, userID int64) error {
	_, err := db.Table("personal_access_tokens").WhereEq("user_id", userID).Delete(ctx)

	return err
}
