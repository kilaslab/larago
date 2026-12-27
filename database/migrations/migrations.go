package migrations

import (
	"go.laravel.com/ai" // @lgs ai
	"go.laravel.com/db"
)

var All = []db.Migration{
	{Name: "0001_01_01_000000_create_users_table", Run: createUsersTable},
	{Name: "0001_01_01_000001_create_cache_table", Run: createCacheTable},
	{Name: "0001_01_01_000002_create_jobs_table", Run: createJobsTable},
	{Name: "2026_12_03_123220_create_user_access_levels_table", Run: createUserAccessLevelsTable},                       // @lgs dashboard
	{Name: "2026_12_03_123225_add_user_access_level_id_to_users_table", Run: addUserAccessLevelIdToUsersTable},          // @lgs dashboard
	{Name: "2026_12_03_125228_create_sidebar_menus_table", Run: createSidebarMenusTable},                                // @lgs dashboard
	{Name: "2026_12_03_125237_create_sidebar_menu_user_access_level_table", Run: createSidebarMenuUserAccessLevelTable}, // @lgs dashboard
	{Name: "2026_12_15_000000_create_personal_access_tokens_table", Run: createPersonalAccessTokensTable},
	{Name: "2026_12_16_000000_add_profile_photo_path_to_users_table", Run: addProfilePhotoPathToUsersTable}, // @lgs ui
	{Name: "2026_12_16_000001_add_two_factor_columns_to_users_table", Run: addTwoFactorColumnsToUsersTable}, // @lgs two-factor
	{Name: "2026_12_16_000002_add_abilities_to_personal_access_tokens_table", Run: addAbilitiesToPersonalAccessTokensTable},
	{Name: "2026_12_27_000000_create_ai_tables", Run: ai.CreateTables}, // @lgs ai
}
