package privacypolicy

import (
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/resources"
)

// Show renders resources/markdown/policy.md.
func Show(r *web.Request) *web.Response {
	html, err := resources.MarkdownHTML("policy.md")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Privacy Policy"})

	return inertia.Render("legal/show", inertia.Props{"document": html})
}
