package feature_test

import (
	"net/url"
	"strings"
	"testing"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"

	"app/database/factories"
	"app/models"
	"app/tests"
)

// verificationLink returns the path of the newest verification link queued
// to address.
func verificationLink(t *testing.T, emails *mailtest.Fake, address string) string {
	t.Helper()
	var link string
	for _, sent := range emails.Queued[auth.VerificationEmail]() {
		if sent.HasTo(address) {
			link = sent.Mailable.URL
		}
	}
	if link == "" {
		t.Fatalf("expected a verification email to %s", address)
	}
	parsed, err := url.Parse(link)
	if err != nil {
		t.Fatal(err)
	}

	return parsed.RequestURI()
}

func unverifiedUser(t *testing.T, client *laraveltest.Client) models.User {
	t.Helper()
	user := client.Create(factories.User.State(factories.Unverified))
	signIn(t, client, &user, false)

	return user
}

func TestUnverifiedUsersAreSentToTheVerificationNotice(t *testing.T) {
	client := tests.New(t)
	user := unverifiedUser(t, client)

	client.Get("/dashboard").AssertRedirect("/email/verify")
	client.Get("/users").AssertRedirect("/email/verify") // @lgs dashboard
	client.Get("/email/verify").
		AssertOK().
		AssertInertia("auth/verify-email").
		AssertProp("email", user.Email)

	// The account pages stay open, so a mistyped address can be fixed.
	client.Get("/user/profile").AssertOK().AssertInertia("profile/show")

	verified := client.NewBrowser()
	other := client.Create(factories.User)
	signIn(t, verified, &other, false)
	verified.Get("/dashboard").AssertOK()
	verified.Get("/email/verify").AssertRedirect("/dashboard")
}

func TestRegisteringSendsAVerificationLink(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)

	client.Post("/register", url.Values{
		"name":                  {"New Member"},
		"email":                 {"member@example.com"},
		"password":              {"secret123"},
		"password_confirmation": {"secret123"},
		"terms":                 {"1"}, // @lgs terms
	}).AssertRedirect("/dashboard").AssertAuthenticated()
	client.Get("/dashboard").AssertRedirect("/email/verify")

	client.AssertDatabaseHas("users", db.Values{"email": "member@example.com", "email_verified_at": nil})
	link := verificationLink(t, emails, "member@example.com")

	client.Get(link).AssertRedirect("/dashboard")
	client.AssertDatabaseMissing("users", db.Values{"email": "member@example.com", "email_verified_at": nil})
	client.Get("/dashboard").AssertOK()
}

func TestUsersCanAskForANewVerificationLink(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := unverifiedUser(t, client)

	client.From("/email/verify").Post("/email/verification-notification", nil).AssertRedirect("/email/verify")
	emails.AssertQueued(func(_ auth.VerificationEmail, email mail.QueuedEmail) bool {
		return email.HasTo(user.Email)
	})

	for range 5 {
		client.From("/email/verify").Post("/email/verification-notification", nil).AssertRedirect("/email/verify")
	}
	client.From("/email/verify").Post("/email/verification-notification", nil).AssertTooManyRequests()
	emails.AssertQueuedTimes[auth.VerificationEmail](6)

	// The verify link has a bucket of its own, so it still works.
	client.Get(verificationLink(t, emails, user.Email)).AssertRedirect("/dashboard")
}

func TestVerificationLinksMustBeIntactCurrentAndTheUsersOwn(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := unverifiedUser(t, client)
	client.From("/email/verify").Post("/email/verification-notification", nil)
	link := verificationLink(t, emails, user.Email)

	// A changed hash breaks the signature.
	tampered := strings.Replace(link, "/email/verify/", "/email/verify/0", 1)
	client.Get(tampered).AssertRedirect("/email/verify")

	// Another user can't use it.
	other := client.NewBrowser()
	stranger := client.Create(factories.User.State(factories.Unverified))
	signIn(t, other, &stranger, false)
	other.Get(link).AssertRedirect("/email/verify")
	client.AssertDatabaseHas("users", db.Values{"id": stranger.ID, "email_verified_at": nil})

	// It stops working after an hour.
	client.Travel(61 * time.Minute)
	client.Get(link).AssertRedirect("/email/verify")
	client.AssertDatabaseHas("users", db.Values{"id": user.ID, "email_verified_at": nil})

	// A guest is asked to log in first.
	client.From("/email/verify").Post("/email/verification-notification", nil)
	fresh := verificationLink(t, emails, user.Email)
	guest := client.NewBrowser()
	guest.Get(fresh).AssertRedirect("/login")

	client.Get(fresh).AssertRedirect("/dashboard")
	client.AssertDatabaseMissing("users", db.Values{"id": user.ID, "email_verified_at": nil})
}

func TestChangingTheEmailNeedsAFreshVerification(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := client.Create(factories.User)
	signIn(t, client, &user, false)
	client.From("/email/verify").Post("/email/verification-notification", nil).AssertRedirect("/dashboard")
	emails.AssertQueuedTimes[auth.VerificationEmail](0)

	client.From("/user/profile").Put("/user/profile-information", url.Values{
		"name":  {user.Name},
		"email": {"new@example.com"},
	}).AssertRedirect("/user/profile")

	client.Get("/dashboard").AssertRedirect("/email/verify")
	client.Get(verificationLink(t, emails, "new@example.com")).AssertRedirect("/dashboard")
	client.Get("/dashboard").AssertOK()
}
