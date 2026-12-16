package handlers

import (
	"strings"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/repositories/sql"
	"app/usecases"
)

type SidebarMenuHandler struct {
	sidebarMenuUsecase *usecases.SidebarMenuUsecase
}

func NewSidebarMenuHandler(sidebarMenuUsecase *usecases.SidebarMenuUsecase) *SidebarMenuHandler {
	return &SidebarMenuHandler{sidebarMenuUsecase: sidebarMenuUsecase}
}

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

type ReorderSidebarMenus struct {
	OrderedIDs []int64 `json:"ordered_ids"`
}

func (f *ReorderSidebarMenus) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.OrderedIDs, rule.Required),
	)
}

func (h *SidebarMenuHandler) Index(r *web.Request) *web.Response {
	filters, err := r.Query[SidebarMenuFilters]()
	if err != nil {
		return web.Fail(err)
	}

	search := strings.TrimSpace(filters.Search)
	menus, err := h.sidebarMenuUsecase.ListAll(r, search)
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

func (h *SidebarMenuHandler) Create(r *web.Request) *web.Response {
	parentOptions, err := h.sidebarMenuUsecase.ListParentOptions(r, nil)
	if err != nil {
		return web.Fail(err)
	}

	accessLevels, err := h.sidebarMenuUsecase.ListAccessLevels(r)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Create sidebar menu"})

	return inertia.Render("sidebar-menus/create", inertia.Props{
		"parentOptions": parentOptions,
		"accessLevels":  accessLevels,
	})
}

func (h *SidebarMenuHandler) Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreSidebarMenu]()
	if err != nil {
		return web.Fail(err)
	}

	_, err = h.sidebarMenuUsecase.Create(r, sql.CreateSidebarMenuData{
		ParentID:       form.ParentID,
		Label:          strings.TrimSpace(form.Label),
		Href:           strings.TrimSpace(form.Href),
		Icon:           strings.TrimSpace(form.Icon),
		ActivePrefix:   trimOptionalString(form.ActivePrefix),
		SortOrder:      form.SortOrder,
		IsActive:       form.IsActive,
		AccessLevelIDs: form.AccessLevelIDs,
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu created successfully!")

	return web.RedirectRoute("sidebar-menus.index")
}

func (h *SidebarMenuHandler) Edit(r *web.Request) *web.Response {
	menu, err := model.FromRoute[models.SidebarMenu](r, "sidebar_menu")
	if err != nil {
		return web.Fail(err)
	}

	loadedMenu, err := h.sidebarMenuUsecase.FindWithRelations(r, menu.ID)
	if err != nil {
		return web.Fail(err)
	}

	parentOptions, err := h.sidebarMenuUsecase.ListParentOptions(r, &menu.ID)
	if err != nil {
		return web.Fail(err)
	}

	accessLevels, err := h.sidebarMenuUsecase.ListAccessLevels(r)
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

func (h *SidebarMenuHandler) Update(r *web.Request) *web.Response {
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

	_, err = h.sidebarMenuUsecase.Update(r, menu, sql.UpdateSidebarMenuData{
		ParentID:       parentID,
		Label:          strings.TrimSpace(form.Label),
		Href:           strings.TrimSpace(form.Href),
		Icon:           strings.TrimSpace(form.Icon),
		ActivePrefix:   trimOptionalString(form.ActivePrefix),
		SortOrder:      form.SortOrder,
		IsActive:       form.IsActive,
		AccessLevelIDs: form.AccessLevelIDs,
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu updated successfully!")

	return web.RedirectRoute("sidebar-menus.index")
}

func (h *SidebarMenuHandler) Reorder(r *web.Request) *web.Response {
	form, err := r.Validate[ReorderSidebarMenus]()
	if err != nil {
		return web.Fail(err)
	}

	if err := h.sidebarMenuUsecase.Reorder(r, form.OrderedIDs); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu order updated.")

	return web.RedirectRoute("sidebar-menus.index")
}

func (h *SidebarMenuHandler) Destroy(r *web.Request) *web.Response {
	menu, err := model.FromRoute[models.SidebarMenu](r, "sidebar_menu")
	if err != nil {
		return web.Fail(err)
	}

	if err := h.sidebarMenuUsecase.Delete(r, menu); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu deleted successfully.")

	return web.RedirectRoute("sidebar-menus.index")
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
