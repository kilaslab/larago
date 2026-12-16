package handlers

import (
	"net/http"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/usecases"
)

type UserAccessLevelHandler struct {
	sidebarMenuUsecase *usecases.SidebarMenuUsecase
}

func NewUserAccessLevelHandler(sidebarMenuUsecase *usecases.SidebarMenuUsecase) *UserAccessLevelHandler {
	return &UserAccessLevelHandler{sidebarMenuUsecase: sidebarMenuUsecase}
}

type StoreUserAccessLevel struct {
	Name        string  `json:"name"`
	Slug        string  `json:"slug" transform:"lowercase"`
	Description *string `json:"description"`
	Level       int     `json:"level"`
}

func (f *StoreUserAccessLevel) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Slug, rule.Required, rule.Max(100), model.Unique[models.UserAccessLevel]()),
		rule.Field(&f.Description, rule.Max(500)),
		rule.Field(&f.Level, rule.Min(0)),
	)
}

type UpdateUserAccessLevel struct {
	Name        string  `json:"name"`
	Slug        string  `json:"slug" transform:"lowercase"`
	Description *string `json:"description"`
	Level       int     `json:"level"`
	accessLevel models.UserAccessLevel
}

func (f *UpdateUserAccessLevel) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Slug, rule.Required, rule.Max(100), model.Unique[models.UserAccessLevel]().Ignore(f.accessLevel)),
		rule.Field(&f.Description, rule.Max(500)),
		rule.Field(&f.Level, rule.Min(0)),
	)
}

func (h *UserAccessLevelHandler) Index(r *web.Request) *web.Response {
	accessLevels, err := h.sidebarMenuUsecase.ListAccessLevels(r)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "User access levels"})

	return inertia.Render("user-access-levels/index", inertia.Props{
		"accessLevels": accessLevels,
	})
}

func (h *UserAccessLevelHandler) Create(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Create access level"})

	return inertia.Render("user-access-levels/create", inertia.Props{})
}

func (h *UserAccessLevelHandler) Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreUserAccessLevel]()
	if err != nil {
		return web.Fail(err)
	}

	var description *string
	if form.Description != nil {
		trimmed := strings.TrimSpace(*form.Description)
		if trimmed != "" {
			description = &trimmed
		}
	}

	accessLevel := models.UserAccessLevel{
		Name:        strings.TrimSpace(form.Name),
		Slug:        strings.TrimSpace(form.Slug),
		Description: description,
		Level:       form.Level,
	}

	if err := model.Create(r, &accessLevel); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Access level created successfully!")

	return web.RedirectRoute("user-access-levels.index")
}

func (h *UserAccessLevelHandler) Edit(r *web.Request) *web.Response {
	accessLevel, err := model.FromRoute[models.UserAccessLevel](r, "user_access_level")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Edit " + accessLevel.Name})

	return inertia.Render("user-access-levels/edit", inertia.Props{
		"accessLevel": accessLevel,
	})
}

func (h *UserAccessLevelHandler) Update(r *web.Request) *web.Response {
	accessLevel, err := model.FromRoute[models.UserAccessLevel](r, "user_access_level")
	if err != nil {
		return web.Fail(err)
	}

	form := UpdateUserAccessLevel{accessLevel: accessLevel}
	if err := r.ValidateInto(&form); err != nil {
		return web.Fail(err)
	}

	var description *string
	if form.Description != nil {
		trimmed := strings.TrimSpace(*form.Description)
		if trimmed != "" {
			description = &trimmed
		}
	}

	slug := accessLevel.Slug
	if slug != "super_admin" {
		slug = strings.TrimSpace(form.Slug)
	}

	if err := model.Update(r, &accessLevel, db.Values{
		"name":        strings.TrimSpace(form.Name),
		"slug":        slug,
		"description": description,
		"level":       form.Level,
	}); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Access level updated successfully!")

	return web.RedirectRoute("user-access-levels.index")
}

func (h *UserAccessLevelHandler) Destroy(r *web.Request) *web.Response {
	accessLevel, err := model.FromRoute[models.UserAccessLevel](r, "user_access_level")
	if err != nil {
		return web.Fail(err)
	}

	if accessLevel.Slug == "super_admin" {
		return web.Abort(http.StatusForbidden)
	}

	if err := model.Delete(r, &accessLevel); err != nil {
		return web.Fail(err)
	}
	if err := h.sidebarMenuUsecase.ForgetActiveMenus(r); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Access level deleted successfully!")

	return web.RedirectRoute("user-access-levels.index")
}
