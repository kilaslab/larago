package terms

import (
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/resources"
)

// Show renders resources/markdown/terms.md.
func Show(r *web.Request) *web.Response {
	html, err := resources.MarkdownHTML("terms.md")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Terms of Service"})

	return inertia.Render("legal/show", inertia.Props{"document": html})
}
