package feature_test

import (
	"net/http"
	"strconv"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/handlers/apitokens"
	"app/models"
	"app/tests"
)

func TestUsersCanMakeATokenWithPermissions(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	client.Get("/user/api-tokens").AssertOK().AssertProp("defaultAbilities", []any{"read"})

	client.From("/user/api-tokens").PostJSON("/user/api-tokens", map[string]any{"name": "", "abilities": []string{"fly"}}).
		AssertInvalid("name", "abilities.0")
	client.From("/user/api-tokens").PostJSON("/user/api-tokens", map[string]any{"name": "No access", "abilities": []string{}}).
		AssertInvalid("abilities")

	res := client.From("/user/api-tokens").PostJSON("/user/api-tokens", map[string]any{
		"name":      "CI deploys",
		"abilities": []string{"update", "read", "read"},
	})
	res.AssertRedirect("/user/api-tokens")

	token, err := model.Query[models.PersonalAccessToken]().WhereEq("user_id", user.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	if got := token.AbilityList(); len(got) != 2 || got[0] != "read" || got[1] != "update" {
		t.Fatalf("abilities = %v, want [read update]", got)
	}
	client.Get("/user/api-tokens").AssertProp("tokens.0.name", "CI deploys")
}

func TestUsersCanChangeAndDeleteOnlyTheirOwnTokens(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	other := client.Create(factories.User)

	mine, err := apitokens.Issue(client.Context(), &user, "mine", "read")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := apitokens.Issue(client.Context(), &other, "theirs", "read"); err != nil {
		t.Fatal(err)
	}
	theirs, err := model.Query[models.PersonalAccessToken]().WhereEq("name", "theirs").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	own, err := model.Query[models.PersonalAccessToken]().WhereEq("name", "mine").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	theirsURL := "/user/api-tokens/" + strconv.FormatInt(theirs.ID, 10)
	ownURL := "/user/api-tokens/" + strconv.FormatInt(own.ID, 10)

	signIn(t, client, &user, false)

	client.PutJSON(theirsURL, map[string]any{"abilities": []string{"delete"}}).AssertNotFound()
	client.DeleteJSON(theirsURL, nil).AssertNotFound()
	client.AssertDatabaseHas("personal_access_tokens", db.Values{"id": theirs.ID})

	client.From("/user/api-tokens").PutJSON(ownURL, map[string]any{"abilities": []string{"create"}}).
		AssertRedirect("/user/api-tokens")
	client.WithToken(mine).GetJSON("/api/user").AssertStatus(http.StatusForbidden)

	client.From("/user/api-tokens").DeleteJSON(ownURL, nil).AssertRedirect("/user/api-tokens")
	client.AssertDatabaseMissing("personal_access_tokens", db.Values{"id": own.ID})
	client.WithToken(mine).GetJSON("/api/user").AssertUnauthorized()
}

func TestGuestsCannotOpenTheTokensPage(t *testing.T) {
	client := tests.New(t)

	client.Get("/user/api-tokens").AssertRedirect("/login")
}
