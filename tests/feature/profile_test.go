package feature_test

import (
	"bytes"
	"image"
	"image/color"
	"image/png"
	"math/rand/v2"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"regexp"
	"testing"
	"time"

	"go.laravel.com/auth" // @lgs verification
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/hash"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mail" // @lgs verification
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/models"
	"app/support/apitokens"
	"app/tests"
)

// signIn logs user in through the login form, so the session holds them as
// it does in a browser.
func signIn(t *testing.T, client *laraveltest.Client, user *models.User, remember bool) {
	t.Helper()
	form := url.Values{"email": {user.Email}, "password": {"password"}}
	if remember {
		form.Set("remember", "1")
	}
	client.Post("/login", form).AssertAuthenticatedAs(user)
}

func reload(t *testing.T, client *laraveltest.Client, user models.User) models.User {
	t.Helper()
	fresh, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatalf("reload user %d: %v", user.ID, err)
	}

	return fresh
}

func TestTheProfilePageNeedsALogin(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.Get("/user/profile").AssertRedirect("/login")

	signIn(t, client, &user, false)
	client.Get("/user/profile").
		AssertOK().
		AssertInertia("profile/show").             // @lgs-swap views: AssertViewIs("profile.show").
		AssertProp("auth.user.email", user.Email). // @lgs-swap views: AssertViewHas("User.Email", user.Email).
		AssertProp("sessions", nil).               // @lgs-swap views: AssertViewHas("ListsSessions", false).
		AssertPropMissing("auth.user.password")    // @lgs-swap views: AssertSee(user.Email)

	// The old change-password page sends people to the profile page.
	client.Get("/change-password").AssertRedirect("/user/profile")
}

func TestUsersCanUpdateTheirProfileInformation(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)
	user := client.Create(factories.User)
	other := client.Create(factories.User)
	signIn(t, client, &user, false)

	client.From("/user/profile").Put("/user/profile-information", url.Values{
		"name":  {""},
		"email": {"not-an-email"},
	}).AssertRedirect("/user/profile").AssertInvalid("name", "email")

	client.From("/user/profile").Put("/user/profile-information", url.Values{
		"name":  {"Taken"},
		"email": {other.Email},
	}).AssertInvalid("email")

	// The user's own address isn't "taken".
	client.From("/user/profile").Put("/user/profile-information", url.Values{
		"name":  {"  Ada Lovelace  "},
		"email": {user.Email},
	}).AssertRedirect("/user/profile").AssertValid()

	updated := reload(t, client, user)
	if updated.Name != "Ada Lovelace" || updated.EmailVerifiedAt == nil {
		t.Fatalf("expected the name to change and the email to stay verified, got %+v", updated)
	}
	emails.AssertNothingSent()
	if queued := emails.QueuedEmails(); len(queued) != 0 {
		t.Fatalf("expected no email for a name change, got %d", len(queued))
	}

	client.From("/user/profile").Put("/user/profile-information", url.Values{
		"name":  {"Ada Lovelace"},
		"email": {"ADA@Example.com"},
	}).AssertRedirect("/user/profile").AssertValid()

	client.AssertDatabaseHas("users", db.Values{"id": user.ID, "email": "ada@example.com"})
	// @lgs-if verification
	if reload(t, client, user).EmailVerifiedAt != nil {
		t.Fatal("expected a changed email to be unverified")
	}
	emails.AssertQueued(func(_ auth.VerificationEmail, email mail.QueuedEmail) bool {
		return email.HasTo("ada@example.com")
	})
	// @lgs-end
}

