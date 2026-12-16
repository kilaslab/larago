package handlers

import (
	"strings"

	"go.laravel.com/auth" // @lgs verification
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

// ProfileHandler shows the signed-in user's profile page and saves their
// name and email.
type ProfileHandler struct{}

func NewProfileHandler() *ProfileHandler {
	return &ProfileHandler{}
}

type UpdateProfileForm struct {
	Name  string `json:"name"`
	Email string `json:"email" transform:"lowercase"`
}

func (f *UpdateProfileForm) Rules(r *web.Request) (validation.Rules, error) {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]().Ignore(models.CurrentUser(r))),
	), nil
}

func (h *ProfileHandler) Show(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Profile"})

	// sessions is null when the session driver can't list them.
	var sessions any
	if list, ok, err := browserSessions(r); err != nil {
		return web.Fail(err)
	} else if ok {
		sessions = list
	}

	props := inertia.Props{"sessions": sessions}

	// @lgs-if two-factor
	user := models.CurrentUser(r)
	setup, err := twoFactorSetup(r, user)
	if err != nil {
		return web.Fail(err)
	}
	props["twoFactor"] = inertia.Props{
		"enabled": user.HasTwoFactor(),
		"pending": setup != nil,
		"setup":   setup,
	}
	// @lgs-end

	return inertia.Render("Profile/Show", props)
}

func (h *ProfileHandler) Update(r *web.Request) *web.Response {
	form, err := r.Validate[UpdateProfileForm]()
	if err != nil {
		return web.Fail(err)
	}

	user := models.CurrentUser(r)
	values := db.Values{"name": strings.TrimSpace(form.Name), "email": form.Email}
	// @lgs-if verification
	// A new address is unverified until its owner opens the link sent to it.
	emailChanged := form.Email != user.Email
	if emailChanged {
		values["email_verified_at"] = nil
	}
	// @lgs-end

	if err := model.Update(r, user, values); err != nil {
		return web.Fail(err)
	}

	// @lgs-if verification
	if emailChanged {
		if err := auth.SendVerificationLink(r, user); err != nil {
			r.Report(err)
			inertia.Flash(r, "toast", "Profile saved. We couldn't send the verification link. Ask for a new one.")

			return web.Back()
		}
		inertia.Flash(r, "toast", "Profile saved. We've sent a verification link to your new email address.")

		return web.Back()
	}
	// @lgs-end

	inertia.Flash(r, "toast", "Profile saved.")

	return web.Back()
}

// ProfilePhotoHandler stores and removes the signed-in user's profile photo.
type ProfilePhotoHandler struct{}

func NewProfilePhotoHandler() *ProfilePhotoHandler {
	return &ProfilePhotoHandler{}
}

// ProfilePhotoMaxKilobytes caps the size of a profile photo upload.
const ProfilePhotoMaxKilobytes = 1024

type UpdateProfilePhotoForm struct {
	Photo *web.Upload `json:"photo"`
}

func (f *UpdateProfilePhotoForm) Rules() validation.Rules {
	// Image checks the file's bytes, not its name, and accepts only JPEG,
	// PNG, GIF, BMP and WebP, so an SVG or HTML file can never be stored.
	return validation.For(f,
		rule.Field(&f.Photo, rule.Required, rule.Image, rule.Max(ProfilePhotoMaxKilobytes)),
	)
}

func (h *ProfilePhotoHandler) Update(r *web.Request) *web.Response {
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

	inertia.Flash(r, "toast", "Profile photo updated.")

	return web.Back()
}

func (h *ProfilePhotoHandler) Destroy(r *web.Request) *web.Response {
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

	inertia.Flash(r, "toast", "Profile photo removed.")

	return web.Back()
}
