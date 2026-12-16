// Package twofactor implements time-based one-time passwords (RFC 6238) and
// recovery codes for two-factor authentication.
package twofactor

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha1"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base32"
	"encoding/base64"
	"encoding/binary"
	"encoding/hex"
	"fmt"
	"net/url"
	"strings"
	"time"

	"rsc.io/qr"
)

const (
	period = 30
	digits = 6
	// skew accepts the code of the step before and after the current one, for
	// phones whose clocks drift a little...
	skew = 1
	// RecoveryCodeCount is how many recovery codes a user gets at a time.
	RecoveryCodeCount = 8
)

var encoding = base32.StdEncoding.WithPadding(base32.NoPadding)

// NewSecret returns a random 160-bit secret, base32 encoded as authenticator
// apps expect.
func NewSecret() string {
	return encoding.EncodeToString(randomBytes(20))
}

// Code returns the code for secret at t.
func Code(secret string, t time.Time) (string, error) {
	key, err := decode(secret)
	if err != nil {
		return "", err
	}

	return codeAt(key, step(t)), nil
}

// Verify checks code against secret at t, allowing one step of clock drift.
// It returns the matched time step, so the caller can refuse to accept the
// same step twice.
func Verify(secret, code string, t time.Time) (int64, bool) {
	code = strings.ReplaceAll(strings.TrimSpace(code), " ", "")
	if len(code) != digits {
		return 0, false
	}
	key, err := decode(secret)
	if err != nil {
		return 0, false
	}

	current := step(t)
	matched, ok := int64(0), false
	for offset := int64(-skew); offset <= skew; offset++ {
		candidate := current + offset
		// Compare every candidate, so the time taken does not show which one matched...
		if subtle.ConstantTimeCompare([]byte(codeAt(key, candidate)), []byte(code)) == 1 && !ok {
			matched, ok = candidate, true
		}
	}

	return matched, ok
}

// URL returns the otpauth:// URL that authenticator apps read from a QR code.
func URL(issuer, account, secret string) string {
	label := url.PathEscape(issuer) + ":" + url.PathEscape(account)
	query := url.Values{
		"secret":    {secret},
		"issuer":    {issuer},
		"algorithm": {"SHA1"},
		"digits":    {fmt.Sprint(digits)},
		"period":    {fmt.Sprint(period)},
	}

	return "otpauth://totp/" + label + "?" + query.Encode()
}

// QRCode renders text as a PNG QR code in a data: URL, ready for an <img>.
func QRCode(text string) (string, error) {
	code, err := qr.Encode(text, qr.M)
	if err != nil {
		return "", err
	}
	code.Scale = 6

	return "data:image/png;base64," + base64.StdEncoding.EncodeToString(code.PNG()), nil
}

// NewRecoveryCodes returns fresh recovery codes and their hashes. Show the
// codes to the user once and store only the hashes.
func NewRecoveryCodes() (codes, hashes []string) {
	for range RecoveryCodeCount {
		raw := strings.ToLower(encoding.EncodeToString(randomBytes(10)))
		code := raw[:8] + "-" + raw[8:]
		codes = append(codes, code)
		hashes = append(hashes, HashRecoveryCode(code))
	}

	return codes, hashes
}

// HashRecoveryCode returns the stored form of a recovery code.
func HashRecoveryCode(code string) string {
	normalized := strings.ToLower(strings.ReplaceAll(strings.TrimSpace(code), " ", ""))
	sum := sha256.Sum256([]byte(normalized))

	return hex.EncodeToString(sum[:])
}

// UseRecoveryCode looks code up in hashes and returns the hashes without it.
func UseRecoveryCode(hashes []string, code string) ([]string, bool) {
	given := []byte(HashRecoveryCode(code))
	found := -1
	for i, hash := range hashes {
		if subtle.ConstantTimeCompare([]byte(hash), given) == 1 && found < 0 {
			found = i
		}
	}
	if found < 0 {
		return hashes, false
	}

	rest := make([]string, 0, len(hashes)-1)
	rest = append(rest, hashes[:found]...)

	return append(rest, hashes[found+1:]...), true
}

func step(t time.Time) int64 {
	return t.Unix() / period
}

func codeAt(key []byte, counter int64) string {
	var message [8]byte
	binary.BigEndian.PutUint64(message[:], uint64(counter))

	mac := hmac.New(sha1.New, key)
	mac.Write(message[:])
	sum := mac.Sum(nil)

	offset := sum[len(sum)-1] & 0x0f
	value := binary.BigEndian.Uint32(sum[offset:offset+4]) & 0x7fffffff

	return fmt.Sprintf("%0*d", digits, value%1_000_000)
}

func decode(secret string) ([]byte, error) {
	return encoding.DecodeString(strings.ToUpper(strings.ReplaceAll(secret, " ", "")))
}

func randomBytes(n int) []byte {
	b := make([]byte, n)
	_, _ = rand.Read(b)

	return b
}
