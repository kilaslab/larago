// Package account deletes the signed-in user's account.
package account

import (
	"context"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type DeleteAccountForm struct {
	Password string `json:"password"`
}

func (f *DeleteAccountForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Required, auth.CurrentPassword),
	)
}

// Destroy deletes the user with their API tokens, their stored sessions and
// their profile photo, after checking their password, and signs them out.
func Destroy(r *web.Request) *web.Response {
	if _, err := r.Validate[DeleteAccountForm](); err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	// Logout first: it rotates the remember token while the row still exists
	// and gives this browser a fresh, empty session.
	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	err := db.Transaction(r, func(ctx context.Context) error {
		if err := actions.RevokeAPITokens(ctx, user.ID); err != nil {
			return err
		}
		// @lgs-if ai
		if err := actions.DeleteAssistantChats(ctx, user.ID); err != nil {
			return err
		}
		// @lgs-end

		return model.Delete(ctx, user)
	})
	if err != nil {
		return web.Fail(err)
	}

	if cfg := config.From(r).Session; cfg.Driver == "database" {
		var ctx context.Context = r
		if cfg.Connection != "" {
			ctx = db.Connection(r, cfg.Connection)
		}
		// The account is already gone, so a failure here is only reported.
		if _, err := db.Table(cfg.Table).WhereEq("user_id", user.ID).Delete(ctx); err != nil {
			r.Report(err)
		}
	}
	if user.ProfilePhotoPath != nil {
		if err := storage.Use(models.ProfilePhotoDisk).Delete(r, *user.ProfilePhotoPath); err != nil {
			r.Report(err)
		}
	}

	inertia.ClearHistory(r)                                      // @lgs !views
	inertia.Flash(r, "status", "Your account has been deleted.") // @lgs-swap views: r.Session().Flash("status", "Your account has been deleted.")

	return web.RedirectRoute("login")
}
