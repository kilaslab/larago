package integration_test

import (
	"net/url" // @lgs ui
	"os"
	"testing"

	"go.laravel.com/laraveltest"

	"app/database/factories" // @lgs ui
)

// redisClient starts the application on Redis, or skips the test when no
// Redis server was named in the shell.
func redisClient(t *testing.T, env map[string]string, with ...laraveltest.Option) *laraveltest.Client {
	t.Helper()
	if os.Getenv("REDIS_URL") == "" {
		t.Skip("REDIS_URL is not set")
	}
	return newClient(t, append([]laraveltest.Option{laraveltest.Env(env)}, with...)...)
}

func TestTheRedisCacheStore(t *testing.T) {
	client := redisClient(t, map[string]string{"CACHE_STORE": "redis"})
	exerciseCache(t, client.Context())
}

func TestTheRedisQueue(t *testing.T) {
	client := redisClient(t, nil, laraveltest.Queue("redis"))
	exerciseQueue(t, client, "redis")
}

// @lgs-if ui
func TestSessionsLiveInRedis(t *testing.T) {
	client := redisClient(t, map[string]string{"SESSION_DRIVER": "redis"})
	user := client.Create(factories.User)

	client.Post("/login", url.Values{
		"email":    {user.Email},
		"password": {"password"},
	}).AssertRedirect("/dashboard").AssertAuthenticatedAs(&user)

	client.Get("/dashboard").AssertOK().AssertProp("auth.user.id", user.ID) // @lgs-swap views: client.Get("/dashboard").AssertOK().AssertSee(user.Name)
}

// @lgs-end
