package feature_test

import (
	"encoding/json"
	"net/http"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/handlers/apitokens"
	"app/models"
	"app/tests"
)

func tokenFrom(t *testing.T, body string) string {
	t.Helper()
	var payload struct {
		Token string `json:"token"`
	}
	if err := json.Unmarshal([]byte(body), &payload); err != nil || payload.Token == "" {
		t.Fatalf("expected a token in %s", body)
	}

	return payload.Token
}

func TestAPIClientsCanRegisterAndUseTheirToken(t *testing.T) {
	client := tests.New(t)

	client.PostJSON("/api/register", map[string]string{"name": "", "email": "nope", "password": "short"}).
		AssertInvalid("name", "email", "password")
	// @lgs-if terms
	client.PostJSON("/api/register", map[string]string{"name": "Api Member", "email": "api@example.com", "password": "secret123"}).
		AssertInvalid("terms")
	// @lgs-end

	res := client.PostJSON("/api/register", map[string]string{
		"name":        "Api Member",
		"email":       "Api@Example.com",
		"password":    "secret123",
		"device_name": "cli",
		"terms":       "1", // @lgs terms
	}).AssertCreated().AssertJSONPath("user.email", "api@example.com")

	token := tokenFrom(t, res.Body)
	client.AssertDatabaseHas("personal_access_tokens", db.Values{"name": "cli"})

	client.WithToken(token).GetJSON("/api/user").AssertOK().AssertJSONPath("email", "api@example.com")
}

func TestAPIClientsCanLogInAndLogOut(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.PostJSON("/api/login", map[string]string{"email": user.Email, "password": "wrong-password"}).
		AssertInvalid("email")

	token := tokenFrom(t, client.PostJSON("/api/login", map[string]string{
		"email":    user.Email,
		"password": "password",
	}).AssertOK().Body)

	authed := client.WithToken(token)
	authed.GetJSON("/api/user").AssertOK().AssertJSONPath("id", float64(user.ID))
	authed.PostJSON("/api/logout", nil).AssertNoContent()
	authed.GetJSON("/api/user").AssertUnauthorized()
}

func TestAPIRoutesRejectMissingAndUnknownTokens(t *testing.T) {
	client := tests.New(t)

	client.GetJSON("/api/user").AssertUnauthorized()
	client.WithToken("1|not-a-real-token").GetJSON("/api/user").AssertUnauthorized()
}

func TestAPIRegistrationIsRateLimited(t *testing.T) {
	client := tests.New(t)

	for range 10 {
		client.PostJSON("/api/register", map[string]string{"name": "", "email": "nope", "password": "short"}).
			AssertInvalid("name")
	}
	client.PostJSON("/api/register", map[string]string{"name": "", "email": "nope", "password": "short"}).
		AssertTooManyRequests()
}

func TestATokenCanOnlyDoWhatItsPermissionsAllow(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	readOnly, err := apitokens.Issue(client.Context(), &user, "reader", "read")
	if err != nil {
		t.Fatal(err)
	}
	nothing, err := apitokens.Issue(client.Context(), &user, "empty")
	if err != nil {
		t.Fatal(err)
	}

	client.WithToken(readOnly).GetJSON("/api/user").AssertOK()
	client.WithToken(nothing).GetJSON("/api/user").AssertStatus(http.StatusForbidden)

	var used models.PersonalAccessToken
	used, err = model.Query[models.PersonalAccessToken]().WhereEq("name", "reader").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if used.LastUsedAt == nil {
		t.Fatal("expected last_used_at to be recorded")
	}
}
