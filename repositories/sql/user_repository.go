package sql

import (
	"context"

	"go.laravel.com/date"
	"go.laravel.com/hash"
	"go.laravel.com/model"
	"go.laravel.com/pagination"

	"app/models"
)

type CreateUserData struct {
	Name     string
	Email    string
	Password string
}

type UpdateUserData struct {
	Name     string
	Email    string
	Password *string
}

type UserRepository interface {
	Paginate(ctx context.Context, search string, page pagination.Page) (*pagination.Paginator[models.User], error)
	Create(ctx context.Context, data CreateUserData) (models.User, error)
	Update(ctx context.Context, user models.User, data UpdateUserData) (models.User, error)
	Delete(ctx context.Context, user models.User) error
}

type SQLUserRepository struct{}

func NewUserRepository() UserRepository {
	return SQLUserRepository{}
}

func (SQLUserRepository) Paginate(
	ctx context.Context,
	search string,
	page pagination.Page,
) (*pagination.Paginator[models.User], error) {
	query := model.Query[models.User]()

	if search != "" {
		pattern := "%" + search + "%"
		query = query.WhereGroup(func(q *model.Builder[models.User]) *model.Builder[models.User] {
			return q.WhereLike("name", pattern, false).OrWhereLike("email", pattern, false)
		})
	}

	return query.Latest("id").Paginate(ctx, page)
}

func (SQLUserRepository) Create(ctx context.Context, data CreateUserData) (models.User, error) {
	hashedPassword, err := hash.Make(ctx, data.Password)
	if err != nil {
		return models.User{}, err
	}

	now := date.Now(ctx)
	user := models.User{
		Name:            data.Name,
		Email:           data.Email,
		EmailVerifiedAt: &now,
		Password:        hashedPassword,
	}

	if err := model.Create(ctx, &user); err != nil {
		return models.User{}, err
	}

	return user, nil
}

func (SQLUserRepository) Update(
	ctx context.Context,
	user models.User,
	data UpdateUserData,
) (models.User, error) {
	user.Name = data.Name
	if data.Email != user.Email {
		user.Email = data.Email
		user.EmailVerifiedAt = nil
	}
	if data.Password != nil {
		hashedPassword, err := hash.Make(ctx, *data.Password)
		if err != nil {
			return models.User{}, err
		}
		user.Password = hashedPassword
		user.RememberToken = nil
	}

	if err := model.Save(ctx, &user); err != nil {
		return models.User{}, err
	}

	return user, nil
}

func (SQLUserRepository) Delete(ctx context.Context, user models.User) error {
	return model.Delete(ctx, &user)
}
