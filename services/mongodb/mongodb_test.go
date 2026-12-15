package mongodb_test

import (
	"context"
	"errors"
	"os"
	"testing"
	"time"

	"go.mongodb.org/mongo-driver/v2/bson"

	"app/services/mongodb"
)

func TestAnEmptyURLIsNotConfigured(t *testing.T) {
	m := mongodb.New("", "app")
	if m.Configured() {
		t.Fatal("expected an empty URL to be unconfigured")
	}
	if _, err := m.Client(); !errors.Is(err, mongodb.ErrNotConfigured) {
		t.Fatalf("expected ErrNotConfigured, got %v", err)
	}
}

// Runs against a real server when MONGO_URL is set, as in CI or `docker compose up`.
func TestItReadsAndWritesDocuments(t *testing.T) {
	url := os.Getenv("MONGO_URL")
	if url == "" {
		t.Skip("MONGO_URL is not set")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	m := mongodb.New(url, "app_test")
	defer m.Close(ctx)

	events, err := m.Collection("events")
	if err != nil {
		t.Fatal(err)
	}
	defer events.Drop(ctx)

	if _, err := events.InsertOne(ctx, bson.D{{Key: "name", Value: "signup"}}); err != nil {
		t.Fatal(err)
	}
	count, err := events.CountDocuments(ctx, bson.D{{Key: "name", Value: "signup"}})
	if err != nil || count != 1 {
		t.Fatalf("expected one document, got %d (%v)", count, err)
	}
}
