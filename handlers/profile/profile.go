// Package profile shows the signed-in user's profile page and saves their
// name and email.
package profile

import (
	"strings"

	"go.laravel.com/auth" // @lgs verification
	"go.laravel.com/db"
	"go.laravel.com/head"    // @lgs !views
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/handlers/browsersessions" // @lgs !views
	"app/models"
	"app/support/twofactor" // @lgs two-factor
)

type UpdateProfileForm struct {
	Name  string `json:"name"`
	Email string `json:"email" transform:"lowercase"`
}

func (f *UpdateProfileForm) Rules(r *web.Request) (validation.Rules, error) {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]().Ignore(models.CurrentUser(r))),
	), nil
}

// @lgs-if !views
func Show(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Profile"})

	// sessions is null when the session driver can't list them.
	var sessions any
	if list, ok, err := browsersessions.List(r); err != nil {
		return web.Fail(err)
	} else if ok {
		sessions = list
	}

	props := inertia.Props{"sessions": sessions}

	// @lgs-if two-factor
	user := models.CurrentUser(r)
	setup, err := twofactor.Setup(r, user)
	if err != nil {
		return web.Fail(err)
	}
	props["twoFactor"] = inertia.Props{
		"enabled": user.HasTwoFactor(),
		"pending": setup != nil,
		"setup":   setup,
	}
	// @lgs-end

	return inertia.Render("profile/show", props)
}

// @lgs-end

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateProfileForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	values := db.Values{"name": strings.TrimSpace(form.Name), "email": form.Email}
	// @lgs-if verification
	// A new address is unverified until its owner opens the link sent to it.
	emailChanged := form.Email != user.Email
	if emailChanged {
		values["email_verified_at"] = nil
	}
	// @lgs-end

	if err := model.Update(r, user, values); err != nil {
		return web.Fail(err)
	}

	// @lgs-if verification
	if emailChanged {
		if err := auth.SendVerificationLink(r, user); err != nil {
			r.Report(err)
			inertia.Flash(r, "toast", "Profile saved. We couldn't send the verification link. Ask for a new one.") // @lgs-swap views: r.Session().Flash("toast", "Profile saved. We couldn't send the verification link. Ask for a new one.")

			return web.Back()
		}
		inertia.Flash(r, "toast", "Profile saved. We've sent a verification link to your new email address.") // @lgs-swap views: r.Session().Flash("toast", "Profile saved. We've sent a verification link to your new email address.")

		return web.Back()
	}
	// @lgs-end

	inertia.Flash(r, "toast", "Profile saved.") // @lgs-swap views: r.Session().Flash("toast", "Profile saved.")

	return web.Back()
}
