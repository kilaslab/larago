package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/factory"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestUserAccessLevelRelationship(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()

	adminLevel := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Name = "Admin"
		level.Slug = "admin"
		level.Level = 50
	}))

	user := client.Create(factories.User.State(func(_ *factory.Faker, u *models.User) {
		u.UserAccessLevelID = &adminLevel.ID
	}))

	loadedUser, err := model.Query[models.User]().
		With("user_access_level").
		Where("id", "=", user.ID).
		First(ctx)
	if err != nil {
		t.Fatalf("load user with access level: %v", err)
	}
	if loadedUser.UserAccessLevel == nil || loadedUser.UserAccessLevel.Slug != "admin" {
		t.Fatalf("expected user access level slug 'admin', got %#v", loadedUser.UserAccessLevel)
	}

	loadedLevel, err := model.Query[models.UserAccessLevel]().
		With("users").
		Where("id", "=", adminLevel.ID).
		First(ctx)
	if err != nil {
		t.Fatalf("load access level with users: %v", err)
	}
	if len(loadedLevel.Users) != 1 || loadedLevel.Users[0].ID != user.ID {
		t.Fatalf("expected 1 user in access level, got %#v", loadedLevel.Users)
	}

	if err := model.Delete(ctx, &adminLevel); err != nil {
		t.Fatalf("delete access level: %v", err)
	}

	reloadedUser, err := model.Query[models.User]().Where("id", "=", user.ID).First(ctx)
	if err != nil {
		t.Fatalf("reload user after deleting access level: %v", err)
	}
	if reloadedUser.UserAccessLevelID != nil {
		t.Fatalf("expected user_access_level_id to be nil after NullOnDelete, got %v", *reloadedUser.UserAccessLevelID)
	}
}

func TestUserAccessLevelsCRUDAndSuperAdminDeleteProtection(t *testing.T) {
	client := tests.New(t)
	ctx := client.Context()
	actor := adminUser(client)

	superAdmin := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Name = "Super Admin"
		level.Slug = "super_admin"
		level.Level = 100
	}))

	client.ActingAs(&actor).Get("/user-access-levels/create").
		AssertOK().
		AssertInertia("user-access-levels/create")

	client.ActingAs(&actor).Post("/user-access-levels", url.Values{
		"name":  {""},
		"slug":  {""},
		"level": {"-1"},
	}).AssertInvalid("name", "slug", "level")

	client.ActingAs(&actor).Post("/user-access-levels", url.Values{
		"name":        {"Moderator"},
		"slug":        {"Moderator"},
		"level":       {"30"},
		"description": {"Moderation access"},
	}).AssertRedirect("/user-access-levels")

	client.AssertDatabaseHas("user_access_levels", db.Values{
		"name":  "Moderator",
		"slug":  "moderator",
		"level": 30,
	})

	client.ActingAs(&actor).Post("/user-access-levels", url.Values{
		"name":  {"Another"},
		"slug":  {"moderator"},
		"level": {"20"},
	}).AssertInvalid("slug")

	moderator, err := model.Query[models.UserAccessLevel]().WhereEq("slug", "moderator").First(ctx)
	if err != nil {
		t.Fatalf("expected created moderator access level: %v", err)
	}

	client.ActingAs(&actor).Get(fmt.Sprintf("/user-access-levels/%d/edit", moderator.ID)).
		AssertOK().
		AssertInertia("user-access-levels/edit").
		AssertProp("accessLevel.id", moderator.ID)

	client.ActingAs(&actor).Put(fmt.Sprintf("/user-access-levels/%d", moderator.ID), url.Values{
		"name":        {"Lead Moderator"},
		"slug":        {"moderator"},
		"level":       {"40"},
		"description": {"Updated moderation access"},
	}).AssertRedirect("/user-access-levels")

	client.AssertDatabaseHas("user_access_levels", db.Values{
		"id":    moderator.ID,
		"name":  "Lead Moderator",
		"slug":  "moderator",
		"level": 40,
	})

	client.ActingAs(&actor).Put(fmt.Sprintf("/user-access-levels/%d", moderator.ID), url.Values{
		"name":  {"Lead Moderator"},
		"slug":  {"super_admin"},
		"level": {"40"},
	}).AssertInvalid("slug")

	client.ActingAs(&actor).Delete(fmt.Sprintf("/user-access-levels/%d", superAdmin.ID)).
		AssertForbidden()

	client.AssertDatabaseHas("user_access_levels", db.Values{
		"id":   superAdmin.ID,
		"slug": "super_admin",
	})

	// A menu limited to moderators is hidden from a super admin until the
	// moderator level is deleted, so the delete must clear the cached menus.
	moderation := client.Create(factories.SidebarMenu.State(func(_ *factory.Faker, menu *models.SidebarMenu) {
		menu.Href = "/moderation"
	}))
	if err := model.Attach(ctx, &moderation, "user_access_levels", moderator); err != nil {
		t.Fatalf("attach moderator level: %v", err)
	}
	superAdminUser := client.Create(factories.User.State(func(_ *factory.Faker, user *models.User) {
		user.UserAccessLevelID = &superAdmin.ID
	}))
	client.ActingAs(&superAdminUser).Get("/user-access-levels").
		AssertPropMissing("sidebarMenus.0")

	client.ActingAs(&actor).Delete(fmt.Sprintf("/user-access-levels/%d", moderator.ID)).
		AssertRedirect("/user-access-levels")

	client.AssertModelMissing(&moderator)
	client.ActingAs(&superAdminUser).Get("/user-access-levels").
		AssertProp("sidebarMenus.0.href", "/moderation")
}
