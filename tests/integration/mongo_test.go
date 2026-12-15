package integration_test

import (
	"os"
	"strings"
	"testing"

	"go.mongodb.org/mongo-driver/v2/bson"

	"app/services"
)

// The app's own Mongo service, built from MONGO_URL and MONGO_DATABASE,
// reaches the server and can write and read a document.
func TestTheMongoServiceIsWiredFromTheEnvironment(t *testing.T) {
	if os.Getenv("MONGO_URL") == "" {
		t.Skip("MONGO_URL is not set")
	}
	client := newClient(t)
	ctx := client.Context()
	mongo := services.From(ctx).Mongo

	if !mongo.Configured() {
		t.Fatal("expected MONGO_URL to configure the Mongo service")
	}
	if err := mongo.Ping(ctx); err != nil {
		t.Fatal(err)
	}

	notes, err := mongo.Collection("notes_" + strings.ReplaceAll(uniqueKey(t, "it"), ":", "_"))
	if err != nil {
		t.Fatal(err)
	}
	defer notes.Drop(ctx)

	if _, err := notes.InsertOne(ctx, bson.D{{Key: "body", Value: "hello"}}); err != nil {
		t.Fatal(err)
	}
	if n, err := notes.CountDocuments(ctx, bson.D{{Key: "body", Value: "hello"}}); err != nil || n != 1 {
		t.Fatalf("expected one note, got %d (%v)", n, err)
	}
}
