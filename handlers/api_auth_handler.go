package handlers

import (
	"errors"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/handlers/apitokens"
	"app/models"
)

// APIAuthHandler issues and revokes bearer tokens for API clients.
type APIAuthHandler struct{}

func NewAPIAuthHandler() *APIAuthHandler {
	return &APIAuthHandler{}
}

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
		rule.Field(&f.Terms, rule.Accepted.Message(termsMessage)), // @lgs terms
	)
}

type APILoginForm struct {
	Email        string `json:"email" transform:"lowercase"`
	Password     string `json:"password"`
	DeviceName   string `json:"device_name"`
	Code         string `json:"code"`          // @lgs two-factor
	RecoveryCode string `json:"recovery_code"` // @lgs two-factor
}

func (f *APILoginForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required),
		rule.Field(&f.DeviceName, rule.Max(255)),
		rule.Field(&f.Code, rule.Max(16)),         // @lgs two-factor
		rule.Field(&f.RecoveryCode, rule.Max(64)), // @lgs two-factor
	)
}

type tokenResponse struct {
	Token string       `json:"token"`
	User  *models.User `json:"user"`
}

func deviceName(name string) string {
	if name = strings.TrimSpace(name); name != "" {
		return name
	}

	return "api"
}

// Register creates an account and returns its first token.
func (h *APIAuthHandler) Register(r *web.Request) *web.Response {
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

// Login checks the credentials and returns a new token.
func (h *APIAuthHandler) Login(r *web.Request) *web.Response {
	form, err := r.Validate[APILoginForm]()
	if err != nil {
		return web.Fail(err)
	}

	limit := rate.PerMinute(5)
	key := "api-login:" + form.Email + "|" + r.IP()
	if _, err := rate.Check(r, key, limit); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On("email", "Too many login attempts. Please try again later."))
		}

		return web.Fail(err)
	}

	user, err := auth.Validate[models.User](r, form.Email, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		_ = rate.Hit(r, key, limit)

		return web.Invalid("email", "Invalid email or password.")
	}

	// @lgs-if two-factor
	// A password alone must not get round two-factor authentication.
	if user.HasTwoFactor() {
		if form.Code == "" && form.RecoveryCode == "" {
			return web.Invalid("code", "Enter the code from your authenticator app.")
		}
		if failed := verifySecondFactor(r, user, form.Code, form.RecoveryCode, "code"); failed != nil {
			return failed
		}
	}
	// @lgs-end
	_ = rate.Clear(r, key)

	token, err := apitokens.Issue(r, user, deviceName(form.DeviceName), models.AllAbilities)
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(tokenResponse{Token: token, User: user})
}

// Me returns the authenticated user.
func (h *APIAuthHandler) Me(r *web.Request) *web.Response {
	return web.JSON(models.CurrentUser(r))
}

// Logout revokes the token the request was sent with.
func (h *APIAuthHandler) Logout(r *web.Request) *web.Response {
	token, err := apitokens.Current(r)
	if err != nil {
		return web.Fail(err)
	}
	if token != nil {
		if err := model.Delete(r, token); err != nil {
			return web.Fail(err)
		}
	}

	return web.NoContent()
}
