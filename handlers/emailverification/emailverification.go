// Package emailverification asks new users to confirm their email address
// and sends them a fresh link.
package emailverification

import (
	"go.laravel.com/auth"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
)

// Show is the notice that auth.RequireVerifiedEmail sends unverified users to.
func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.HasVerifiedEmail() {
		return auth.RedirectIntendedRoute("dashboard")
	}
	head.Merge(r, head.Head{Title: "Verify your email"})

	return inertia.Render("auth/verify-email", inertia.Props{"email": user.Email})
}

// Store sends a new verification link.
func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.HasVerifiedEmail() {
		return auth.RedirectIntendedRoute("dashboard")
	}

	if err := auth.SendVerificationLink(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "status", "We've sent a new verification link to your email address.")

	return web.Back()
}
