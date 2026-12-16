package sidebarmenus

import (
	"context"
	"strings"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type SidebarMenuFilters struct {
	Search string `json:"search"`
}

type StoreSidebarMenu struct {
	ParentID       *int64  `json:"parent_id"`
	Label          string  `json:"label"`
	Href           string  `json:"href"`
	Icon           string  `json:"icon"`
	ActivePrefix   *string `json:"active_prefix"`
	SortOrder      int     `json:"sort_order"`
	IsActive       bool    `json:"is_active"`
	AccessLevelIDs []int64 `json:"access_level_ids"`
}

func (f *StoreSidebarMenu) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Label, rule.Required, rule.Max(255)),
		rule.Field(&f.Href, rule.Required, rule.Max(255)),
		rule.Field(&f.Icon, rule.Required, rule.Max(100)),
		rule.Field(&f.ActivePrefix, rule.Max(255)),
		rule.Field(&f.SortOrder, rule.Min(0)),
	)
}

type UpdateSidebarMenu struct {
	ParentID       *int64  `json:"parent_id"`
	Label          string  `json:"label"`
	Href           string  `json:"href"`
	Icon           string  `json:"icon"`
	ActivePrefix   *string `json:"active_prefix"`
	SortOrder      int     `json:"sort_order"`
	IsActive       bool    `json:"is_active"`
	AccessLevelIDs []int64 `json:"access_level_ids"`
}

func (f *UpdateSidebarMenu) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Label, rule.Required, rule.Max(255)),
		rule.Field(&f.Href, rule.Required, rule.Max(255)),
		rule.Field(&f.Icon, rule.Required, rule.Max(100)),
		rule.Field(&f.ActivePrefix, rule.Max(255)),
		rule.Field(&f.SortOrder, rule.Min(0)),
	)
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[SidebarMenuFilters]()
	if err != nil {
		return web.Fail(err)
	}

	search := strings.TrimSpace(filters.Search)
	menus, err := model.Query[models.SidebarMenu]().
		With("parent", "user_access_levels").
		When(search != "", func(q *model.Builder[models.SidebarMenu]) *model.Builder[models.SidebarMenu] {
			pattern := "%" + search + "%"
			return q.WhereGroup(func(q *model.Builder[models.SidebarMenu]) *model.Builder[models.SidebarMenu] {
				return q.WhereLike("label", pattern, false).OrWhereLike("href", pattern, false)
			})
		}).
		Scope(models.InMenuOrder).
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Sidebar menus"})

	return inertia.Render("sidebar-menus/index", inertia.Props{
		"menus": menus,
		"filters": map[string]string{
			"search": search,
		},
	})
}

func Create(r *web.Request) *web.Response {
	parentOptions, err := parentMenus(r, 0)
	if err != nil {
		return web.Fail(err)
	}

	accessLevels, err := model.Query[models.UserAccessLevel]().Scope(models.InLevelOrder).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Create sidebar menu"})

	return inertia.Render("sidebar-menus/create", inertia.Props{
		"parentOptions": parentOptions,
		"accessLevels":  accessLevels,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreSidebarMenu]()
	if err != nil {
		return web.Fail(err)
	}

	menu := models.SidebarMenu{
		ParentID:     form.ParentID,
		Label:        strings.TrimSpace(form.Label),
		Href:         strings.TrimSpace(form.Href),
		Icon:         strings.TrimSpace(form.Icon),
		ActivePrefix: trimOptionalString(form.ActivePrefix),
		SortOrder:    form.SortOrder,
		IsActive:     form.IsActive,
	}
	if err := actions.CreateSidebarMenu(r, &menu, form.AccessLevelIDs); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu created successfully!")

	return web.RedirectRoute("sidebar-menus.index")
}

func Edit(r *web.Request) *web.Response {
	menu, err := model.FromRoute[models.SidebarMenu](r, "sidebar_menu")
	if err != nil {
		return web.Fail(err)
	}

	loadedMenu, err := model.Query[models.SidebarMenu]().
		With("parent", "user_access_levels").
		Where("id", "=", menu.ID).
		First(r)
	if err != nil {
		return web.Fail(err)
	}

	parentOptions, err := parentMenus(r, menu.ID)
	if err != nil {
		return web.Fail(err)
	}

	accessLevels, err := model.Query[models.UserAccessLevel]().Scope(models.InLevelOrder).Get(r)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Edit sidebar menu"})

	return inertia.Render("sidebar-menus/edit", inertia.Props{
		"menu":          loadedMenu,
		"parentOptions": parentOptions,
		"accessLevels":  accessLevels,
	})
}

func Update(r *web.Request) *web.Response {
	menu, err := model.FromRoute[models.SidebarMenu](r, "sidebar_menu")
	if err != nil {
		return web.Fail(err)
	}

	form, err := r.Validate[UpdateSidebarMenu]()
	if err != nil {
		return web.Fail(err)
	}

	parentID := form.ParentID
	if parentID != nil && *parentID == menu.ID {
		parentID = nil
	}

	menu.ParentID = parentID
	menu.Label = strings.TrimSpace(form.Label)
	menu.Href = strings.TrimSpace(form.Href)
	menu.Icon = strings.TrimSpace(form.Icon)
	menu.ActivePrefix = trimOptionalString(form.ActivePrefix)
	menu.SortOrder = form.SortOrder
	menu.IsActive = form.IsActive
	if err := actions.UpdateSidebarMenu(r, &menu, form.AccessLevelIDs); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu updated successfully!")

	return web.RedirectRoute("sidebar-menus.index")
}

func Destroy(r *web.Request) *web.Response {
	menu, err := model.FromRoute[models.SidebarMenu](r, "sidebar_menu")
	if err != nil {
		return web.Fail(err)
	}

	if err := actions.DeleteSidebarMenu(r, &menu); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu deleted successfully.")

	return web.RedirectRoute("sidebar-menus.index")
}

// parentMenus lists the top-level menus a menu may sit under, without the
// menu itself.
func parentMenus(ctx context.Context, exceptID int64) ([]models.SidebarMenu, error) {
	return model.Query[models.SidebarMenu]().
		WhereNull("parent_id").
		Scope(models.InMenuOrder).
		When(exceptID != 0, func(q *model.Builder[models.SidebarMenu]) *model.Builder[models.SidebarMenu] {
			return q.Where("id", "!=", exceptID)
		}).
		Get(ctx)
}

func trimOptionalString(value *string) *string {
	if value == nil {
		return nil
	}
	trimmed := strings.TrimSpace(*value)
	if trimmed == "" {
		return nil
	}
	return &trimmed
}
