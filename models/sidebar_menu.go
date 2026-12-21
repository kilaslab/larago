package models

import (
	"time"

	"go.laravel.com/model"
)

type SidebarMenu struct {
	model.Model

	ID           int64     `json:"id"`
	ParentID     *int64    `json:"parent_id"`
	Label        string    `json:"label"`
	Href         string    `json:"href"`
	Icon         string    `json:"icon" db:",default"`
	ActivePrefix *string   `json:"active_prefix"`
	SortOrder    int       `json:"sort_order" db:",default"`
	IsActive     bool      `json:"is_active" db:",default"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`

	Parent           *SidebarMenu      `json:"parent,omitzero" model:"belongs_to,foreign_key=parent_id"`
	Children         []SidebarMenu     `json:"children,omitzero" model:"has_many,foreign_key=parent_id"`
	UserAccessLevels []UserAccessLevel `json:"user_access_levels,omitzero" model:"belongs_to_many"`
}

// InMenuOrder sorts menus as the sidebar shows them.
func InMenuOrder(q *model.Builder[SidebarMenu]) *model.Builder[SidebarMenu] {
	return q.OrderBy("sort_order").OrderBy("id")
}
