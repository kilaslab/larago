package routes

import (
	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers"
	"app/handlers/apitokens"
)

// API routes are served under /api and authenticate with bearer tokens.
func API(route *routing.Router, cfg *config.Config) {
	authHandler := handlers.NewAPIAuthHandler()

	route.Get("/version", version)
	route.Post("/register", authHandler.Register).Middleware(middleware.ThrottlePerMinute(10).WithBucket("api-register"))
	route.Post("/login", authHandler.Login).Middleware(middleware.ThrottlePerMinute(20).WithBucket("api-login"))

	route.Middleware(auth.Via(apitokens.User)).Group(func(route *routing.Router) {
		route.Get("/user", authHandler.Me).Middleware(apitokens.Require("read"))
		route.Post("/logout", authHandler.Logout)
	})
}

func version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}
