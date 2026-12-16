package twofactorchallenges

import (
	"errors"

	"go.laravel.com/auth"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/support/twofactor"
)

type TwoFactorChallengeForm struct {
	Code         string `json:"code"`
	RecoveryCode string `json:"recovery_code"`
}

func (f *TwoFactorChallengeForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Code, rule.Max(16)),
		rule.Field(&f.RecoveryCode, rule.Max(64)),
	)
}

func Create(r *web.Request) *web.Response {
	if _, err := twofactor.PendingUser(r); err != nil {
		if !errors.Is(err, twofactor.ErrNoPendingLogin) {
			return web.Fail(err)
		}

		return web.RedirectRoute("login")
	}

	head.Merge(r, head.Head{Title: "Two-factor authentication"})

	return inertia.Render("auth/two-factor-challenge")
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[TwoFactorChallengeForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := twofactor.PendingUser(r)
	if err != nil {
		if !errors.Is(err, twofactor.ErrNoPendingLogin) {
			return web.Fail(err)
		}
		inertia.Flash(r, "status", "Your sign-in timed out. Please sign in again.")

		return web.RedirectRoute("login")
	}

	field := "code"
	if form.RecoveryCode != "" {
		field = "recovery_code"
	}
	if failed := twofactor.VerifySecondFactor(r, user, form.Code, form.RecoveryCode, field); failed != nil {
		return failed
	}

	remember := twofactor.EndPendingLogin(r)

	if err := auth.Login(r, user, remember); err != nil {
		return web.Fail(err)
	}

	return auth.RedirectIntendedRoute("dashboard")
}
