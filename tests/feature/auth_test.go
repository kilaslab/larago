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
	"go.laravel.com/webtest" // @lgs terms

	"app/database/factories"
	"app/models"
	"app/support/apitokens"
	"app/tests"
)

func TestGuestsAreRedirectedToLogin(t *testing.T) {
	client := tests.New(t)

	client.Get("/").AssertRedirect("/login")
	client.Get("/dashboard").AssertRedirect("/login")
	client.Get("/user/profile").AssertRedirect("/login")
	client.Get("/users").AssertRedirect("/login")              // @lgs dashboard
	client.Get("/sidebar-menus").AssertRedirect("/login")      // @lgs dashboard
	client.Get("/user-access-levels").AssertRedirect("/login") // @lgs dashboard
}

func TestUsersCanLogInAndLogOut(t *testing.T) {
	t.Setenv("APP_NAME", "Laravel")
	client := tests.New(t)
	user := client.Create(factories.User)

	client.Get("/login").AssertOK().AssertInertia("auth/login").AssertTitle("Sign in · Laravel") // @lgs-swap views: client.Get("/login").AssertOK().AssertViewIs("auth.login").AssertTitle("Sign in · Laravel")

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
		AssertInertia("dashboard").         // @lgs-swap views: AssertViewIs("dashboard").
		AssertProp("auth.user.id", user.ID) // @lgs-swap views: AssertSee(user.Name)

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

	client.Get("/register").AssertOK().AssertInertia("auth/register") // @lgs-swap views: client.Get("/register").AssertOK().AssertViewIs("auth.register")

	client.Post("/register", url.Values{
		"name":                  {""},
		"email":                 {"not-an-email"},
		"password":              {"short"},
		"password_confirmation": {"mismatch"},
	}).AssertInvalid("name", "email", "password").AssertGuest()

	// @lgs-if terms
	client.Post("/register", url.Values{
		"name":                  {"New Member"},
		"email":                 {"member@example.com"},
		"password":              {"secret123"},
		"password_confirmation": {"secret123"},
	}).AssertInvalid("terms").AssertGuest()

	// The form links to both documents, which come from resources/markdown.
	client.Get("/terms-of-service").AssertOK().AssertInertia("legal/show").AssertInertiaMatches(func(props *webtest.JSON) {
		props.Where("document", func(html string) bool { return strings.Contains(html, "<h1>Terms of Service</h1>") }).Etc()
	})
	client.Get("/privacy-policy").AssertOK().AssertInertia("legal/show").AssertInertiaMatches(func(props *webtest.JSON) {
		props.Where("document", func(html string) bool { return strings.Contains(html, "<h1>Privacy Policy</h1>") }).Etc()
	})
	// @lgs-end

	client.Post("/register", url.Values{
		"name":                  {"New Member"},
		"email":                 {"Member@Example.com"},
		"password":              {"secret123"},
		"password_confirmation": {"secret123"},
		"terms":                 {"1"}, // @lgs terms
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
		"terms":                 {"1"}, // @lgs terms
	}).AssertInvalid("email")
}

func TestUsersCanResetTheirPassword(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := client.Create(factories.User)
	if err := model.Update(client.Context(), &user, db.Values{"remember_token": "stolen-remember-token"}); err != nil {
		t.Fatal(err)
	}
	if _, err := apitokens.Issue(client.Context(), &user, "stolen"); err != nil {
		t.Fatal(err)
	}

	client.Get("/forgot-password").AssertOK().AssertInertia("auth/forgot-password") // @lgs-swap views: client.Get("/forgot-password").AssertOK().AssertViewIs("auth.forgot-password")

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
		AssertInertia("auth/reset-password"). // @lgs-swap views: AssertViewIs("auth.reset-password").
		AssertProp("valid", true).            // @lgs-swap views: AssertViewHas("valid", true).
		AssertProp("email", user.Email)       // @lgs-swap views: AssertViewHas("email", user.Email)

	client.Post("/reset-password", url.Values{
		"token":                 {token},
		"email":                 {user.Email},
		"password":              {"new-password-123"},
		"password_confirmation": {"new-password-123"},
	}).AssertRedirect("/login")
	// A remember cookie made before the reset no longer signs anyone in.
	client.AssertDatabaseHas("users", db.Values{"id": user.ID, "remember_token": nil})
	client.AssertDatabaseMissing("personal_access_tokens", db.Values{"user_id": user.ID})

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"new-password-123"},
	}).AssertRedirect("/dashboard").AssertAuthenticatedAs(&user)
}
