package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/apiregistrations"
	"app/handlers/apisessions"
	"app/handlers/currentuser"
	"app/support/apitokens"
)

// API routes are served under /api and authenticate with bearer tokens.
func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", version)
	route.Post("/register", apiregistrations.Store).Middleware(middleware.ThrottlePerMinute(10).WithBucket("api-register"))
	route.Post("/login", apisessions.Store).Middleware(middleware.ThrottlePerMinute(20).WithBucket("api-login"))

	route.Middleware(auth.Via(apitokens.User)).Group(func(route *routing.Router) {
		route.Get("/user", currentuser.Show).Middleware(apitokens.Require("read"))
		route.Post("/logout", apisessions.Destroy)
	})
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
