package twofactor

import (
	"context"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/hex"
	"errors"
	"strconv"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/rate"
	"go.laravel.com/web"

	"app/models"
)

// A login waits this long for its second factor before the user has to
// enter their password again.
const loginTimeout = 10 * time.Minute

// Five guesses a minute, and fifty a day so a slow guesser cannot keep going.
var limits = []rate.Limit{rate.PerMinute(5), rate.PerDay(50)}

var pendingLoginKeys = []string{"login.id", "login.remember", "login.at", "login.password"}

// ErrNoPendingLogin means no sign-in is waiting for a second factor, or the
// one that was has ended.
var ErrNoPendingLogin = errors.New("no sign-in is waiting for a second factor")

// StartLogin parks a user who passed the password check until they enter
// their second factor. They are not logged in yet.
func StartLogin(r *web.Request, user *models.User, remember bool) *web.Response {
	r.Session().Regenerate()
	r.Session().Put("login.id", user.ID)
	r.Session().Put("login.remember", remember)
	r.Session().Put("login.at", date.Now(r).Unix())
	r.Session().Put("login.password", passwordFingerprint(user))

	return web.RedirectRoute("two-factor.login")
}

// PendingUser returns the user whose sign-in waits for a second factor, or
// ErrNoPendingLogin.
func PendingUser(r *web.Request) (*models.User, error) {
	id, ok := r.Session().Value[int64]("login.id")
	if !ok {
		return nil, ErrNoPendingLogin
	}
	at, ok := r.Session().Value[int64]("login.at")
	if !ok || date.Now(r).Sub(time.Unix(at, 0)) > loginTimeout {
		r.Session().Forget(pendingLoginKeys...)

		return nil, ErrNoPendingLogin
	}

	user, err := model.Query[models.User]().WhereEq("id", id).First(r)
	if db.IsNotFound(err) || (err == nil && !user.HasTwoFactor()) {
		return nil, ErrNoPendingLogin
	}
	if err != nil {
		return nil, err
	}

	// A password reset or change since the first step ends the waiting sign-in.
	fingerprint, _ := r.Session().Value[string]("login.password")
	if subtle.ConstantTimeCompare([]byte(fingerprint), []byte(passwordFingerprint(&user))) != 1 {
		r.Session().Forget(pendingLoginKeys...)

		return nil, ErrNoPendingLogin
	}

	return &user, nil
}

// EndPendingLogin forgets the waiting sign-in and returns whether the user
// asked to be remembered.
func EndPendingLogin(r *web.Request) (remember bool) {
	remember, _ = r.Session().Value[bool]("login.remember")
	r.Session().Forget(pendingLoginKeys...)

	return remember
}

// passwordFingerprint stands for the user's current password hash, so a
// waiting sign-in can tell when the password changed under it.
func passwordFingerprint(user *models.User) string {
	sum := sha256.Sum256([]byte(user.Password))

	return hex.EncodeToString(sum[:])
}

// VerifySecondFactor checks a code or recovery code for a user who already
// passed the password check, and returns nil when it is valid. Every attempt
// counts against the user, whichever browser, IP address or endpoint it
// comes from, so the web and API sign-ins share one budget of guesses.
func VerifySecondFactor(r *web.Request, user *models.User, code, recoveryCode, field string) *web.Response {
	key := "two-factor:" + user.AuthIdentifier()
	if _, err := rate.Attempt(r, key, limits[0], limits[1:]...); err != nil {
		if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
			return web.Fail(tooMany.On(field, "Too many attempts. Please try again later."))
		}

		return web.Fail(err)
	}

	ok, err := CheckCode(r, user, code, recoveryCode)
	if err != nil {
		return web.Fail(err)
	}
	if !ok {
		if recoveryCode != "" {
			return web.Invalid(field, "That recovery code is not valid.")
		}

		return web.Invalid(field, "That code is not valid.")
	}

	_ = rate.Clear(r, key)

	return nil
}

// CheckCode accepts either a code from the authenticator app or one unused
// recovery code. Each app code works once, and each recovery code is removed
// when it is used.
func CheckCode(r *web.Request, user *models.User, code, recoveryCode string) (bool, error) {
	if user.TwoFactorSecret == nil {
		return false, nil
	}

	if code != "" {
		step, ok := Verify(user.TwoFactorSecret.Value, code, date.Now(r))
		if !ok {
			return false, nil
		}

		// Remember the step, so a code someone watched being typed can't be
		// used again while it is still valid.
		return cache.Add(r, "two-factor:used:"+user.AuthIdentifier()+":"+strconv.FormatInt(step, 10), true, 2*time.Minute)
	}

	if recoveryCode == "" {
		return false, nil
	}

	// Read, remove and write back under a lock, so two sign-ins at once
	// can't each put back the code the other one used.
	used := false
	err := cache.Lock("two-factor:recovery:"+user.AuthIdentifier(), 10*time.Second).BlockRun(r, 5*time.Second, func(ctx context.Context) error {
		fresh, err := model.Query[models.User]().WhereEq("id", user.ID).First(ctx)
		if err != nil || fresh.TwoFactorRecoveryCodes == nil {
			return err
		}
		rest, ok := UseRecoveryCode(fresh.TwoFactorRecoveryCodes.Value, recoveryCode)
		if !ok {
			return nil
		}
		used = true

		return model.Update(ctx, user, db.Values{"two_factor_recovery_codes": rest})
	})

	return used, err
}

// Setup is what the profile page needs while the user scans the QR code: the
// image, and the secret to type in by hand.
func Setup(r *web.Request, user *models.User) (inertia.Props, error) {
	if user.TwoFactorSecret == nil || user.HasTwoFactor() {
		return nil, nil
	}

	secret := user.TwoFactorSecret.Value
	qr, err := QRCode(URL(config.From(r).App.Name, user.Email, secret))
	if err != nil {
		return nil, err
	}

	return inertia.Props{"qrCode": qr, "secret": secret}, nil
}
