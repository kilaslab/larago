// Package apitokens issues bearer tokens and authenticates API requests that
// carry one in the Authorization header.
package apitokens

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strconv"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/str"
	"go.laravel.com/web"

	"app/models"
)

// Abilities are the permissions a user can give a token they make on the API
// tokens page. Add your own, such as "invoices:read", and guard routes with
// Require.
var Abilities = []string{"create", "read", "update", "delete"}

// DefaultAbilities are ticked when the page opens.
var DefaultAbilities = []string{"read"}

// lastUsedEvery limits how often a token's last_used_at is written, so a busy
// client doesn't cost a write per request.
const lastUsedEvery = time.Minute

// Issue creates a token named name for user with the given abilities and
// returns the plain-text token in the form "<id>|<secret>". Only its hash is
// stored. A token issued without abilities can't use routes that ask for one;
// pass models.AllAbilities for a token that can do everything the user can.
func Issue(ctx context.Context, user *models.User, name string, abilities ...string) (string, error) {
	if abilities == nil {
		abilities = []string{}
	}
	secret := str.Random(40)
	list := db.NewJSON(abilities)
	token := models.PersonalAccessToken{UserID: user.ID, Name: name, Token: hashOf(secret), Abilities: &list}
	if err := model.Create(ctx, &token); err != nil {
		return "", err
	}

	return strconv.FormatInt(token.ID, 10) + "|" + secret, nil
}

// User is the request guard for API routes: route.Middleware(auth.Via(apitokens.User)).
// It also records when the token was last used.
func User(r *web.Request) (*models.User, error) {
	token, err := Current(r)
	if token == nil || err != nil {
		return nil, err
	}

	user, err := model.Query[models.User]().WhereEq("id", token.UserID).First(r)
	found, err := auth.Found(&user, err)
	if found == nil || err != nil {
		return found, err
	}

	if now := date.Now(r); token.LastUsedAt == nil || now.Sub(*token.LastUsedAt) >= lastUsedEvery {
		if _, err := db.Table("personal_access_tokens").WhereEq("id", token.ID).Update(r, db.Values{"last_used_at": now}); err != nil {
			return nil, err
		}
	}

	return found, nil
}

// Current returns the token the request was sent with, or nil.
func Current(r *web.Request) (*models.PersonalAccessToken, error) {
	plain := r.BearerToken()
	if plain == "" {
		return nil, nil
	}
	_, secret, ok := strings.Cut(plain, "|")
	if !ok {
		secret = plain
	}

	token, err := model.Query[models.PersonalAccessToken]().WhereEq("token", hashOf(secret)).First(r)

	return auth.Found(&token, err)
}

// Require lets a request through only when its token has every one of the
// abilities, and answers 403 otherwise. Use it after the apitokens.User guard:
//
//	route.Post("/invoices", invoices.Store).Middleware(apitokens.Require("create"))
func Require(abilities ...string) web.Middleware {
	return web.MiddlewareFunc(func(r *web.Request, next web.Next) *web.Response {
		token, err := Current(r)
		if err != nil {
			return web.Fail(err)
		}
		if token == nil {
			return web.Abort(http.StatusUnauthorized)
		}
		for _, ability := range abilities {
			if !token.Can(ability) {
				return web.Abort(http.StatusForbidden)
			}
		}

		return next(r)
	})
}

func hashOf(secret string) string {
	sum := sha256.Sum256([]byte(secret))

	return hex.EncodeToString(sum[:])
}
