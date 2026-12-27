package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/account"
	"app/handlers/apitokens" // @lgs api-tokens
	"app/handlers/assistant" // @lgs ai
	"app/handlers/browsersessions"
	"app/handlers/confirmedtwofactor" // @lgs two-factor
	"app/handlers/dashboard"
	"app/handlers/emailverification" // @lgs verification
	"app/handlers/passwordconfirmations"
	"app/handlers/passwordresetlinks"
	"app/handlers/passwordresets"
	"app/handlers/passwords"
	"app/handlers/privacypolicy" // @lgs terms
	"app/handlers/profile"
	"app/handlers/profilephotos"
	"app/handlers/recoverycodes" // @lgs two-factor
	"app/handlers/registrations"
	"app/handlers/sessions"
	"app/handlers/sidebarmenuorder"    // @lgs dashboard
	"app/handlers/sidebarmenus"        // @lgs dashboard
	"app/handlers/terms"               // @lgs terms
	"app/handlers/twofactor"           // @lgs two-factor
	"app/handlers/twofactorchallenges" // @lgs two-factor
	"app/handlers/useraccesslevels"    // @lgs dashboard
	"app/handlers/users"               // @lgs dashboard
	"app/handlers/verifiedemails"      // @lgs verification
	"app/models"                       // @lgs dashboard
)

