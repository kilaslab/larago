// Package apitokens issues bearer tokens and authenticates API requests that
// carry one in the Authorization header.
package apitokens

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"strconv"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/str"
	"go.laravel.com/web"

	"app/models"
)

// Issue creates a token named name for user and returns the plain-text token
// in the form "<id>|<secret>". Only its hash is stored.
func Issue(ctx context.Context, user *models.User, name string) (string, error) {
	secret := str.Random(40)
	token := models.PersonalAccessToken{UserID: user.ID, Name: name, Token: hashOf(secret)}
	if err := model.Create(ctx, &token); err != nil {
		return "", err
	}

	return strconv.FormatInt(token.ID, 10) + "|" + secret, nil
}

// User is the request guard for API routes: route.Middleware(auth.Via(apitokens.User)).
func User(r *web.Request) (*models.User, error) {
	token, err := Current(r)
	if token == nil || err != nil {
		return nil, err
	}

	user, err := model.Query[models.User]().WhereEq("id", token.UserID).First(r)

	return auth.Found(&user, err)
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

func hashOf(secret string) string {
	sum := sha256.Sum256([]byte(secret))

	return hex.EncodeToString(sum[:])
}
