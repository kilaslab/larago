package sessions

import (
	"go.laravel.com/auth"
	"go.laravel.com/head"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/support/twofactor" // @lgs two-factor
)

type LoginForm struct {
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Remember bool   `json:"remember"`
}

func (f *LoginForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
	)
}

func Create(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Sign in"})

	return inertia.Render("auth/login") // @lgs-swap views: return web.View("auth.login", nil)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[LoginForm]()
	if err != nil {
		return web.Fail(err)
	}

	// Validate also allows five attempts per minute per email and network.
	user, err := auth.Validate[models.User](r, form.Email, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		return web.Invalid("credentials", "Invalid email or password.")
	}

	// @lgs-if two-factor
	if user.HasTwoFactor() {
		return twofactor.StartLogin(r, user, form.Remember)
	}
	// @lgs-end

	if err := auth.Login(r, user, form.Remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}

func Destroy(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r) // @lgs !views

	return web.Redirect("/")
}
