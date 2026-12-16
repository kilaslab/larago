package actions

import (
	"context"
	"crypto/rand"

	"go.laravel.com/auth"
	"go.laravel.com/date" // @lgs dashboard
	"go.laravel.com/db"
	"go.laravel.com/hash" // @lgs dashboard
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

// RotateRememberToken gives the signed-in user a new remember token, so no
// "remember me" cookie issued before now can sign anyone in again, then signs
// this browser in afresh: a new session ID and, if it was remembered, a new
// cookie.
func RotateRememberToken(r *web.Request) error {
	user := models.CurrentUser(r)
	if err := model.Update(r, user, db.Values{"remember_token": rand.Text() + rand.Text()}); err != nil {
		return err
	}
	_, err := r.Cookie("remember_web")

	return auth.Login(r, user, err == nil)
}

// RevokeAPITokens deletes every API token of the user, for the actions that
// promise to sign them out everywhere.
func RevokeAPITokens(ctx context.Context, userID int64) error {
	_, err := db.Table("personal_access_tokens").WhereEq("user_id", userID).Delete(ctx)

	return err
}

// @lgs-if dashboard

// CreateUser adds a user from the admin screens. An admin vouches for the
// address, so it starts verified.
func CreateUser(ctx context.Context, name, email, password string) (models.User, error) {
	hashed, err := hash.Make(ctx, password)
	if err != nil {
		return models.User{}, err
	}

	now := date.Now(ctx)
	user := models.User{
		Name:            name,
		Email:           email,
		EmailVerifiedAt: &now,
		Password:        hashed,
	}
	if err := model.Create(ctx, &user); err != nil {
		return models.User{}, err
	}

	return user, nil
}

// UpdateUser saves a user from the admin screens. A new address is not
// verified yet, and a new password ends the user's "remember me" cookies and
// API tokens.
func UpdateUser(ctx context.Context, user models.User, name, email string, password *string) error {
	user.Name = name
	if email != user.Email {
		user.Email = email
		user.EmailVerifiedAt = nil
	}
	if password != nil {
		hashed, err := hash.Make(ctx, *password)
		if err != nil {
			return err
		}
		user.Password = hashed
		user.RememberToken = nil
	}

	if err := model.Save(ctx, &user); err != nil {
		return err
	}
	if password != nil {
		return RevokeAPITokens(ctx, user.ID)
	}

	return nil
}

// @lgs-end
