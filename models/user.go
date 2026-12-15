package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/mail"
)

type User struct {
	ID                int64      `json:"id"`
	UserAccessLevelID *int64     `json:"user_access_level_id"` // @lgs dashboard
	Name              string     `json:"name"`
	Email             string     `json:"email"`
	EmailVerifiedAt   *time.Time `json:"email_verified_at"`
	Password          string     `json:"-"`
	RememberToken     *string    `json:"-"`
	CreatedAt         time.Time  `json:"created_at"`
	UpdatedAt         time.Time  `json:"updated_at"`

	UserAccessLevel *UserAccessLevel `json:"user_access_level,omitzero" model:"belongs_to"` // @lgs dashboard
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

func (u User) MailAddress() mail.Address {
	return mail.Address{Name: u.Name, Email: u.Email}
}

func (u User) AuthIdentifier() string {
	return strconv.FormatInt(u.ID, 10)
}

func (u User) AuthPassword() string {
	return u.Password
}

func (u User) AuthRememberToken() string {
	if u.RememberToken == nil {
		return ""
	}

	return *u.RememberToken
}
