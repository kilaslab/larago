package migrations

import (
	"context"

	"go.laravel.com/db"
	"go.laravel.com/schema"
)

func addAbilitiesToPersonalAccessTokensTable(ctx context.Context) error {
	if err := schema.Alter(ctx, "personal_access_tokens", func(table *schema.Blueprint) {
		table.JSON("abilities").Nullable()
	}); err != nil {
		return err
	}

	// Tokens made before permissions existed keep the full access they had.
	_, err := db.Table("personal_access_tokens").WhereNull("abilities").Update(ctx, db.Values{"abilities": db.NewJSON([]string{"*"})})

	return err
}