func TestUsersCanUploadReplaceAndRemoveTheirProfilePhoto(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk(models.ProfilePhotoDisk))
	user := client.Create(factories.User)
	signIn(t, client, &user, false)
	disk := client.Disk(models.ProfilePhotoDisk)

	client.From("/user/profile").
		Upload("/user/profile-photo", nil, webtest.FakeImage("photo", "../../me.png", 64, 64)).
		AssertRedirect("/user/profile").
		AssertValid()

	first := reload(t, client, user)
	if first.ProfilePhotoPath == nil || !regexp.MustCompile(`^profile-photos/[A-Za-z0-9]{40}\.png$`).MatchString(*first.ProfilePhotoPath) {
		t.Fatalf("expected a random name under profile-photos/, got %v", first.ProfilePhotoPath)
	}
	disk.AssertExists(*first.ProfilePhotoPath)

	photoURL := client.Get("/user/profile").Prop[string]("auth.user.profile_photo_url") // @lgs-swap views: photoURL := viewData[string](t, client.Get("/user/profile"), "User.ProfilePhotoURL")
	link, err := url.Parse(photoURL)
	if err != nil || link.Path != "/storage/"+*first.ProfilePhotoPath {
		t.Fatalf("expected the photo at /storage/%s, got %q", *first.ProfilePhotoPath, photoURL)
	}
	client.Get(link.Path).
		AssertOK().
		AssertHeader("Content-Type", "image/png").
		AssertHeader("X-Content-Type-Options", "nosniff").
		AssertHeaderContains("Content-Security-Policy", "sandbox")

	client.From("/user/profile").
		Upload("/user/profile-photo", nil, webtest.FakeImage("photo", "new.png", 32, 32)).
		AssertRedirect("/user/profile")
	second := reload(t, client, user)
	if second.ProfilePhotoPath == nil || *second.ProfilePhotoPath == *first.ProfilePhotoPath {
		t.Fatalf("expected a new photo path, got %v", second.ProfilePhotoPath)
	}
	disk.AssertMissing(*first.ProfilePhotoPath).AssertExists(*second.ProfilePhotoPath)

	client.From("/user/profile").Delete("/user/profile-photo").AssertRedirect("/user/profile")
	if reload(t, client, user).ProfilePhotoPath != nil {
		t.Fatal("expected the photo to be removed")
	}
	disk.AssertMissing(*second.ProfilePhotoPath)
	client.Get("/user/profile").AssertPropMissing("auth.user.profile_photo_url") // @lgs-swap views: client.Get("/user/profile").AssertViewHas("User.ProfilePhotoURL", "")
}

func TestProfilePhotosMustBeSmallImages(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk(models.ProfilePhotoDisk))
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	rejected := map[string]webtest.File{
		"missing":           {},
		"text named .png":   {Field: "photo", Name: "photo.png", Content: []byte("hello, not an image")},
		"svg":               {Field: "photo", Name: "photo.svg", Content: []byte(`<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>`)},
		"html named .jpg":   {Field: "photo", Name: "photo.jpg", Content: []byte("<!doctype html><html><script>alert(1)</script></html>")},
		"larger than 1 MiB": {Field: "photo", Name: "big.png", Content: noisyPNG(t, 700, 700)},
	}
	for name, file := range rejected {
		var files []webtest.File
		if file.Field != "" {
			files = append(files, file)
		}
		client.From("/user/profile").Upload("/user/profile-photo", nil, files...).AssertInvalid("photo")
		if reload(t, client, user).ProfilePhotoPath != nil {
			t.Fatalf("%s: expected nothing to be stored", name)
		}
	}
}

func TestStoredFilesCannotBeReachedOutsideTheDisk(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk(models.ProfilePhotoDisk))
	root := config.From(client.Context()).Filesystems.Disks[models.ProfilePhotoDisk].(config.LocalDisk).Root
	if err := os.WriteFile(filepath.Join(filepath.Dir(root), "secret.txt"), []byte("top secret"), 0o600); err != nil {
		t.Fatal(err)
	}

	for _, path := range []string{"/storage/../secret.txt", "/storage/..%2fsecret.txt", "/storage/%2e%2e/secret.txt", "/storage/..%5csecret.txt"} {
		res := client.Get(path)
		if res.Status == http.StatusOK {
			res.AssertDontSee("top secret")
		}
	}
}

