package bootstrap

import (
	"io/fs"
	"os"

	laravel "go.laravel.com"
	"go.laravel.com/auth" // @lgs ui
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/mysql"    // @lgs mysql
	"go.laravel.com/db/postgres" // @lgs postgres
	"go.laravel.com/db/sqlite"   // @lgs sqlite | playwright
	"go.laravel.com/inertia"     // @lgs inertia
	"go.laravel.com/web"         // @lgs inertia

	"app/actions" // @lgs dashboard
	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/jobs"
	"app/listeners"
	"app/models" // @lgs ui
	"app/resources"
	"app/routes"
	"app/services"
)

// Options builds the application. public is the embedded public directory
// that the binary serves when the directory is missing on disk; pass nil to
// serve public files from disk only, as tests do.
func Options(public fs.FS) laravel.Options {
	embedded, err := newEmbeddedPublic(public)
	if err != nil {
		panic(err)
	}

	options := laravel.Options{
		Configure: createStorageDirs,
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			if embedded != nil {
				m.Global.Append(embedded)
			}

			m.Web.Append(auth.Session[models.User]{}) // @lgs ui

			// @lgs-if inertia
			pages := inertia.Middleware{
				Share:          share,
				ErrorPage:      "error",
				EncryptHistory: true,
			}
			if embedded != nil {
				pages.Version = embedded.version
			}
			m.Web.Append(pages)
			// @lgs-end
		},
		Views: resources.Views,

		// Every listed driver is compiled in, so DATABASE_URL alone picks the
		// database: sqlite:, postgres://, mysql:// or mariadb://.
		Drivers: []db.Driver{
			sqlite.Driver,   // @lgs sqlite | playwright
			postgres.Driver, // @lgs postgres
			mysql.Driver,    // @lgs mysql
		},
		Migrations: migrations.All,
		Schema:     schema.Dumps,
		Seeders:    seeders.All,

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
	if embedded != nil {
		options.ViewFuncs = embedded.viewFuncs
	}

	return options
}

// @lgs-if inertia
func share(r *web.Request) (inertia.Props, error) {
	user, err := models.CurrentUser(r).WithPhotoURL(r)
	if err != nil {
		return nil, err
	}
	props := inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
		"auth":   inertia.Props{"user": user},
	}

	// @lgs-if dashboard
	sidebarMenus, err := actions.ActiveSidebarMenus(r, models.CurrentUser(r))
	if err != nil {
		return nil, err
	}
	props["sidebarMenus"] = sidebarMenus
	// @lgs-end

	return props, nil
}

// @lgs-end

// createStorageDirs makes the storage directories that a binary deployed to
// an empty folder lacks. SQLite creates its file only inside a directory that
// exists. A failure here shows up as the clearer error of whatever then
// opens the missing path, so it is not reported twice.
func createStorageDirs(cfg *config.Config, _ *config.Env) {
	for _, dir := range []string{"app/private", "app/public", "framework/sessions", "logs"} {
		_ = os.MkdirAll(cfg.App.StoragePath(dir), 0o755)
	}
}