func Web(route *routing.Router, cfg *config.Config) {
	// Guests are counted by IP address and signed-in users by ID, each
	// bucket on its own, so one form can't use up another's attempts.
	throttle := func(perMinute int, bucket string) web.Middleware {
		return middleware.ThrottlePerMinute(perMinute).WithBucket(bucket)
	}

	// @lgs-if terms
	route.Get("/terms-of-service", terms.Show).Name("terms.show")
	route.Get("/privacy-policy", privacypolicy.Show).Name("policy.show")
	// @lgs-end

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store).Middleware(throttle(20, "login"))
		route.Get("/register", registrations.Create).Name("register")
		route.Post("/register", registrations.Store).Middleware(throttle(10, "register"))
		route.Get("/forgot-password", passwordresetlinks.Create).Name("password.request")
		route.Post("/forgot-password", passwordresetlinks.Store).Name("password.email").Middleware(throttle(6, "password-email"))
		route.Get("/reset-password/{token}", passwordresets.Create).Name("password.reset")
		route.Post("/reset-password", passwordresets.Store).Name("password.update").Middleware(throttle(6, "password-reset"))

		// @lgs-if two-factor
		route.Get("/two-factor-challenge", twofactorchallenges.Create).Name("two-factor.login")
		route.Post("/two-factor-challenge", twofactorchallenges.Store).Middleware(throttle(10, "two-factor-challenge"))
		// @lgs-end
	})

	// Account pages need only a login.
	// @lgs-if verification
	// They stay open to users who haven't verified their email yet, so they
	// can fix a mistyped address or delete the account.
	// @lgs-end
	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")
		route.Redirect("/change-password", "/user/profile")
		route.Get("/user/profile", profile.Show).Name("profile.show")
		route.Get("/user/confirmed-password-status", passwordconfirmations.Show).Name("password.confirmation")
		route.Put("/user/profile-information", profile.Update).Name("user-profile-information.update")
		route.Post("/user/profile-photo", profilephotos.Update).Name("profile-photo.update").Middleware(throttle(10, "profile-photo"))
		route.Delete("/user/profile-photo", profilephotos.Destroy).Name("profile-photo.destroy")

		// Each of these checks the current password, so they share one
		// small bucket against guessing it from a stolen session.
		route.Put("/user/password", passwords.Update).Name("user-password.update").Middleware(throttle(6, "password-confirm"))
		route.Post("/user/confirm-password", passwordconfirmations.Store).Name("password.confirm").Middleware(throttle(6, "password-confirm"))
		route.Delete("/user/other-browser-sessions", browsersessions.Destroy).Name("other-browser-sessions.destroy").Middleware(throttle(6, "password-confirm"))
		route.Delete("/user", account.Destroy).Name("current-user.destroy").Middleware(throttle(6, "password-confirm"))

		// @lgs-if two-factor
		route.Delete("/user/two-factor-authentication", twofactor.Destroy).Name("two-factor.disable").Middleware(passwordconfirmations.Required)
		route.Post("/user/two-factor-recovery-codes", recoverycodes.Store).Name("two-factor.recovery-codes").Middleware(passwordconfirmations.Required)
		// @lgs-end

		// @lgs-if verification
		route.Get("/email/verify", emailverification.Show).Name("verification.notice")
		route.Post("/email/verification-notification", emailverification.Store).Name("verification.send").Middleware(throttle(6, "verification-resend"))
		route.Get("/email/verify/{id}/{hash}", verifiedemails.Show).Name("verification.verify").Middleware(throttle(6, "verification-verify"))
		// @lgs-end
	})

	app := []web.Middleware{auth.Authenticate{}}
	app = append(app, auth.RequireVerifiedEmail{}) // @lgs verification

	route.Middleware(app...).Group(func(route *routing.Router) {
		route.Get("/", func(*web.Request) *web.Response {
			return web.RedirectRoute("dashboard")
		})
		route.Get("/dashboard", dashboard.Show).Name("dashboard")

		// @lgs-if two-factor
		// Turning two-factor on needs a verified address, so whoever signed up
		// with someone else's email cannot lock the real owner out.
		route.Post("/user/two-factor-authentication", twofactor.Store).Name("two-factor.enable").Middleware(passwordconfirmations.Required)
		route.Post("/user/confirmed-two-factor-authentication", confirmedtwofactor.Store).Name("two-factor.confirm").Middleware(throttle(6, "password-confirm"))
		// @lgs-end

		// @lgs-if api-tokens
		route.Get("/user/api-tokens", apitokens.Index).Name("api-tokens.index")
		route.Post("/user/api-tokens", apitokens.Store).Name("api-tokens.store").Middleware(throttle(20, "api-tokens"))
		route.Put("/user/api-tokens/{token}", apitokens.Update).Name("api-tokens.update")
		route.Delete("/user/api-tokens/{token}", apitokens.Destroy).Name("api-tokens.destroy")
		// @lgs-end

		// @lgs-if ai
		route.Get("/assistant", assistant.Index).Name("assistant.index")
		route.Post("/assistant", assistant.Store).Name("assistant.store").Middleware(throttle(20, "assistant"))
		route.Get("/assistant/{conversation}", assistant.Show).Name("assistant.show")
		route.Delete("/assistant/{conversation}", assistant.Destroy).Name("assistant.destroy")
		// @lgs-end

		// @lgs-if dashboard
		route.Middleware(requireAdmin).Group(func(route *routing.Router) {
			route.Resource("users", routing.Resource{
				Index:   users.Index,
				Create:  users.Create,
				Store:   users.Store,
				Show:    users.Show,
				Edit:    users.Edit,
				Update:  users.Update,
				Destroy: users.Destroy,
			})

			route.Resource("user-access-levels", routing.Resource{
				Index:   useraccesslevels.Index,
				Create:  useraccesslevels.Create,
				Store:   useraccesslevels.Store,
				Edit:    useraccesslevels.Edit,
				Update:  useraccesslevels.Update,
				Destroy: useraccesslevels.Destroy,
			})
			route.Post("/sidebar-menus/reorder", sidebarmenuorder.Update).Name("sidebar-menus.reorder")
			route.Resource("sidebar-menus", routing.Resource{
				Index:   sidebarmenus.Index,
				Create:  sidebarmenus.Create,
				Store:   sidebarmenus.Store,
				Edit:    sidebarmenus.Edit,
				Update:  sidebarmenus.Update,
				Destroy: sidebarmenus.Destroy,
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
