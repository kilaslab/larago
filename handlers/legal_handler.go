package handlers

import (
	"bytes"
	"io/fs"

	"github.com/yuin/goldmark"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/resources"
)

// TermsOfServiceHandler shows resources/markdown/terms.md.
type TermsOfServiceHandler struct{}

func NewTermsOfServiceHandler() *TermsOfServiceHandler {
	return &TermsOfServiceHandler{}
}

func (h *TermsOfServiceHandler) Show(r *web.Request) *web.Response {
	return legalPage(r, "terms.md", "Terms of Service")
}

// PrivacyPolicyHandler shows resources/markdown/policy.md.
type PrivacyPolicyHandler struct{}

func NewPrivacyPolicyHandler() *PrivacyPolicyHandler {
	return &PrivacyPolicyHandler{}
}

func (h *PrivacyPolicyHandler) Show(r *web.Request) *web.Response {
	return legalPage(r, "policy.md", "Privacy Policy")
}

// legalPage renders a Markdown file as HTML for the page. The files come
// with the app, so their HTML is trusted; never render user input this way.
func legalPage(r *web.Request, file, title string) *web.Response {
	source, err := fs.ReadFile(resources.Markdown, file)
	if err != nil {
		return web.Fail(err)
	}

	var html bytes.Buffer
	if err := goldmark.Convert(source, &html); err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: title})

	return inertia.Render("legal/show", inertia.Props{"document": html.String()})
}
