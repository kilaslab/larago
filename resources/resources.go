package resources

import (
	"embed"
	"io/fs"
)

//go:embed views
var files embed.FS

var Views, _ = fs.Sub(files, "views")

// @lgs-if terms

// Markdown holds the terms of service and the privacy policy.
//
//go:embed markdown
var markdown embed.FS

var Markdown, _ = fs.Sub(markdown, "markdown")

// @lgs-end
