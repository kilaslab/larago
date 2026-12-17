package passwordresetlinks

import (
	"go.laravel.com/auth"
	"go.laravel.com/head"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type ForgotPasswordForm struct {
	Email string `json:"email" transform:"lowercase"`
}

func (f *ForgotPasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
	)
}

func Create(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Forgot password"})

	return inertia.Render("auth/forgot-password") // @lgs-swap views: return web.View("auth.forgot-password", nil)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ForgotPasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.SendResetLink[models.User](r, form.Email); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "If that email has an account, we've sent it a reset link.") // @lgs-swap views: r.Session().Flash("status", "If that email has an account, we've sent it a reset link.")

	return web.Back()
}