// noisyPNG is a valid PNG that doesn't compress, so it's big.
func noisyPNG(t *testing.T, width, height int) []byte {
	t.Helper()
	img := image.NewRGBA(image.Rect(0, 0, width, height))
	random := rand.New(rand.NewPCG(1, 2))
	for x := range width {
		for y := range height {
			img.Set(x, y, color.RGBA{uint8(random.IntN(256)), uint8(random.IntN(256)), uint8(random.IntN(256)), 255})
		}
	}
	var out bytes.Buffer
	if err := png.Encode(&out, img); err != nil {
		t.Fatal(err)
	}
	if out.Len() <= 1024*1024 {
		t.Fatalf("expected more than 1 MiB, got %d bytes", out.Len())
	}

	return out.Bytes()
}

func TestUsersCanUpdateTheirPassword(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	signIn(t, client, &user, true)
	phone := client.NewBrowser()
	signIn(t, phone, &user, true)
	before := reload(t, client, user).AuthRememberToken()
	if _, err := apitokens.Issue(client.Context(), &user, "cli"); err != nil {
		t.Fatal(err)
	}

	client.From("/user/profile").Put("/user/password", url.Values{
		"current_password":      {"wrong-password"},
		"password":              {"new-secret-123"},
		"password_confirmation": {"mismatch"},
	}).AssertRedirect("/user/profile").AssertInvalid("current_password", "password")
	phone.Get("/dashboard").AssertOK()

	client.From("/user/profile").Put("/user/password", url.Values{
		"current_password":      {"password"},
		"password":              {"new-secret-123"},
		"password_confirmation": {"new-secret-123"},
	}).AssertRedirect("/user/profile").
		AssertAuthenticatedAs(&user).
		AssertCookiePresent("remember_web")

	updated := reload(t, client, user)
	if !hash.Check("new-secret-123", updated.Password) {
		t.Fatal("expected the password to be updated")
	}
	if after := updated.AuthRememberToken(); after == "" || after == before {
		t.Fatal("expected a new remember token")
	}

	client.Get("/dashboard").AssertOK()
	// The phone's session and its "remember me" cookie both stop working.
	phone.Get("/dashboard").AssertRedirect("/login")
	phone.Get("/dashboard").AssertRedirect("/login")
	// API tokens are sign-ins too.
	client.AssertDatabaseMissing("personal_access_tokens", db.Values{"user_id": user.ID})
}

func TestUsersCanLogOutTheirOtherBrowserSessions(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	signIn(t, client, &user, false)
	laptop := client.NewBrowser()
	signIn(t, laptop, &user, true)
	if _, err := apitokens.Issue(client.Context(), &user, "cli"); err != nil {
		t.Fatal(err)
	}

	client.From("/user/profile").
		Post("/user/other-browser-sessions", url.Values{"_method": {"DELETE"}, "password": {"wrong-password"}}).
		AssertRedirect("/user/profile").
		AssertInvalid("password")
	laptop.Get("/dashboard").AssertOK()

	client.From("/user/profile").
		Post("/user/other-browser-sessions", url.Values{"_method": {"DELETE"}, "password": {"password"}}).
		AssertRedirect("/user/profile").
		AssertValid().
		AssertAuthenticatedAs(&user)

	client.Get("/dashboard").AssertOK()
	laptop.Get("/dashboard").AssertRedirect("/login")
	// API tokens are sign-ins too.
	client.AssertDatabaseMissing("personal_access_tokens", db.Values{"user_id": user.ID})
	if !hash.Check("password", reload(t, client, user).Password) {
		t.Fatal("expected the password to stay the same")
	}
}

