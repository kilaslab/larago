package models

import (
	"time"

	"go.laravel.com/model"
)

// AdminLevel is the lowest access level that may open the admin screens:
// users, access levels and sidebar menus.
const AdminLevel = 50

type UserAccessLevel struct {
	model.Model

	ID          int64     `json:"id"`
	Name        string    `json:"name"`
	Slug        string    `json:"slug"`
	Description *string   `json:"description"`
	Level       int       `json:"level" db:",default"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	Users        []User        `json:"users,omitzero" model:"has_many"`
	SidebarMenus []SidebarMenu `json:"sidebar_menus,omitzero" model:"belongs_to_many"`
}

// InLevelOrder sorts access levels from the lowest level up.
func InLevelOrder(q *model.Builder[UserAccessLevel]) *model.Builder[UserAccessLevel] {
	return q.OrderBy("level").OrderBy("id")
}
