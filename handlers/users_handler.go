package handlers

import (
	"strings"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/repositories/sql"
	"app/usecases"
)

type UserHandler struct {
	userUsecase *usecases.UserUsecase
}

func NewUserHandler(userUsecase *usecases.UserUsecase) *UserHandler {
	return &UserHandler{userUsecase: userUsecase}
}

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

func (h *UserHandler) Index(r *web.Request) *web.Response {
	filters, err := r.Query[UserFilters]()
	if err != nil {
		return web.Fail(err)
	}

	search := strings.TrimSpace(filters.Search)
	paginated, err := h.userUsecase.List(r, search, r.Page(10))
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

func (h *UserHandler) Create(r *web.Request) *web.Response {
	head.Merge(r, head.Head{Title: "Create user"})

	return inertia.Render("users/create", inertia.Props{})
}

func (h *UserHandler) Store(r *web.Request) *web.Response {
	form, err := r.Validate[StoreUser]()
	if err != nil {
		return web.Fail(err)
	}

	_, err = h.userUsecase.Create(r, sql.CreateUserData{
		Name:     form.Name,
		Email:    form.Email,
		Password: form.Password,
	})
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "User created successfully!")

	return web.RedirectRoute("users.index")
}

func (h *UserHandler) Show(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "User details"})

	return inertia.Render("users/show", inertia.Props{"user": user})
}

func (h *UserHandler) Edit(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Edit user"})

	return inertia.Render("users/edit", inertia.Props{"user": user})
}

func (h *UserHandler) Update(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	form := UpdateUser{user: user}
	if err := r.ValidateInto(&form); err != nil {
		return web.Fail(err)
	}

	_, err = h.userUsecase.Update(r, user, sql.UpdateUserData{
		Name:     form.Name,
		Email:    form.Email,
		Password: form.Password,
	})
	if err != nil {
		return web.Fail(err)
	}
	if form.Password != nil {
		if err := revokeAPITokens(r, user.ID); err != nil {
			return web.Fail(err)
		}
	}

	inertia.Flash(r, "toast", "User updated successfully!")

	return web.RedirectRoute("users.index")
}

func (h *UserHandler) Destroy(r *web.Request) *web.Response {
	user, err := model.FromRoute[models.User](r, "user")
	if err != nil {
		return web.Fail(err)
	}

	if err := h.userUsecase.Delete(r, user); err != nil {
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
