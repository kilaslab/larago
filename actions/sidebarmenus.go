package actions

import (
	"cmp"
	"context"
	"slices"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

// activeMenusKey caches the active menu tree that every page shares. The tree
// holds all access levels, so one entry serves every user.
const activeMenusKey = "sidebar-menus:active"

// ActiveSidebarMenus returns the active menu tree that user's access level
// may see.
func ActiveSidebarMenus(ctx context.Context, user *models.User) ([]models.SidebarMenu, error) {
	menus, err := cache.Remember(ctx, activeMenusKey, 10*time.Minute, func(ctx context.Context) ([]models.SidebarMenu, error) {
		return model.Query[models.SidebarMenu]().
			With("children", "user_access_levels").
			Where("is_active", "=", true).
			WhereNull("parent_id").
			Scope(models.InMenuOrder).
			Get(ctx)
	})
	if err != nil {
		return nil, err
	}

	if user == nil || user.UserAccessLevelID == nil {
		for i := range menus {
			menus[i].Children = filterActiveMenus(menus[i].Children, nil)
		}
		return menus, nil
	}

	levelID := *user.UserAccessLevelID
	var filtered []models.SidebarMenu
	for _, menu := range menus {
		if !menuHasAccessLevel(menu, levelID) {
			continue
		}
		menu.Children = filterActiveMenus(menu.Children, &levelID)
		filtered = append(filtered, menu)
	}

	return filtered, nil
}

// ForgetActiveSidebarMenus clears the cached menu tree. Call it after any
// change to menus or to the access levels they are attached to.
func ForgetActiveSidebarMenus(ctx context.Context) error {
	return cache.Forget(ctx, activeMenusKey)
}

// CreateSidebarMenu saves a new menu with the access levels that may see it.
func CreateSidebarMenu(ctx context.Context, menu *models.SidebarMenu, accessLevelIDs []int64) error {
	if menu.Icon == "" {
		menu.Icon = "circle"
	}
	if err := model.Create(ctx, menu); err != nil {
		return err
	}
	if _, err := model.Sync(ctx, menu, "user_access_levels", accessLevelIDs); err != nil {
		return err
	}

	return ForgetActiveSidebarMenus(ctx)
}

// UpdateSidebarMenu saves a changed menu with the access levels that may see
// it.
func UpdateSidebarMenu(ctx context.Context, menu *models.SidebarMenu, accessLevelIDs []int64) error {
	if menu.Icon == "" {
		menu.Icon = "circle"
	}
	if err := model.Save(ctx, menu); err != nil {
		return err
	}
	if _, err := model.Sync(ctx, menu, "user_access_levels", accessLevelIDs); err != nil {
		return err
	}

	return ForgetActiveSidebarMenus(ctx)
}

// ReorderSidebarMenus numbers the menus 1, 2, 3... in the order of
// orderedIDs.
func ReorderSidebarMenus(ctx context.Context, orderedIDs []int64) error {
	err := db.Transaction(ctx, func(tx context.Context) error {
		for index, id := range orderedIDs {
			_, err := model.Query[models.SidebarMenu]().
				Where("id", "=", id).
				Update(tx, db.Values{"sort_order": index + 1})
			if err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return err
	}

	return ForgetActiveSidebarMenus(ctx)
}

func DeleteSidebarMenu(ctx context.Context, menu *models.SidebarMenu) error {
	if err := model.Delete(ctx, menu); err != nil {
		return err
	}

	return ForgetActiveSidebarMenus(ctx)
}

func menuHasAccessLevel(menu models.SidebarMenu, levelID int64) bool {
	if len(menu.UserAccessLevels) == 0 {
		return true
	}
	for _, level := range menu.UserAccessLevels {
		if level.ID == levelID {
			return true
		}
	}
	return false
}

func filterActiveMenus(menus []models.SidebarMenu, levelID *int64) []models.SidebarMenu {
	var result []models.SidebarMenu
	for _, menu := range menus {
		if !menu.IsActive {
			continue
		}
		if levelID != nil && !menuHasAccessLevel(menu, *levelID) {
			continue
		}
		result = append(result, menu)
	}
	slices.SortFunc(result, func(a, b models.SidebarMenu) int {
		if c := cmp.Compare(a.SortOrder, b.SortOrder); c != 0 {
			return c
		}
		return cmp.Compare(a.ID, b.ID)
	})
	return result
}
