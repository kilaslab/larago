package seeders

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/model" // @lgs dashboard

	"app/database/factories"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database},
}

func database(ctx context.Context) error {
	var err error

	// @lgs-if dashboard
	superAdminLevel, err := factories.UserAccessLevel.Create(ctx, func(level *models.UserAccessLevel) {
		level.Name = "Super Admin"
		level.Slug = "super_admin"
		level.Description = new("Full system access")
		level.Level = 100
	})
	if err != nil {
		return err
	}

	adminLevel, err := factories.UserAccessLevel.Create(ctx, func(level *models.UserAccessLevel) {
		level.Name = "Admin"
		level.Slug = "admin"
		level.Description = new("Administrative access")
		level.Level = 50
	})
	if err != nil {
		return err
	}

	userLevel, err := factories.UserAccessLevel.Create(ctx, func(level *models.UserAccessLevel) {
		level.Name = "User"
		level.Slug = "user"
		level.Description = new("Standard user access")
		level.Level = 10
	})
	if err != nil {
		return err
	}

	dashboardMenu, err := factories.SidebarMenu.Create(ctx, func(menu *models.SidebarMenu) {
		menu.Label = "Dashboard"
		menu.Href = "/dashboard"
		menu.Icon = "layout-dashboard"
		menu.SortOrder = 1
	})
	if err != nil {
		return err
	}
	if err := model.Attach(ctx, &dashboardMenu, superAdminLevel, adminLevel, userLevel); err != nil {
		return err
	}

	usersMenu, err := factories.SidebarMenu.Create(ctx, func(menu *models.SidebarMenu) {
		menu.Label = "Users"
		menu.Href = "/users"
		menu.Icon = "users"
		menu.SortOrder = 2
	})
	if err != nil {
		return err
	}
	if err := model.Attach(ctx, &usersMenu, superAdminLevel, adminLevel); err != nil {
		return err
	}

	sidebarMenusItem, err := factories.SidebarMenu.Create(ctx, func(menu *models.SidebarMenu) {
		menu.Label = "Sidebar Menus"
		menu.Href = "/sidebar-menus"
		menu.Icon = "menu"
		menu.SortOrder = 4
	})
	if err != nil {
		return err
	}
	if err := model.Attach(ctx, &sidebarMenusItem, superAdminLevel, adminLevel); err != nil {
		return err
	}

	masterDataMenu, err := factories.SidebarMenu.Create(ctx, func(menu *models.SidebarMenu) {
		menu.Label = "Master Data"
		menu.Href = "#"
		menu.Icon = "folder"
		menu.SortOrder = 3
	})
	if err != nil {
		return err
	}
	if err := model.Attach(ctx, &masterDataMenu, superAdminLevel, adminLevel); err != nil {
		return err
	}

	userAccessLevelMenu, err := factories.SidebarMenu.Create(ctx, func(menu *models.SidebarMenu) {
		menu.ParentID = &masterDataMenu.ID
		menu.Label = "User Access Level"
		menu.Href = "/user-access-levels"
		menu.Icon = "shield-check"
		menu.SortOrder = 1
	})
	if err != nil {
		return err
	}
	if err := model.Attach(ctx, &userAccessLevelMenu, superAdminLevel, adminLevel); err != nil {
		return err
	}

	// @lgs-if ai
	assistantMenu, err := factories.SidebarMenu.Create(ctx, func(menu *models.SidebarMenu) {
		menu.Label = "Assistant"
		menu.Href = "/assistant"
		menu.Icon = "sparkles"
		menu.SortOrder = 5
	})
	if err != nil {
		return err
	}
	if err := model.Attach(ctx, &assistantMenu, superAdminLevel, adminLevel, userLevel); err != nil {
		return err
	}
	// @lgs-end
	// @lgs-end

	_, err = factories.User.Create(ctx, func(user *models.User) {
		user.Name = "Test User"
		user.Email = "test@example.com"
		user.UserAccessLevelID = &adminLevel.ID // @lgs dashboard
	})

	return err
}
