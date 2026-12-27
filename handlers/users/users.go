package users

import (
	"strings"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

type UserFilters struct {
	Search string `json:"search"`
}

type StoreUser struct {
	Name     string `json:"name"`
	Email    string `json:"email" transform:"lowercase"`
	Password string `json:"password"`
}

func (f *StoreUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]()),
		rule.Field(&f.Password, rule.Required, rule.Min(8)),
	)
}

type UpdateUser struct {
	Name     string  `json:"name"`
	Email    string  `json:"email" transform:"lowercase"`
	Password *string `json:"password"`
	user     models.User
}

func (f *UpdateUser) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(255)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]().Ignore(f.user)),
		rule.Field(&f.Password, rule.Min(8)),
	)
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[UserFilters]()
	if err != nil {
		return web.Fail(err)
	}

	search := strings.TrimSpace(filters.Search)
	paginated, err := model.Query[models.User]().
		When(search != "", func(q *model.Builder[models.User]) *model.Builder[models.User] {
			pattern := "%" + search + "%"
			return q.WhereGroup(func(q *model.Builder[models.User]) *model.Builder[models.User] {
				return q.WhereLike("name", pattern, false).OrWhereLike("email", pattern, false)
			})
		}).
		Latest("id").
		Paginate(r, r.Page(10))
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Users"})

	return inertia.Render("users/index", inertia.Props{
		"users": paginated,
		"filters": map[string]string{
			"search": search,
		},
	})
}

func Create(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Create user"})

	return inertia.Render("users/create", inertia.Props{})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreUser]()
	if err != nil {
		return web.Fail(err)
	}

	if _, err := actions.CreateUser(r, form.Name, form.Email, form.Password); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "User created successfully!")

	return web.RedirectRoute("users.index")
}

func Show(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "User details"})

	return inertia.Render("users/show", inertia.Props{"user": user})
}

func Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Edit user"})

	return inertia.Render("users/edit", inertia.Props{"user": user})
}

func Update(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	form := UpdateUser{user: user}
	if err := r.ValidateInto(&form); err != nil {
		return web.Fail(err)
	}

	if err := actions.UpdateUser(r, user, form.Name, form.Email, form.Password); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "User updated successfully!")

	return web.RedirectRoute("users.index")
}

func Destroy(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	// @lgs-if ai
	// Before the user, so the admin can try again when this fails.
	if err := actions.DeleteAssistantChats(r, user.ID); err != nil {
		return web.Fail(err)
	}
	// @lgs-end
	if err := model.Delete(r, &user); err != nil {
		return web.Fail(err)
	}
	if user.ProfilePhotoPath != nil {
		if err := storage.Use(models.ProfilePhotoDisk).Delete(r, *user.ProfilePhotoPath); err != nil {
			r.Report(err)
		}
	}

	inertia.Flash(r, "toast", "User deleted successfully.")

	return web.RedirectRoute("users.index")
}
