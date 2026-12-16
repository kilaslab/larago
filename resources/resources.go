package resources

import (
	"bytes" // @lgs terms
	"embed"
	"io/fs"

	"github.com/yuin/goldmark" // @lgs terms
)

//go:embed views
var files embed.FS

var Views, _ = fs.Sub(files, "views")

// @lgs-if terms

// markdown holds the terms of service and the privacy policy.
//
//go:embed markdown
var markdown embed.FS

// MarkdownHTML renders a file from resources/markdown as HTML. The files come
// with the app, so their HTML is trusted; never render user input this way.
func MarkdownHTML(file string) (string, error) {
	source, err := fs.ReadFile(markdown, "markdown/"+file)
	if err != nil {
		return "", err
	}

	var html bytes.Buffer
	if err := goldmark.Convert(source, &html); err != nil {
		return "", err
	}

	return html.String(), nil
}

// @lgs-end
