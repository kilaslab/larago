package apiregistrations

import (
	"strings"

	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/support/apitokens"
)

type APIRegisterForm struct {
	Name       string `json:"name"`
	Email      string `json:"email" transform:"lowercase"`
	Password   string `json:"password"`
	DeviceName string `json:"device_name"`
	Terms      bool   `json:"terms"` // @lgs terms
}

func (f *APIRegisterForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Min(8), hash.Password),
		rule.Field(&f.DeviceName, rule.Max(255)),
		rule.Field(&f.Terms, rule.Accepted.Message("Accept the Terms of Service and Privacy Policy.")), // @lgs terms
	)
}

type tokenResponse struct {
	Token string       `json:"token"`
	User  *models.User `json:"user"`
}

// Store creates an account and returns its first token.
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[APIRegisterForm]()
	if err != nil {
		return web.Fail(err)
	}

	hashed, err := hash.Make(r, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	user := models.User{Name: strings.TrimSpace(form.Name), Email: form.Email, Password: hashed}
	if err := model.Create(r, &user); err != nil {
		return web.Fail(err)
	}

	token, err := apitokens.Issue(r, &user, deviceName(form.DeviceName), models.AllAbilities)
	if err != nil {
		return web.Fail(err)
	}

	return web.Created(tokenResponse{Token: token, User: &user})
}

func deviceName(name string) string {
	if name = strings.TrimSpace(name); name != "" {
		return name
	}

	return "api"
}
