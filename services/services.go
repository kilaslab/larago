package services

import (
	"context"

	laravel "go.laravel.com"
	"go.laravel.com/config"

	"app/services/mongodb" // @lgs mongo
)

// Services holds application-wide clients. Reach them with services.From(ctx).
type Services struct {
	Mongo *mongodb.Mongo // @lgs mongo
	AI    AI             // @lgs ai
}

func New(env *config.Env, app *laravel.App) Services {
	return Services{
		Mongo: mongodb.New(env.String("MONGO_URL", ""), env.String("MONGO_DATABASE", "app")), // @lgs mongo
		AI:    newAI(env),                                                                    // @lgs ai
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
