package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/factory"
	"go.laravel.com/hash"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/support/apitokens"
	"app/tests"
)

// adminUser makes a user whose access level opens the admin screens.
func adminUser(client *laraveltest.Client) models.User {
	level := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Level = models.AdminLevel
	}))

	return client.Create(factories.User.State(func(_ *factory.Faker, user *models.User) {
		user.UserAccessLevelID = &level.ID
	}))
}

func TestTheAdminScreensNeedAnAdminAccessLevel(t *testing.T) {
	client := tests.New(t)
	level := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Level = models.AdminLevel - 1
	}))
	member := client.Create(factories.User.State(func(_ *factory.Faker, user *models.User) {
		user.UserAccessLevelID = &level.ID
	}))
	unassigned := client.Create(factories.User)
	admin := adminUser(client)

	for _, user := range []*models.User{&member, &unassigned} {
		client.ActingAs(user).Get("/dashboard").AssertOK()
		client.ActingAs(user).Get("/users").AssertForbidden()
		client.ActingAs(user).Get("/user-access-levels").AssertForbidden()
		client.ActingAs(user).Get("/sidebar-menus").AssertForbidden()
		client.ActingAs(user).Delete(fmt.Sprintf("/users/%d", admin.ID)).AssertForbidden()
		client.ActingAs(user).Put(fmt.Sprintf("/users/%d", user.ID), url.Values{
			"name":  {user.Name},
			"email": {user.Email},
		}).AssertForbidden()
	}
	client.AssertModelExists(&admin)

	client.ActingAs(&admin).Get("/users").AssertOK()
}

func TestUsersIndexListsAndSearchesUsers(t *testing.T) {
	client := tests.New(t)
	actor := adminUser(client)
	alice := client.Create(factories.User.State(func(_ *factory.Faker, u *models.User) {
		u.Name = "Alice Anderson"
		u.Email = "alice@example.com"
	}))
	bob := client.Create(factories.User.State(func(_ *factory.Faker, u *models.User) {
		u.Name = "Bob Builder"
		u.Email = "bob@example.com"
	}))

	// The newest user comes first.
	client.ActingAs(&actor).Get("/users").
		AssertOK().
		AssertInertia("users/index").
		AssertProp("filters.search", "").
		AssertProp("users.total", 3).
		AssertProp("users.data.0.id", bob.ID).
		AssertProp("users.data.1.id", alice.ID).
		AssertProp("users.data.2.id", actor.ID)

	// The search also matches the email, ignores case and drops spaces around it.
	client.ActingAs(&actor).Get("/users?search=%20BOB@EXAMPLE%20").
		AssertOK().
		AssertProp("filters.search", "BOB@EXAMPLE").
		AssertProp("users.total", 1).
		AssertProp("users.data.0.id", bob.ID)

	client.ActingAs(&actor).Get("/users?search=Alice").
		AssertOK().
		AssertInertia("users/index").
		AssertProp("filters.search", "Alice").
		AssertProp("users.total", 1).
		AssertProp("users.data.0.id", alice.ID)
}

func TestUsersCreatePageRenders(t *testing.T) {
	client := tests.New(t)
	actor := adminUser(client)

	client.ActingAs(&actor).Get("/users/create").AssertOK().AssertInertia("users/create")
}

func TestUsersStoreCreatesUserAndValidatesInput(t *testing.T) {
	client := tests.New(t)
	actor := adminUser(client)

	client.ActingAs(&actor).Post("/users", url.Values{
		"name":     {""},
		"email":    {"not-an-email"},
		"password": {"short"},
	}).AssertInvalid("name", "email", "password")

	client.ActingAs(&actor).Post("/users", url.Values{
		"name":     {"Jane Doe"},
		"email":    {"Jane@Example.com"},
		"password": {"secret123"},
	}).AssertRedirect("/users")

	client.AssertDatabaseHas("users", db.Values{
		"name":  "Jane Doe",
		"email": "jane@example.com",
	})

	created, err := model.Query[models.User]().WhereEq("email", "jane@example.com").First(client.Context())
	if err != nil {
		t.Fatalf("expected created user: %v", err)
	}
	if !hash.Check("secret123", created.Password) {
		t.Fatalf("expected stored password to be hashed")
	}
	if created.EmailVerifiedAt == nil {
		t.Fatalf("expected created user to have email_verified_at set")
	}

	client.ActingAs(&actor).Post("/users", url.Values{
		"name":     {"Duplicate"},
		"email":    {"jane@example.com"},
		"password": {"secret123"},
	}).AssertInvalid("email")
}

