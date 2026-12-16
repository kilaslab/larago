package sidebarmenuorder

import (
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
)

type ReorderSidebarMenus struct {
	OrderedIDs []int64 `json:"ordered_ids"`
}

func (f *ReorderSidebarMenus) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.OrderedIDs, rule.Required),
	)
}

// Update saves the order the admin dragged the menus into.
func Update(r *web.Request) *web.Response {
	form, err := r.Validate[ReorderSidebarMenus]()
	if err != nil {
		return web.Fail(err)
	}

	if err := actions.ReorderSidebarMenus(r, form.OrderedIDs); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Sidebar menu order updated.")

	return web.RedirectRoute("sidebar-menus.index")
}
