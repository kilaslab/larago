package handlers

import (
	"net/http"
	"slices"
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/handlers/apitokens"
	"app/models"
)

// APITokenHandler lets users make, change and revoke their own API tokens.
// Every query is scoped to the signed-in user, so a token ID from someone
// else's account is a 404.
type APITokenHandler struct{}

func NewAPITokenHandler() *APITokenHandler {
	return &APITokenHandler{}
}

type APITokenForm struct {
	Name      string   `json:"name"`
	Abilities []string `json:"abilities"`
}

func (f *APITokenForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Abilities, rule.Required.Message("Pick at least one permission."), rule.Each(rule.In(apitokens.Abilities...))),
	)
}

type APITokenAbilitiesForm struct {
	Abilities []string `json:"abilities"`
}

func (f *APITokenAbilitiesForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Abilities, rule.Required.Message("Pick at least one permission."), rule.Each(rule.In(apitokens.Abilities...))),
	)
}

// Index lists the user's tokens, newest first. Tokens never leave the server;
// the plain text of a new one comes once, as the "token" flash.
func (h *APITokenHandler) Index(r *web.Request) *web.Response {
	tokens, err := model.Query[models.PersonalAccessToken]().
		WhereEq("user_id", models.CurrentUser(r).ID).
		OrderByDesc("id").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("api-tokens/index", inertia.Props{
		"tokens":           tokens,
		"abilities":        apitokens.Abilities,
		"defaultAbilities": apitokens.DefaultAbilities,
	})
}

// Store makes a token and flashes its plain text, which is shown once.
func (h *APITokenHandler) Store(r *web.Request) *web.Response {
	form, err := r.Validate[APITokenForm]()
	if err != nil {
		return web.Fail(err)
	}

	plain, err := apitokens.Issue(r, models.CurrentUser(r), strings.TrimSpace(form.Name), knownAbilities(form.Abilities)...)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "token", plain)

	return web.Back()
}

// Update replaces a token's abilities.
func (h *APITokenHandler) Update(r *web.Request) *web.Response {
	token, failed := ownToken(r)
	if failed != nil {
		return failed
	}
	form, err := r.Validate[APITokenAbilitiesForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, token, db.Values{"abilities": db.NewJSON(knownAbilities(form.Abilities))}); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "toast", "Token permissions saved.")

	return web.Back()
}

// Destroy revokes a token. Clients using it get 401 from then on.
func (h *APITokenHandler) Destroy(r *web.Request) *web.Response {
	token, failed := ownToken(r)
	if failed != nil {
		return failed
	}
	if err := model.Delete(r, token); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "toast", "Token deleted.")

	return web.Back()
}

// ownToken loads the {token} route parameter, only from the user's own tokens.
func ownToken(r *web.Request) (*models.PersonalAccessToken, *web.Response) {
	id, err := r.PathInt("token")
	if err != nil {
		return nil, web.Abort(http.StatusNotFound)
	}
	token, err := model.Query[models.PersonalAccessToken]().
		WhereEq("id", id).
		WhereEq("user_id", models.CurrentUser(r).ID).
		First(r)
	if err != nil {
		if db.IsNotFound(err) {
			return nil, web.Abort(http.StatusNotFound)
		}

		return nil, web.Fail(err)
	}

	return &token, nil
}

// knownAbilities keeps each ability once, in the order of apitokens.Abilities.
func knownAbilities(asked []string) []string {
	kept := []string{}
	for _, ability := range apitokens.Abilities {
		if slices.Contains(asked, ability) {
			kept = append(kept, ability)
		}
	}

	return kept
}
