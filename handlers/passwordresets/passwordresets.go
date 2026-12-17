package passwordresets

import (
	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/head"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type ResetPasswordForm struct {
	Token    string `json:"token"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
}

func (f *ResetPasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Token, rule.Required),
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
	)
}

func Create(r *web.Request) *web.Response {
	token := r.PathValue("token")
	email := r.URL.Query().Get("email")

	user, err := auth.ValidateResetToken[models.User](r, email, token)
	if err != nil {
		return web.Fail(err)
	}

	title := "Reset password"
	if user == nil {
		title = "Reset link expired"
	}
	head.Merge(r, head.Head{Title: title})

	return inertia.Render("auth/reset-password", inertia.Props{ // @lgs-swap views: return web.View("auth.reset-password", map[string]any{
		"token": token,
		"email": email,
		"valid": user != nil,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ResetPasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := auth.ResetPassword[models.User](r, form.Email, form.Token, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	// The new password already ends every session; clearing the remember
	// token also ends every "remember me" cookie, whatever key signed it.
	if err := model.Update(r, user, db.Values{"remember_token": nil}); err != nil {
		return web.Fail(err)
	}
	// Someone who reset the password may be locking an intruder out, so API
	// tokens go too.
	if err := actions.RevokeAPITokens(r, user.ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Your password has been reset. You can now sign in.") // @lgs-swap views: r.Session().Flash("status", "Your password has been reset. You can now sign in.")

	return web.RedirectRoute("login")
}
