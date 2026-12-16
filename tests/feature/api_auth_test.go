package feature_test

import (
	"encoding/json"
	"testing"

	"go.laravel.com/db"

	"app/database/factories"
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

	res := client.PostJSON("/api/register", map[string]string{
		"name":        "Api Member",
		"email":       "Api@Example.com",
		"password":    "secret123",
		"device_name": "cli",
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
