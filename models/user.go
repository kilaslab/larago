package models

import (
	"context"
	"strconv"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/crypt" // @lgs two-factor
	"go.laravel.com/mail"
	"go.laravel.com/model"   // @lgs dashboard
	"go.laravel.com/storage" // @lgs ui
)

// @lgs-if ui
// ProfilePhotoDisk is the storage disk that holds profile photos. The public
// disk serves its files at /storage.
const ProfilePhotoDisk = "public"

// @lgs-end

type User struct {
	ID                int64      `json:"id"`
	UserAccessLevelID *int64     `json:"user_access_level_id"` // @lgs dashboard
	Name              string     `json:"name"`
	Email             string     `json:"email"`
	EmailVerifiedAt   *time.Time `json:"email_verified_at"`
	Password          string     `json:"-"`
	RememberToken     *string    `json:"-"`
	ProfilePhotoPath  *string    `json:"-"`                                 // @lgs ui
	ProfilePhotoURL   string     `json:"profile_photo_url,omitzero" db:"-"` // @lgs ui
	// @lgs-if two-factor
	TwoFactorSecret        *crypt.Encrypted[string]   `json:"-"`
	TwoFactorRecoveryCodes *crypt.Encrypted[[]string] `json:"-"`
	TwoFactorConfirmedAt   *time.Time                 `json:"-"`
	// @lgs-end
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`

	UserAccessLevel *UserAccessLevel `json:"user_access_level,omitzero" model:"belongs_to"` // @lgs dashboard
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

// @lgs-if ui

// WithPhotoURL fills ProfilePhotoURL from the stored photo, for pages that
// show the user's photo.
func (u *User) WithPhotoURL(ctx context.Context) (*User, error) {
	if u == nil || u.ProfilePhotoPath == nil {
		return u, nil
	}
	url, err := storage.Use(ProfilePhotoDisk).URL(ctx, *u.ProfilePhotoPath)
	if err != nil {
		return nil, err
	}
	u.ProfilePhotoURL = url

	return u, nil
}

// @lgs-end

// @lgs-if dashboard
// IsAdmin reports whether the user's access level is AdminLevel or higher.
func (u *User) IsAdmin(ctx context.Context) (bool, error) {
	if u == nil || u.UserAccessLevelID == nil {
		return false, nil
	}

	return model.Query[UserAccessLevel]().
		WhereEq("id", *u.UserAccessLevelID).
		WhereGe("level", AdminLevel).
		Exists(ctx)
}

// @lgs-end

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

// @lgs-if verification

func (u User) HasVerifiedEmail() bool {
	return u.EmailVerifiedAt != nil
}

func (u User) EmailForVerification() string {
	return u.Email
}

// @lgs-end

// @lgs-if two-factor

// HasTwoFactor reports whether the user finished setting up two-factor
// authentication, so logins must ask for a code.
func (u User) HasTwoFactor() bool {
	return u.TwoFactorConfirmedAt != nil && u.TwoFactorSecret != nil && u.TwoFactorSecret.Value != ""
}

// @lgs-end