func TestUsersShowAndEditPagesRender(t *testing.T) {
	client := tests.New(t)
	user := adminUser(client)

	client.ActingAs(&user).Get(fmt.Sprintf("/users/%d", user.ID)).
		AssertOK().
		AssertInertia("users/show").
		AssertProp("user.id", user.ID)

	client.ActingAs(&user).Get(fmt.Sprintf("/users/%d/edit", user.ID)).
		AssertOK().
		AssertInertia("users/edit").
		AssertProp("user.id", user.ID)
}

func TestUsersUpdateModifiesUserAndIgnoresOwnEmail(t *testing.T) {
	client := tests.New(t)
	level := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Level = models.AdminLevel
	}))
	user := client.Create(factories.User.State(func(_ *factory.Faker, u *models.User) {
		u.Name = "Original Name"
		u.Email = "original@example.com"
		u.UserAccessLevelID = &level.ID
	}))
	other := client.Create(factories.User.State(func(_ *factory.Faker, u *models.User) {
		u.Email = "other@example.com"
	}))

	client.ActingAs(&user).Put(fmt.Sprintf("/users/%d", user.ID), url.Values{
		"name":  {"Updated Name"},
		"email": {"original@example.com"},
	}).AssertRedirect("/users")

	client.AssertDatabaseHas("users", db.Values{
		"id":    user.ID,
		"name":  "Updated Name",
		"email": "original@example.com",
	})

	client.AssertDatabaseMissing("users", db.Values{"id": user.ID, "email_verified_at": nil})
	if kept, err := model.Find[models.User](client.Context(), user.ID); err != nil || kept.Password != user.Password {
		t.Fatalf("expected an update without a password to keep the password, got %v", err)
	}

	client.ActingAs(&user).Put(fmt.Sprintf("/users/%d", user.ID), url.Values{
		"name":  {"Updated Name"},
		"email": {other.Email},
	}).AssertInvalid("email")

	// A new password ends the user's API tokens and "remember me" cookies, and
	// a new address is not verified yet.
	if _, err := apitokens.Issue(client.Context(), &other, "cli"); err != nil {
		t.Fatal(err)
	}
	if err := model.Update(client.Context(), &other, db.Values{"remember_token": "old-token"}); err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&user).Put(fmt.Sprintf("/users/%d", other.ID), url.Values{
		"name":                  {other.Name},
		"email":                 {"moved@example.com"},
		"password":              {"new-secret-123"},
		"password_confirmation": {"new-secret-123"},
	}).AssertRedirect("/users")
	client.AssertDatabaseMissing("personal_access_tokens", db.Values{"user_id": other.ID})
	client.AssertDatabaseHas("users", db.Values{"id": other.ID, "email": "moved@example.com", "email_verified_at": nil, "remember_token": nil})
	if moved, err := model.Find[models.User](client.Context(), other.ID); err != nil || !hash.Check("new-secret-123", moved.Password) {
		t.Fatalf("expected the new password to be stored hashed, got %v", err)
	}
}

func TestUsersDestroyDeletesUser(t *testing.T) {
	client := tests.New(t)
	actor := adminUser(client)
	user := client.Create(factories.User)

	client.ActingAs(&actor).Delete(fmt.Sprintf("/users/%d", user.ID)).AssertRedirect("/users")
	client.AssertModelMissing(&user)
}

func TestUsersDestroyRemovesTheProfilePhoto(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk(models.ProfilePhotoDisk))
	actor := adminUser(client)
	user := client.Create(factories.User)

	client.ActingAs(&user).From("/user/profile").
		Upload("/user/profile-photo", nil, webtest.FakeImage("photo", "me.png", 16, 16)).
		AssertRedirect("/user/profile")
	fresh, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil || fresh.ProfilePhotoPath == nil {
		t.Fatalf("expected a stored photo, got %+v (%v)", fresh, err)
	}

	client.ActingAs(&actor).Delete(fmt.Sprintf("/users/%d", user.ID)).AssertRedirect("/users")
	client.Disk(models.ProfilePhotoDisk).AssertMissing(*fresh.ProfilePhotoPath)
}
