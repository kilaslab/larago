package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers"
	"app/models"   // @lgs dashboard
	"app/usecases" // @lgs dashboard
)

func Web(route *routing.Router, cfg *config.Config) {
	authHandler := handlers.NewAuthHandler()
	dashboardHandler := handlers.NewDashboardHandler()
	profileHandler := handlers.NewProfileHandler()
	profilePhotoHandler := handlers.NewProfilePhotoHandler()
	passwordHandler := handlers.NewPasswordHandler()
	passwordConfirmationHandler := handlers.NewPasswordConfirmationHandler()
	browserSessionHandler := handlers.NewBrowserSessionHandler()
	accountHandler := handlers.NewAccountHandler()
	emailVerificationHandler := handlers.NewEmailVerificationHandler()                                 // @lgs verification
	twoFactorHandler := handlers.NewTwoFactorHandler()                                                 // @lgs two-factor
	apiTokenHandler := handlers.NewAPITokenHandler()                                                   // @lgs api-tokens
	termsHandler := handlers.NewTermsOfServiceHandler()                                                // @lgs terms
	policyHandler := handlers.NewPrivacyPolicyHandler()                                                // @lgs terms
	userHandler := handlers.NewUserHandler(usecases.DefaultUserUsecase())                              // @lgs dashboard
	sidebarMenuHandler := handlers.NewSidebarMenuHandler(usecases.DefaultSidebarMenuUsecase())         // @lgs dashboard
	userAccessLevelHandler := handlers.NewUserAccessLevelHandler(usecases.DefaultSidebarMenuUsecase()) // @lgs dashboard

	// Guests are counted by IP address and signed-in users by ID, each
	// bucket on its own, so one form can't use up another's attempts.
	throttle := func(perMinute int, bucket string) web.Middleware {
		return middleware.ThrottlePerMinute(perMinute).WithBucket(bucket)
	}

	// @lgs-if terms
	route.Get("/terms-of-service", termsHandler.Show).Name("terms.show")
	route.Get("/privacy-policy", policyHandler.Show).Name("policy.show")
	// @lgs-end

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", authHandler.ShowLogin).Name("login")
		route.Post("/login", authHandler.Login).Middleware(throttle(20, "login"))
		route.Get("/register", authHandler.ShowRegister).Name("register")
		route.Post("/register", authHandler.Register).Middleware(throttle(10, "register"))
		route.Get("/forgot-password", authHandler.ShowForgotPassword).Name("password.request")
		route.Post("/forgot-password", authHandler.SendResetLink).Name("password.email").Middleware(throttle(6, "password-email"))
		route.Get("/reset-password/{token}", authHandler.ShowResetPassword).Name("password.reset")
		route.Post("/reset-password", authHandler.ResetPassword).Name("password.update").Middleware(throttle(6, "password-reset"))

		// @lgs-if two-factor
		route.Get("/two-factor-challenge", twoFactorHandler.ShowChallenge).Name("two-factor.login")
		route.Post("/two-factor-challenge", twoFactorHandler.Challenge).Middleware(throttle(10, "two-factor-challenge"))
		// @lgs-end
	})

	// Account pages need only a login.
	// @lgs-if verification
	// They stay open to users who haven't verified their email yet, so they
	// can fix a mistyped address or delete the account.
	// @lgs-end
	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", authHandler.Logout).Name("logout")
		route.Redirect("/change-password", "/user/profile")
		route.Get("/user/profile", profileHandler.Show).Name("profile.show")
		route.Get("/user/confirmed-password-status", passwordConfirmationHandler.Show).Name("password.confirmation")
		route.Put("/user/profile-information", profileHandler.Update).Name("user-profile-information.update")
		route.Post("/user/profile-photo", profilePhotoHandler.Update).Name("profile-photo.update").Middleware(throttle(10, "profile-photo"))
		route.Delete("/user/profile-photo", profilePhotoHandler.Destroy).Name("profile-photo.destroy")

		// Each of these checks the current password, so they share one
		// small bucket against guessing it from a stolen session.
		route.Put("/user/password", passwordHandler.Update).Name("user-password.update").Middleware(throttle(6, "password-confirm"))
		route.Post("/user/confirm-password", passwordConfirmationHandler.Store).Name("password.confirm").Middleware(throttle(6, "password-confirm"))
		route.Delete("/user/other-browser-sessions", browserSessionHandler.Destroy).Name("other-browser-sessions.destroy").Middleware(throttle(6, "password-confirm"))
		route.Delete("/user", accountHandler.Destroy).Name("current-user.destroy").Middleware(throttle(6, "password-confirm"))

		// @lgs-if two-factor
		route.Delete("/user/two-factor-authentication", twoFactorHandler.Disable).Name("two-factor.disable").Middleware(handlers.RequireConfirmedPassword)
		route.Post("/user/two-factor-recovery-codes", twoFactorHandler.RegenerateRecoveryCodes).Name("two-factor.recovery-codes").Middleware(handlers.RequireConfirmedPassword)
		// @lgs-end

		// @lgs-if verification
		route.Get("/email/verify", emailVerificationHandler.Show).Name("verification.notice")
		route.Post("/email/verification-notification", emailVerificationHandler.Store).Name("verification.send").Middleware(throttle(6, "verification-resend"))
		route.Get("/email/verify/{id}/{hash}", emailVerificationHandler.Verify).Name("verification.verify").Middleware(throttle(6, "verification-verify"))
		// @lgs-end
	})

	app := []web.Middleware{auth.Authenticate{}}
	app = append(app, auth.RequireVerifiedEmail{}) // @lgs verification

	route.Middleware(app...).Group(func(route *routing.Router) {
		route.Get("/", func(*web.Request) *web.Response {
			return web.RedirectRoute("dashboard")
		})
		route.Get("/dashboard", dashboardHandler.Show).Name("dashboard")

		// @lgs-if two-factor
		// Turning two-factor on needs a verified address, so whoever signed up
		// with someone else's email cannot lock the real owner out.
		route.Post("/user/two-factor-authentication", twoFactorHandler.Enable).Name("two-factor.enable").Middleware(handlers.RequireConfirmedPassword)
		route.Post("/user/confirmed-two-factor-authentication", twoFactorHandler.Confirm).Name("two-factor.confirm").Middleware(throttle(6, "password-confirm"))
		// @lgs-end

		// @lgs-if api-tokens
		route.Get("/user/api-tokens", apiTokenHandler.Index).Name("api-tokens.index")
		route.Post("/user/api-tokens", apiTokenHandler.Store).Name("api-tokens.store").Middleware(throttle(20, "api-tokens"))
		route.Put("/user/api-tokens/{token}", apiTokenHandler.Update).Name("api-tokens.update")
		route.Delete("/user/api-tokens/{token}", apiTokenHandler.Destroy).Name("api-tokens.destroy")
		// @lgs-end

		// @lgs-if dashboard
		route.Middleware(requireAdmin).Group(func(route *routing.Router) {
			route.Resource("users", routing.Resource{
				Index:   userHandler.Index,
				Create:  userHandler.Create,
				Store:   userHandler.Store,
				Show:    userHandler.Show,
				Edit:    userHandler.Edit,
				Update:  userHandler.Update,
				Destroy: userHandler.Destroy,
			})

			route.Resource("user-access-levels", routing.Resource{
				Index:   userAccessLevelHandler.Index,
				Create:  userAccessLevelHandler.Create,
				Store:   userAccessLevelHandler.Store,
				Edit:    userAccessLevelHandler.Edit,
				Update:  userAccessLevelHandler.Update,
				Destroy: userAccessLevelHandler.Destroy,
			})
			route.Post("/sidebar-menus/reorder", sidebarMenuHandler.Reorder).Name("sidebar-menus.reorder")
			route.Resource("sidebar-menus", routing.Resource{
				Index:   sidebarMenuHandler.Index,
				Create:  sidebarMenuHandler.Create,
				Store:   sidebarMenuHandler.Store,
				Edit:    sidebarMenuHandler.Edit,
				Update:  sidebarMenuHandler.Update,
				Destroy: sidebarMenuHandler.Destroy,
			})
		})
		// @lgs-end
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}

// @lgs-if dashboard

// requireAdmin keeps the admin screens to users whose access level is
// models.AdminLevel or higher. The sidebar only hides their links.
var requireAdmin = web.MiddlewareFunc(func(r *web.Request, next web.Next) *web.Response {
	admin, err := models.CurrentUser(r).IsAdmin(r)
	if err != nil {
		return web.Fail(err)
	}
	if !admin {
		return web.Abort(http.StatusForbidden)
	}

	return next(r)
})

// @lgs-end
