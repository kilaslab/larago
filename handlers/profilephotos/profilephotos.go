// Package profilephotos stores and removes the signed-in user's profile
// photo.
package profilephotos

import (
	"go.laravel.com/db"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// MaxKilobytes caps the size of a profile photo upload.
const MaxKilobytes = 1024

type UpdateProfilePhotoForm struct {
	Photo *web.Upload `json:"photo"`
}

func (f *UpdateProfilePhotoForm) Rules() validation.Rules {
	// Image checks the file's bytes, not its name, and accepts only JPEG,
	// PNG, GIF, BMP and WebP, so an SVG or HTML file can never be stored.
	return validation.For(f,
		rule.Field(&f.Photo, rule.Required, rule.Image, rule.Max(MaxKilobytes)),
	)
}

func Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateProfilePhotoForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	disk := storage.Use(models.ProfilePhotoDisk)
	// Store picks a random name and an extension that matches the bytes.
	path, err := form.Photo.Store(r, disk, "profile-photos")
	if err != nil {
		return web.Fail(err)
	}

	previous := user.ProfilePhotoPath
	if err := model.Update(r, user, db.Values{"profile_photo_path": path}); err != nil {
		_ = disk.Delete(r, path)

		return web.Fail(err)
	}
	if previous != nil {
		if err := disk.Delete(r, *previous); err != nil {
			r.Report(err)
		}
	}

	inertia.Flash(r, "toast", "Profile photo updated.") // @lgs-swap views: r.Session().Flash("toast", "Profile photo updated.")

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.ProfilePhotoPath == nil {
		return web.Back()
	}

	path := *user.ProfilePhotoPath
	if err := model.Update(r, user, db.Values{"profile_photo_path": nil}); err != nil {
		return web.Fail(err)
	}
	if err := storage.Use(models.ProfilePhotoDisk).Delete(r, path); err != nil {
		r.Report(err)
	}

	inertia.Flash(r, "toast", "Profile photo removed.") // @lgs-swap views: r.Session().Flash("toast", "Profile photo removed.")

	return web.Back()
}
