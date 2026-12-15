package feature_test

import (
	"net/url"
	"strings"
	"testing"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/factory" // @lgs dashboard
	"go.laravel.com/hash"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/tests"
)

func TestGuestsAreRedirectedToLogin(t *testing.T) {
	client := tests.New(t)

	client.Get("/").AssertRedirect("/login")
	client.Get("/dashboard").AssertRedirect("/login")
	client.Get("/users").AssertRedirect("/login")              // @lgs dashboard
	client.Get("/sidebar-menus").AssertRedirect("/login")      // @lgs dashboard
	client.Get("/user-access-levels").AssertRedirect("/login") // @lgs dashboard
}

func TestUsersCanLogInAndLogOut(t *testing.T) {
	t.Setenv("APP_NAME", "Laravel")
	client := tests.New(t)
	user := client.Create(factories.User)

	client.Get("/login").AssertOK().AssertInertia("Auth/Login").AssertTitle("Sign in · Laravel")

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"wrong-password"},
	}).AssertInvalid("credentials").AssertGuest()

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"password"},
		"remember": {"1"},
	}).AssertRedirect("/dashboard").
		AssertAuthenticatedAs(&user).
		AssertCookiePresent("remember_web")

	client.Get("/dashboard").
		AssertOK().
		AssertInertia("Dashboard").
		AssertProp("auth.user.id", user.ID)

	client.Get("/").AssertRedirect("/dashboard")
	client.Get("/login").AssertRedirect("/dashboard")
	client.Get("/register").AssertRedirect("/dashboard")

	client.Post("/logout", nil).
		AssertRedirect("/").
		AssertGuest()

	client.Get("/dashboard").AssertRedirect("/login")
}

func TestLoginAttemptsAreRateLimited(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	for range 5 {
		client.Post("/login", url.Values{
			"email":    {user.Email},
			"password": {"wrong-password"},
		}).AssertInvalid("credentials")
	}

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"password"},
	}).AssertInvalid("credentials").AssertGuest()
}

func TestUsersCanRegister(t *testing.T) {
	client := tests.New(t)
	// @lgs-if dashboard
	defaultLevel := client.Create(factories.UserAccessLevel.State(func(_ *factory.Faker, level *models.UserAccessLevel) {
		level.Name = "User"
		level.Slug = "user"
		level.Level = 10
	}))
	// @lgs-end

	client.Get("/register").AssertOK().AssertInertia("Auth/Register")

	client.Post("/register", url.Values{
		"name":                  {""},
		"email":                 {"not-an-email"},
		"password":              {"short"},
		"password_confirmation": {"mismatch"},
	}).AssertInvalid("name", "email", "password").AssertGuest()

	client.Post("/register", url.Values{
		"name":                  {"New Member"},
		"email":                 {"Member@Example.com"},
		"password":              {"secret123"},
		"password_confirmation": {"secret123"},
	}).AssertRedirect("/dashboard").AssertAuthenticated()

	client.AssertDatabaseHas("users", db.Values{
		"name":                 "New Member",
		"email":                "member@example.com",
		"user_access_level_id": defaultLevel.ID, // @lgs dashboard
	})

	created, err := model.Query[models.User]().WhereEq("email", "member@example.com").First(client.Context())
	if err != nil {
		t.Fatalf("expected registered user: %v", err)
	}
	if !hash.Check("secret123", created.Password) {
		t.Fatalf("expected stored password to be hashed")
	}

	client.Post("/logout", nil).AssertRedirect("/")

	client.Post("/register", url.Values{
		"name":                  {"Duplicate"},
		"email":                 {"member@example.com"},
		"password":              {"secret123"},
		"password_confirmation": {"secret123"},
	}).AssertInvalid("email")
}

func TestUsersCanResetTheirPassword(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := client.Create(factories.User)

	client.Get("/forgot-password").AssertOK().AssertInertia("Auth/ForgotPassword")

	client.Post("/forgot-password", url.Values{
		"email": {user.Email},
	}).AssertRedirect("/forgot-password")

	sent := emails.Queued[auth.ResetPasswordEmail]()
	if len(sent) != 1 {
		t.Fatalf("expected 1 reset email queued, got %d", len(sent))
	}

	link, err := url.Parse(sent[0].Mailable.URL)
	if err != nil {
		t.Fatalf("parse reset link: %v", err)
	}
	token := strings.TrimPrefix(link.Path, "/reset-password/")

	client.Get("/reset-password/"+token+"?email="+url.QueryEscape(user.Email)).
		AssertOK().
		AssertInertia("Auth/ResetPassword").
		AssertProp("valid", true).
		AssertProp("email", user.Email)

	client.Post("/reset-password", url.Values{
		"token":                 {token},
		"email":                 {user.Email},
		"password":              {"new-password-123"},
		"password_confirmation": {"new-password-123"},
	}).AssertRedirect("/login")

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"new-password-123"},
	}).AssertRedirect("/dashboard").AssertAuthenticatedAs(&user)
}

func TestUsersCanChangeTheirPassword(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.Get("/change-password").AssertRedirect("/login")

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"password"},
	}).AssertRedirect("/change-password").AssertAuthenticatedAs(&user)

	client.Get("/change-password").
		AssertOK().
		AssertInertia("Auth/ChangePassword")

	client.Put("/change-password", url.Values{
		"current_password":      {"wrong-password"},
		"password":              {"new-secret-123"},
		"password_confirmation": {"mismatch"},
	}).AssertInvalid("current_password", "password")

	client.Put("/change-password", url.Values{
		"current_password":      {"password"},
		"password":              {"new-secret-123"},
		"password_confirmation": {"new-secret-123"},
	}).AssertRedirect("/change-password").AssertAuthenticatedAs(&user)

	updated, err := model.Query[models.User]().WhereEq("id", user.ID).First(client.Context())
	if err != nil {
		t.Fatalf("reload user: %v", err)
	}
	if !hash.Check("new-secret-123", updated.Password) {
		t.Fatalf("expected password to be updated")
	}
}
