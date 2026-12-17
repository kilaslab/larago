package registrations

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/head"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type RegisterForm struct {
	Name     string `json:"name"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
	Terms    bool   `json:"terms"` // @lgs terms
}

func (f *RegisterForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password, rule.Confirmed),
		rule.Field(&f.Terms, rule.Accepted.Message("Accept the Terms of Service and Privacy Policy.")), // @lgs terms
	)
}

func Create(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Create account"})

	return inertia.Render("auth/register") // @lgs-swap views: return web.View("auth.register", nil)
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[RegisterForm]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	user := models.User{
		Name:     strings.TrimSpace(form.Name),
		Email:    form.Email,
		Password: hashed,
	}

	// @lgs-if dashboard
	if defaultLevel, err := model.Query[models.UserAccessLevel]().Where("slug", "=", "user").First(r); err == nil {
		user.UserAccessLevelID = &defaultLevel.ID
	}
	// @lgs-end

	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	if err := auth.Login(r, &user, false); err != nil {
		return web.Fail(err)
	}

	// @lgs-if verification
	// The account exists now, so a mail failure must not look like a failed
	// sign-up. The next page lets the user ask for a new link.
	if err := auth.SendVerificationLink(r, &user); err != nil {
		r.Report(err)
	}
	// @lgs-end

	inertia.Flash(r, "toast", "Welcome! Your account has been created.") // @lgs-swap views: r.Session().Flash("toast", "Welcome! Your account has been created.")

	return web.RedirectRoute("dashboard")
}
