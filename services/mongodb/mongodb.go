// Package mongodb gives the application a MongoDB client next to its SQL
// database. Laravel for Go has no MongoDB driver, so this wraps the official
// Go driver. The client connects on first use and only when MONGO_URL is set.
package mongodb

import (
	"context"
	"errors"
	"sync"

	"go.mongodb.org/mongo-driver/v2/mongo"
	"go.mongodb.org/mongo-driver/v2/mongo/options"
)

// ErrNotConfigured is returned when MONGO_URL is empty.
var ErrNotConfigured = errors.New("mongodb: MONGO_URL is not set")

// Mongo holds one lazily created client for the whole application.
type Mongo struct {
	url      string
	database string

	once   sync.Once
	client *mongo.Client
	err    error
}

// New returns a Mongo for url and the default database name.
func New(url, database string) *Mongo {
	return &Mongo{url: url, database: database}
}

// Configured reports whether MONGO_URL is set.
func (m *Mongo) Configured() bool {
	return m != nil && m.url != ""
}

// Client returns the shared client, creating it on first use.
func (m *Mongo) Client() (*mongo.Client, error) {
	if !m.Configured() {
		return nil, ErrNotConfigured
	}
	m.once.Do(func() {
		m.client, m.err = mongo.Connect(options.Client().ApplyURI(m.url))
	})

	return m.client, m.err
}

// Database returns the default database (MONGO_DATABASE).
func (m *Mongo) Database() (*mongo.Database, error) {
	client, err := m.Client()
	if err != nil {
		return nil, err
	}

	return client.Database(m.database), nil
}

// Collection returns a collection in the default database.
func (m *Mongo) Collection(name string) (*mongo.Collection, error) {
	database, err := m.Database()
	if err != nil {
		return nil, err
	}

	return database.Collection(name), nil
}

// Ping checks that the server answers.
func (m *Mongo) Ping(ctx context.Context) error {
	client, err := m.Client()
	if err != nil {
		return err
	}

	return client.Ping(ctx, nil)
}

// Close disconnects the client if it was created.
func (m *Mongo) Close(ctx context.Context) error {
	if m.client == nil {
		return nil
	}

	return m.client.Disconnect(ctx)
}
