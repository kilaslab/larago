package feature_test

import (
	"fmt"
	"testing"

	"go.laravel.com/factory"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestSidebarMenuRelationships(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	adminLevel := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Name = "Admin"
		level.Slug = "admin"
		level.Level = 50
	}))

	parentMenu := client.Create(factories.SidebarMenu.State(func(_ *factory.Faker, menu *models.SidebarMenu) {
		menu.Label = "Settings"
		menu.Href = "/settings"
		menu.Icon = "settings"
		menu.SortOrder = 1
	}))

	childMenu := client.Create(factories.SidebarMenu.State(func(_ *factory.Faker, menu *models.SidebarMenu) {
		menu.ParentID = &parentMenu.ID
		menu.Label = "Sidebar Menus"
		menu.Href = "/sidebar-menus"
		menu.Icon = "menu"
		menu.SortOrder = 1
	}))

	if err := model.Attach(ctx, &parentMenu, "user_access_levels", adminLevel); err != nil {
		t.Fatalf("attach access level to parent menu: %v", err)
	}
	if err := model.Attach(ctx, &childMenu, "user_access_levels", adminLevel); err != nil {
		t.Fatalf("attach access level to child menu: %v", err)
	}

	loadedParent, err := model.Query[models.SidebarMenu]().
		With("children", "user_access_levels").
		Where("id", "=", parentMenu.ID).
		First(ctx)
	if err != nil {
		t.Fatalf("load parent menu: %v", err)
	}
	if len(loadedParent.Children) != 1 || loadedParent.Children[0].ID != childMenu.ID {
		t.Fatalf("expected 1 child menu, got %#v", loadedParent.Children)
	}
	if len(loadedParent.UserAccessLevels) != 1 || loadedParent.UserAccessLevels[0].Slug != "admin" {
		t.Fatalf("expected 1 access level 'admin', got %#v", loadedParent.UserAccessLevels)
	}

	loadedChild, err := model.Query[models.SidebarMenu]().
		With("parent").
		Where("id", "=", childMenu.ID).
		First(ctx)
	if err != nil {
		t.Fatalf("load child menu: %v", err)
	}
	if loadedChild.Parent == nil || loadedChild.Parent.ID != parentMenu.ID {
		t.Fatalf("expected parent menu %d, got %#v", parentMenu.ID, loadedChild.Parent)
	}

	loadedLevel, err := model.Query[models.UserAccessLevel]().
		With("sidebar_menus").
		Where("id", "=", adminLevel.ID).
		First(ctx)
	if err != nil {
		t.Fatalf("load access level with sidebar menus: %v", err)
	}
	if len(loadedLevel.SidebarMenus) != 2 {
		t.Fatalf("expected 2 sidebar menus for admin level, got %d", len(loadedLevel.SidebarMenus))
	}
}

