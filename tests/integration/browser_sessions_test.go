package integration_test

import (
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/laraveltest"

	"app/database/factories"
	"app/models"
)

const (
	firefoxOnLinux = "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"
	safariOnIPhone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1"
)

func signInAs(t *testing.T, client *laraveltest.Client, user models.User) {
	t.Helper()
	client.Post("/login", url.Values{"email": {user.Email}, "password": {"password"}}).
		AssertAuthenticatedAs(&user)
}

// With the database session driver, the profile page lists every browser
// the user is signed in on, and logging out the others deletes their rows.
func TestBrowserSessionsAreListedAndLoggedOutFromTheSessionsTable(t *testing.T) {
	base := newClient(t, laraveltest.Env(map[string]string{"SESSION_DRIVER": "database"}))
	user := base.Create(factories.User)
	stranger := base.Create(factories.User)

	laptop := base.WithHeader("User-Agent", firefoxOnLinux)
	signInAs(t, laptop, user)
	phone := base.NewBrowser().WithHeader("User-Agent", safariOnIPhone).WithIP("198.51.100.7")
	signInAs(t, phone, user)
	other := base.NewBrowser()
	signInAs(t, other, stranger)

	type session struct {
		Agent struct {
			Browser   string `json:"browser"`
			Platform  string `json:"platform"`
			IsDesktop bool   `json:"is_desktop"`
		} `json:"agent"`
		IPAddress       string `json:"ip_address"`
		IsCurrentDevice bool   `json:"is_current_device"`
		LastActive      string `json:"last_active"`
	}
	sessions := laptop.Get("/user/profile").AssertOK().Prop[[]session]("sessions") // @lgs-swap views: sessions := viewData[[]session](t, laptop.Get("/user/profile").AssertOK(), "Sessions")
	if len(sessions) != 2 {
		t.Fatalf("expected the user's two sessions, got %+v", sessions)
	}
	byBrowser := map[string]session{}
	for _, s := range sessions {
		byBrowser[s.Agent.Browser] = s
	}
	if s := byBrowser["Firefox"]; s.Agent.Platform != "Linux" || !s.Agent.IsDesktop || !s.IsCurrentDevice {
		t.Errorf("laptop session: %+v", s)
	}
	if s := byBrowser["Safari"]; s.Agent.Platform != "iOS" || s.Agent.IsDesktop || s.IsCurrentDevice || s.IPAddress != "198.51.100.7" {
		t.Errorf("phone session: %+v", s)
	}

	laptop.From("/user/profile").Delete("/user/other-browser-sessions").AssertInvalid("password")
	laptop.From("/user/profile").DeleteJSON("/user/other-browser-sessions", map[string]string{"password": "password"}).
		AssertSuccessful()

	phone.Get("/dashboard").AssertRedirect("/login")
	laptop.Get("/dashboard").AssertOK()
	other.Get("/dashboard").AssertOK()

	ctx := base.Context()
	if n, err := db.Table("sessions").WhereEq("user_id", user.ID).Count(ctx); err != nil || n != 1 {
		t.Errorf("expected only the laptop's session row, got %d (%v)", n, err)
	}
	if n, err := db.Table("sessions").WhereEq("user_id", stranger.ID).Count(ctx); err != nil || n != 1 {
		t.Errorf("another user's session must stay, got %d (%v)", n, err)
	}
}

// Deleting an account removes its rows from the sessions table too.
func TestDeletingTheAccountRemovesItsSessionRows(t *testing.T) {
	base := newClient(t, laraveltest.Env(map[string]string{"SESSION_DRIVER": "database"}))
	user := base.Create(factories.User)
	signInAs(t, base, user)
	phone := base.NewBrowser()
	signInAs(t, phone, user)

	base.From("/user/profile").DeleteJSON("/user", map[string]string{"password": "password"}).AssertRedirect("/login")

	base.AssertDatabaseMissing("users", map[string]any{"id": user.ID})
	if n, err := db.Table("sessions").WhereEq("user_id", user.ID).Count(base.Context()); err != nil || n != 0 {
		t.Errorf("expected no session rows for the deleted user, got %d (%v)", n, err)
	}
	phone.Get("/dashboard").AssertRedirect("/login")
}
