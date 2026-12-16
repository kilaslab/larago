package feature_test

import (
	"testing"

	"app/database/factories"
	"app/tests"
)

func TestTheDashboardPageRenders(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.ActingAs(&user).Get("/dashboard").AssertOK().AssertInertia("dashboard")
}
