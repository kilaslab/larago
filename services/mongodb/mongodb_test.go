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
func TestItCreatesReadsUpdatesAndDeletesDocuments(t *testing.T) {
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

	// Create
	if _, err := events.InsertOne(ctx, bson.D{{Key: "name", Value: "signup"}, {Key: "plan", Value: "free"}}); err != nil {
		t.Fatal(err)
	}

	// Read
	var event struct {
		Name string `bson:"name"`
		Plan string `bson:"plan"`
	}
	if err := events.FindOne(ctx, bson.D{{Key: "name", Value: "signup"}}).Decode(&event); err != nil || event.Plan != "free" {
		t.Fatalf("find: %+v, %v", event, err)
	}

	// Update
	updated, err := events.UpdateOne(ctx,
		bson.D{{Key: "name", Value: "signup"}},
		bson.D{{Key: "$set", Value: bson.D{{Key: "plan", Value: "pro"}}}},
	)
	if err != nil || updated.ModifiedCount != 1 {
		t.Fatalf("update: %+v, %v", updated, err)
	}
	if err := events.FindOne(ctx, bson.D{{Key: "name", Value: "signup"}}).Decode(&event); err != nil || event.Plan != "pro" {
		t.Fatalf("find after update: %+v, %v", event, err)
	}

	// Delete
	deleted, err := events.DeleteOne(ctx, bson.D{{Key: "name", Value: "signup"}})
	if err != nil || deleted.DeletedCount != 1 {
		t.Fatalf("delete: %+v, %v", deleted, err)
	}
	count, err := events.CountDocuments(ctx, bson.D{})
	if err != nil || count != 0 {
		t.Fatalf("expected no documents left, got %d (%v)", count, err)
	}
}