func TestSidebarMenusCRUD(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()
	adminLevel := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Name = "Admin"
		level.Slug = "admin"
		level.Level = 50
	}))
	actor := client.Create(factories.User.State(func(_ *factory.Faker, user *models.User) {
		user.UserAccessLevelID = &adminLevel.ID
	}))

	client.ActingAs(&actor).Get("/sidebar-menus").
		AssertOK().
		AssertInertia("sidebar-menus/index")

	client.ActingAs(&actor).Get("/sidebar-menus/create").
		AssertOK().
		AssertInertia("sidebar-menus/create")

	client.ActingAs(&actor).PostJSON("/sidebar-menus", map[string]any{
		"label": "",
		"href":  "",
		"icon":  "",
	}).AssertInvalid("label", "href", "icon")

	client.ActingAs(&actor).PostJSON("/sidebar-menus", map[string]any{
		"label":            "Reports",
		"href":             "/reports",
		"icon":             "bar-chart-3",
		"sort_order":       5,
		"is_active":        true,
		"access_level_ids": []int64{adminLevel.ID},
	}).AssertRedirect("/sidebar-menus")

	created, err := model.Query[models.SidebarMenu]().
		With("user_access_levels").
		Where("href", "=", "/reports").
		First(ctx)
	if err != nil {
		t.Fatalf("find created sidebar menu: %v", err)
	}
	if created.Label != "Reports" || len(created.UserAccessLevels) != 1 {
		t.Fatalf("unexpected created menu: %#v", created)
	}

	editURL := fmt.Sprintf("/sidebar-menus/%d/edit", created.ID)
	client.ActingAs(&actor).Get(editURL).
		AssertOK().
		AssertInertia("sidebar-menus/edit")

	client.ActingAs(&actor).Get("/sidebar-menus").
		AssertOK().
		AssertInertia("sidebar-menus/index").
		AssertProp("menus.0.href", "/reports").
		AssertProp("sidebarMenus.0.href", "/reports")

	updateURL := fmt.Sprintf("/sidebar-menus/%d", created.ID)
	client.ActingAs(&actor).PutJSON(updateURL, map[string]any{
		"label":            "Analytics",
		"href":             "/analytics",
		"icon":             "bar-chart-3",
		"sort_order":       1,
		"is_active":        true,
		"access_level_ids": []int64{},
	}).AssertRedirect("/sidebar-menus")

	updated, err := model.Query[models.SidebarMenu]().
		With("user_access_levels").
		Where("id", "=", created.ID).
		First(ctx)
	if err != nil {
		t.Fatalf("find updated sidebar menu: %v", err)
	}
	if updated.Label != "Analytics" || updated.Href != "/analytics" || len(updated.UserAccessLevels) != 0 {
		t.Fatalf("unexpected updated menu: %#v", updated)
	}

	client.ActingAs(&actor).Get("/sidebar-menus").
		AssertProp("sidebarMenus.0.href", "/analytics")

	client.ActingAs(&actor).Delete(updateURL).
		AssertRedirect("/sidebar-menus")

	client.ActingAs(&actor).Get("/sidebar-menus").
		AssertPropMissing("sidebarMenus.0")

	count, err := model.Query[models.SidebarMenu]().Count(ctx)
	if err != nil {
		t.Fatalf("count sidebar menus: %v", err)
	}
	if count != 0 {
		t.Fatalf("expected 0 sidebar menus after delete, got %d", count)
	}
}

func TestSidebarMenusReorder(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()
	actor := adminUser(client)

	first := client.Create(factories.SidebarMenu.State(func(_ *factory.Faker, menu *models.SidebarMenu) {
		menu.Label = "First"
		menu.Href = "/first"
		menu.SortOrder = 1
	}))
	second := client.Create(factories.SidebarMenu.State(func(_ *factory.Faker, menu *models.SidebarMenu) {
		menu.Label = "Second"
		menu.Href = "/second"
		menu.SortOrder = 2
	}))

	client.ActingAs(&actor).PostJSON("/sidebar-menus/reorder", map[string]any{
		"ordered_ids": []int64{second.ID, first.ID},
	}).AssertRedirect("/sidebar-menus")

	reloadedFirst, err := model.Query[models.SidebarMenu]().Where("id", "=", first.ID).First(ctx)
	if err != nil {
		t.Fatalf("reload first menu: %v", err)
	}
	reloadedSecond, err := model.Query[models.SidebarMenu]().Where("id", "=", second.ID).First(ctx)
	if err != nil {
		t.Fatalf("reload second menu: %v", err)
	}

	if reloadedSecond.SortOrder != 1 || reloadedFirst.SortOrder != 2 {
		t.Fatalf("expected second=1 and first=2, got second=%d first=%d", reloadedSecond.SortOrder, reloadedFirst.SortOrder)
	}
}

func TestUserAccessLevelsPageRenders(t *testing.T) {
	client := tests.New(t)
	adminLevel := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Name = "Admin"
		level.Slug = "admin"
		level.Level = 50
	}))
	actor := client.Create(factories.User.State(func(_ *factory.Faker, user *models.User) {
		user.UserAccessLevelID = &adminLevel.ID
	}))

	client.ActingAs(&actor).Get("/user-access-levels").
		AssertOK().
		AssertInertia("user-access-levels/index").
		AssertProp("accessLevels.0.slug", "admin")
}
