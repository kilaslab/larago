package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addProfilePhotoPathToUsersTable(ctx context.Context) error {
	return schema.Alter(ctx, "users", func(table *schema.Blueprint) {
		table.String("profile_photo_path").Nullable()
	})
}
