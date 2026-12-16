package handlers

import (
	"errors"

	"go.laravel.com/auth"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/models"
)

// EmailVerificationHandler asks new users to confirm their email address,
// sends them a fresh link and checks the link when they open it.
type EmailVerificationHandler struct{}

func NewEmailVerificationHandler() *EmailVerificationHandler {
	return &EmailVerificationHandler{}
}

// Show is the notice that auth.RequireVerifiedEmail sends unverified users to.
func (h *EmailVerificationHandler) Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.HasVerifiedEmail() {
		return auth.RedirectIntendedRoute("dashboard")
	}
	head.Merge(r, head.Head{Title: "Verify your email"})

	return inertia.Render("auth/verify-email", inertia.Props{"email": user.Email})
}

// Store sends a new verification link.
func (h *EmailVerificationHandler) Store(r *web.Request) *web.Response {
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

// Verify checks the signed link from the email and marks the address verified.
func (h *EmailVerificationHandler) Verify(r *web.Request) *web.Response {
	_, err := auth.VerifyEmail[models.User](r)
	switch {
	case errors.Is(err, urls.ErrExpired), errors.Is(err, urls.ErrInvalidSignature), errors.Is(err, auth.ErrInvalidVerificationLink):
		inertia.Flash(r, "status", "That verification link has expired or is invalid. Please request a new one.")

		return web.RedirectRoute("verification.notice")
	case err != nil:
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Your email address is verified.")

	return auth.RedirectIntendedRoute("dashboard")
}
