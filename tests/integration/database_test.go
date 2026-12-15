package integration_test

import (
	"context"
	"testing"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/queue"

	"app/models"
)

// Migrations run once per test database (RefreshDatabase), so reaching the
// tables proves they ran on this driver.
func TestMigrationsCreateEveryTable(t *testing.T) {
	client := newClient(t)
	ctx := client.Context()

	for _, table := range []string{"users", "cache", "cache_locks", "jobs", "failed_jobs"} {
		if _, err := db.Table(table).Count(ctx); err != nil {
			t.Errorf("table %s: %v", table, err)
		}
	}
}

func TestUsersCanBeCreatedReadUpdatedAndDeleted(t *testing.T) {
	client := newClient(t)
	ctx := client.Context()

	user := models.User{Name: "Ada", Email: "ada@example.com", Password: "not-a-real-hash"}
	if err := model.Create(ctx, &user); err != nil {
		t.Fatal(err)
	}
	if user.ID == 0 || user.CreatedAt.IsZero() {
		t.Fatalf("expected the key and timestamps to be read back, got %+v", user)
	}

	found, err := model.Find[models.User](ctx, user.ID)
	if err != nil || found.Email != "ada@example.com" {
		t.Fatalf("find: %+v, %v", found, err)
	}

	if err := model.Update(ctx, &found, db.Values{"name": "Ada Lovelace"}); err != nil {
		t.Fatal(err)
	}
	again, err := model.Query[models.User]().WhereEq("email", "ada@example.com").First(ctx)
	if err != nil || again.Name != "Ada Lovelace" {
		t.Fatalf("update: %+v, %v", again, err)
	}

	if err := model.Delete(ctx, &again); err != nil {
		t.Fatal(err)
	}
	client.AssertDatabaseMissing("users", map[string]any{"email": "ada@example.com"})
}

func TestTheDatabaseCacheStore(t *testing.T) {
	client := newClient(t, laraveltest.Env(map[string]string{"CACHE_STORE": "database"}))
	exerciseCache(t, client.Context())
}

func TestTheDatabaseQueue(t *testing.T) {
	client := newClient(t, laraveltest.Queue("database"))
	exerciseQueue(t, client, "database")
	client.AssertDatabaseCount("jobs", 0)
}

// exerciseCache checks the calls an app makes most against the default store.
func exerciseCache(t *testing.T, ctx context.Context) {
	t.Helper()
	key := uniqueKey(t, "greeting")

	if err := cache.Put(ctx, key, "hello", time.Minute); err != nil {
		t.Fatal(err)
	}
	if got, ok, err := cache.Get[string](ctx, key); err != nil || !ok || got != "hello" {
		t.Fatalf("get: %q %v %v", got, ok, err)
	}

	calls := 0
	compute := func(context.Context) (int, error) { calls++; return 42, nil }
	for range 2 {
		if got, err := cache.Remember(ctx, key+":remember", time.Minute, compute); err != nil || got != 42 {
			t.Fatalf("remember: %d %v", got, err)
		}
	}
	if calls != 1 {
		t.Fatalf("expected Remember to compute once, computed %d times", calls)
	}

	if n, err := cache.IncrementOrAdd(ctx, key+":hits", 1, time.Minute); err != nil || n != 1 {
		t.Fatalf("increment: %d %v", n, err)
	}
	if n, _, err := cache.Increment(ctx, key+":hits", 2); err != nil || n != 3 {
		t.Fatalf("increment: %d %v", n, err)
	}

	if err := cache.Forget(ctx, key); err != nil {
		t.Fatal(err)
	}
	if ok, err := cache.Has(ctx, key); err != nil || ok {
		t.Fatalf("expected the key to be forgotten: %v %v", ok, err)
	}

	if err := cache.Put(ctx, key+":short", "soon gone", time.Second); err != nil {
		t.Fatal(err)
	}
	time.Sleep(2100 * time.Millisecond)
	if ok, err := cache.Has(ctx, key+":short"); err != nil || ok {
		t.Fatalf("expected the key to expire after its TTL: %v %v", ok, err)
	}
}

// exerciseQueue pushes a job, checks that it waits in the queue, then runs a
// worker and checks that the job ran and left the queue.
func exerciseQueue(t *testing.T, client *laraveltest.Client, connection string) {
	t.Helper()
	ctx := client.Context()
	key := uniqueKey(t, connection)

	if _, err := queue.Dispatch(ctx, RecordJob{Key: key}); err != nil {
		t.Fatal(err)
	}
	if wasHandled(key) {
		t.Fatal("expected the job to wait for a worker, but it ran when dispatched")
	}
	if sizes, ok, err := queue.From(ctx).Sizes(ctx, connection, "default"); err != nil {
		t.Fatal(err)
	} else if ok && sizes.Pending < 1 {
		t.Fatalf("expected a pending job, got %+v", sizes)
	}

	client.Command("queue:work --stop-when-empty").AssertSuccessful()

	if !wasHandled(key) {
		t.Fatal("expected the worker to run the job")
	}
	if sizes, ok, err := queue.From(ctx).Sizes(ctx, connection, "default"); err != nil {
		t.Fatal(err)
	} else if ok && sizes.Total() != 0 {
		t.Fatalf("expected an empty queue, got %+v", sizes)
	}
}