func TestUsersCanDeleteTheirAccount(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk(models.ProfilePhotoDisk))
	user := client.Create(factories.User)
	bystander := client.Create(factories.User)
	signIn(t, client, &user, true)
	laptop := client.NewBrowser()
	signIn(t, laptop, &user, false)

	client.From("/user/profile").
		Upload("/user/profile-photo", nil, webtest.FakeImage("photo", "me.png", 16, 16)).
		AssertRedirect("/user/profile")
	photo := *reload(t, client, user).ProfilePhotoPath
	if _, err := apitokens.Issue(client.Context(), &user, "cli"); err != nil {
		t.Fatal(err)
	}
	if _, err := apitokens.Issue(client.Context(), &bystander, "cli"); err != nil {
		t.Fatal(err)
	}

	client.From("/user/profile").
		Post("/user", url.Values{"_method": {"DELETE"}, "password": {"wrong-password"}}).
		AssertRedirect("/user/profile").
		AssertInvalid("password")
	client.AssertModelExists(&user)

	client.From("/user/profile").
		Post("/user", url.Values{"_method": {"DELETE"}, "password": {"password"}}).
		AssertRedirect("/login").
		AssertGuest()

	client.AssertModelMissing(&user).
		AssertModelExists(&bystander).
		AssertDatabaseMissing("personal_access_tokens", db.Values{"user_id": user.ID}).
		AssertDatabaseHas("personal_access_tokens", db.Values{"user_id": bystander.ID})
	client.Disk(models.ProfilePhotoDisk).AssertMissing(photo)

	client.Get("/dashboard").AssertRedirect("/login")
	laptop.Get("/dashboard").AssertRedirect("/login")
}

// Every state-changing account route checks the CSRF token when the browser
// doesn't say the request comes from this site.
func TestAccountRoutesNeedACSRFToken(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	signIn(t, client, &user, false)
	forged := client.WithHeader("Sec-Fetch-Site", "cross-site")

	forged.Put("/user/profile-information", url.Values{"name": {"Mallory"}, "email": {"mallory@example.com"}}).AssertForbidden()
	forged.Put("/user/password", url.Values{"current_password": {"password"}, "password": {"x-secret-123"}, "password_confirmation": {"x-secret-123"}}).AssertForbidden()
	forged.Post("/user/other-browser-sessions", url.Values{"_method": {"DELETE"}, "password": {"password"}}).AssertForbidden()
	forged.Post("/user", url.Values{"_method": {"DELETE"}, "password": {"password"}}).AssertForbidden()
	forged.Delete("/user/profile-photo").AssertForbidden()
	forged.DeleteJSON("/user", map[string]string{"password": "password"}).AssertForbidden()
	forged.PostJSON("/user/confirm-password", map[string]string{"password": "password"}).AssertForbidden()

	client.AssertModelExists(&user)
	if reload(t, client, user).Name == "Mallory" {
		t.Fatal("expected the forged update to be refused")
	}
}

func TestPasswordConfirmedActionsAreRateLimited(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	for range 3 {
		client.From("/user/profile").
			Post("/user", url.Values{"_method": {"DELETE"}, "password": {"wrong-password"}}).
			AssertInvalid("password")
		client.PostJSON("/user/confirm-password", map[string]string{"password": "wrong-password"}).
			AssertInvalid("password")
	}
	client.From("/user/profile").
		Post("/user", url.Values{"_method": {"DELETE"}, "password": {"password"}}).
		AssertTooManyRequests()
	client.AssertModelExists(&user)
}

// A new test: TestPasswordConfirmedActionsAreRateLimited checks only the
// shared bucket, not how long a confirmation lasts.
func TestAPasswordConfirmationLastsThreeHours(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	signIn(t, client, &user, false)
	confirmed := func(want bool) {
		t.Helper()
		client.GetJSON("/user/confirmed-password-status").AssertOK().AssertJSONPath("confirmed", want)
	}

	confirmed(false)
	client.PostJSON("/user/confirm-password", map[string]string{"password": "wrong-password"}).AssertInvalid("password")
	confirmed(false)
	client.PostJSON("/user/confirm-password", map[string]string{"password": "password"}).AssertNoContent()
	confirmed(true)

	// Steps shorter than the session lifetime keep the user signed in.
	client.Travel(100 * time.Minute)
	confirmed(true)
	client.Travel(78 * time.Minute)
	confirmed(true)
	client.Travel(3 * time.Minute)
	confirmed(false)
}
