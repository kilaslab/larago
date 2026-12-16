package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func addAbilitiesToPersonalAccessTokensTable(ctx context.Context) error {
	return schema.Alter(ctx, "personal_access_tokens", func(table *schema.Blueprint) {
		table.JSON("abilities").Nullable()
	})
}
