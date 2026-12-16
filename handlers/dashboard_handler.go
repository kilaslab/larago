package handlers

import (
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

type DashboardHandler struct{}

func NewDashboardHandler() *DashboardHandler {
	return &DashboardHandler{}
}

func (h *DashboardHandler) Show(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Dashboard"})

	return inertia.Render("dashboard", inertia.Props{})
}
