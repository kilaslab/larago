package dashboard

import (
	"go.laravel.com/head"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/web"
)

func Show(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Dashboard"})

	return inertia.Render("dashboard", inertia.Props{}) // @lgs-swap views: return web.View("dashboard", nil)
}
