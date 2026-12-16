package feature_test

import (
	"net/http"
	"testing"
	"testing/fstest"

	"go.laravel.com/laraveltest"

	"app/bootstrap"
	"app/tests"
)

// No existing test serves public files: this one builds the application
// with embedded files and a base path without public/, as a deployed binary.
func TestEmbeddedPublicFilesServeTheBuild(t *testing.T) {
	files := fstest.MapFS{
		"build/manifest.json": {Data: []byte(`{
			"resources/js/app.ts": {"file": "assets/app-1.js", "imports": ["_shared-2.js"], "css": ["assets/app-3.css"], "isEntry": true},
			"_shared-2.js": {"file": "assets/shared-2.js"},
			"resources/js/pages/auth/login.svelte": {"file": "assets/Login-4.js", "imports": ["_shared-2.js"], "isDynamicEntry": true}
		}`)},
		"build/assets/app-1.js": {Data: []byte("console.log('app')")},
		"favicon.ico":           {Data: []byte("icon")},
	}
	client := tests.NewWith(t, bootstrap.Options(files), laraveltest.Env(map[string]string{
		"APP_BASE_PATH": t.TempDir(),
	}))

	client.Get("/login").
		AssertOK().
		AssertSeeHTML(`<link rel="stylesheet" href="/build/assets/app-3.css">`).
		AssertSeeHTML(`<link rel="modulepreload" href="/build/assets/shared-2.js">`).
		AssertSeeHTML(`<script type="module" src="/build/assets/app-1.js"></script>`).
		AssertSeeHTML(`<script type="module" src="/build/assets/Login-4.js"></script>`)

	client.Get("/build/assets/app-1.js").
		AssertOK().
		AssertSee("console.log('app')").
		AssertHeader("Cache-Control", "public, max-age=31536000, immutable")

	client.Get("/favicon.ico").
		AssertOK().
		AssertSee("icon").
		AssertHeaderMissing("Cache-Control")

	client.WithHeader("X-Inertia", "true").WithHeader("X-Inertia-Version", "stale").
		Get("/login").
		AssertStatus(http.StatusConflict)
}
