package handlers

import (
	"errors"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/rate"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type AuthHandler struct{}

func NewAuthHandler() *AuthHandler {
	return &AuthHandler{}
}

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
		rule.Field(&f.Terms, rule.Accepted.Message(termsMessage)), // @lgs terms
	)
}

// @lgs-if terms
const termsMessage = "Accept the Terms of Service and Privacy Policy."

// @lgs-end

type ForgotPasswordForm struct {
	Email string `json:"email" transform:"lowercase"`
}

func (f *ForgotPasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
	)
}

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

func (h *AuthHandler) ShowLogin(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Sign in"})

	return inertia.Render("auth/login")
}

func (h *AuthHandler) Login(r *web.Request) *web.Response {
	form, err := r.Validate[LoginForm]()
	if err != nil {
		return web.Fail(err)
	}

	limit := rate.PerMinute(5)
	key := "login:" + strings.ToLower(form.Email) + "|" + r.IP()

	if _, err := rate.Check(r, key, limit); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On("credentials", "Too many login attempts. Please try again later."))
		}

		return web.Fail(err)
	}

	user, err := auth.Validate[models.User](r, form.Email, form.Password)
	if err != nil {
		return web.Fail(err)
	}
	if user == nil {
		_ = rate.Hit(r, key, limit)

		return web.Invalid("credentials", "Invalid email or password.")
	}

	_ = rate.Clear(r, key)

	// @lgs-if two-factor
	if user.HasTwoFactor() {
		return startTwoFactorLogin(r, user, form.Remember)
	}
	// @lgs-end

	if err := auth.Login(r, user, form.Remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}

func (h *AuthHandler) ShowRegister(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Create account"})

	return inertia.Render("auth/register")
}

func (h *AuthHandler) Register(r *web.Request) *web.Response {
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

	inertia.Flash(r, "toast", "Welcome! Your account has been created.")

	return web.RedirectRoute("dashboard")
}

func (h *AuthHandler) Logout(r *web.Request) *web.Response {
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)

	return web.Redirect("/")
}

func (h *AuthHandler) ShowForgotPassword(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Forgot password"})

	return inertia.Render("auth/forgot-password")
}

func (h *AuthHandler) SendResetLink(r *web.Request) *web.Response {
	form, err := r.Validate[ForgotPasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.SendResetLink[models.User](r, form.Email); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "If that email has an account, we've sent it a reset link.")

	return web.Back()
}

func (h *AuthHandler) ShowResetPassword(r *web.Request) *web.Response {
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

	return inertia.Render("auth/reset-password", inertia.Props{
		"token": token,
		"email": email,
		"valid": user != nil,
	})
}

func (h *AuthHandler) ResetPassword(r *web.Request) *web.Response {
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
	if err := revokeAPITokens(r, user.ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "Your password has been reset. You can now sign in.")

	return web.RedirectRoute("login")
}
