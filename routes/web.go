package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers"
	"app/usecases" // @lgs dashboard
)

func Web(route *routing.Router, cfg *config.Config) {
	authHandler := handlers.NewAuthHandler()
	dashboardHandler := handlers.NewDashboardHandler()
	userHandler := handlers.NewUserHandler(usecases.DefaultUserUsecase())                              // @lgs dashboard
	sidebarMenuHandler := handlers.NewSidebarMenuHandler(usecases.DefaultSidebarMenuUsecase())         // @lgs dashboard
	userAccessLevelHandler := handlers.NewUserAccessLevelHandler(usecases.DefaultSidebarMenuUsecase()) // @lgs dashboard

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/login", authHandler.ShowLogin).Name("login")
		route.Post("/login", authHandler.Login)
		route.Get("/register", authHandler.ShowRegister).Name("register")
		route.Post("/register", authHandler.Register)
		route.Get("/forgot-password", authHandler.ShowForgotPassword).Name("password.request")
		route.Post("/forgot-password", authHandler.SendResetLink).Name("password.email")
		route.Get("/reset-password/{token}", authHandler.ShowResetPassword).Name("password.reset")
		route.Post("/reset-password", authHandler.ResetPassword).Name("password.update")
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Get("/", func(*web.Request) *web.Response {
			return web.RedirectRoute("dashboard")
		})
		route.Post("/logout", authHandler.Logout).Name("logout")
		route.Get("/change-password", authHandler.ShowChangePassword).Name("password.change")
		route.Put("/change-password", authHandler.ChangePassword)
		route.Get("/dashboard", dashboardHandler.Show).Name("dashboard")

		// @lgs-if dashboard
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
		// @lgs-end
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
