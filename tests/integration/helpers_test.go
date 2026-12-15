// Package integration_test proves that the drivers this project was
// scaffolded with work against a real server: the SQL database that
// DATABASE_URL names, the cache, the queue and, when picked, Redis.
//
// Run them like any other test:
//
//	go test ./tests/integration/...
//
// The Redis tests run only when REDIS_URL is set in the shell, so a plain
// `go test ./...` without a Redis server still passes. `docker compose up -d`
// starts every server this project uses.
package integration_test

import (
	"context"
	"sync"
	"testing"
	"time"

	"go.laravel.com/laraveltest"

	"app/bootstrap"
	"app/tests"
)

// RecordJob is a job that only this package dispatches. It marks its key as
// handled, so a test can see that a worker really ran it.
type RecordJob struct {
	Key string
}

var handled sync.Map

func (j RecordJob) Handle(ctx context.Context) error {
	handled.Store(j.Key, true)
	return nil
}

func wasHandled(key string) bool {
	_, ok := handled.Load(key)
	return ok
}

// newClient starts the application with RecordJob registered, so a worker
// started by the test can find the job's type.
func newClient(t *testing.T, with ...laraveltest.Option) *laraveltest.Client {
	t.Helper()
	options := bootstrap.Options(nil)
	options.Jobs = append(options.Jobs, RecordJob{})
	return tests.NewWith(t, options, with...)
}

// uniqueKey keeps keys apart between test runs that share a server.
func uniqueKey(t *testing.T, name string) string {
	return name + ":" + t.Name() + ":" + time.Now().Format("150405.000000000")
}
