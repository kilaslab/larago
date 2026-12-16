package currentuser

import (
	"go.laravel.com/web"

	"app/models"
)

// Show returns the user the API token belongs to.
func Show(r *web.Request) *web.Response {
	return web.JSON(models.CurrentUser(r))
}
