package models

import (
	"slices"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/model"
)

// AllAbilities is the ability that grants every other one. Tokens from
// POST /api/login carry it, because the user signed in with their password.
const AllAbilities = "*"

// PersonalAccessToken is an API token. Token holds the SHA-256 hash of the
// plain-text token, which is shown to the client once and never stored.
type PersonalAccessToken struct {
	model.Model

	ID         int64              `json:"id"`
	UserID     int64              `json:"user_id"`
	Name       string             `json:"name"`
	Token      string             `json:"-"`
	Abilities  *db.JSON[[]string] `json:"abilities"`
	LastUsedAt *time.Time         `json:"last_used_at"`
	CreatedAt  time.Time          `json:"created_at"`
	UpdatedAt  time.Time          `json:"updated_at"`
}

// AbilityList returns the token's abilities. A token without any can do
// nothing that asks for one.
func (t *PersonalAccessToken) AbilityList() []string {
	if t.Abilities == nil || t.Abilities.V == nil {
		return []string{}
	}

	return t.Abilities.V
}

// Can reports whether the token was given ability, or every ability.
func (t *PersonalAccessToken) Can(ability string) bool {
	list := t.AbilityList()

	return slices.Contains(list, AllAbilities) || slices.Contains(list, ability)
}
