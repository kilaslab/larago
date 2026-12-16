package twofactor

import (
	"strings"
	"testing"
	"time"
)

// RFC 6238 appendix B, SHA-1 key "12345678901234567890", 8 digits there; we
// check the last 6 digits.
func TestCodeMatchesRFC6238Vectors(t *testing.T) {
	secret := encoding.EncodeToString([]byte("12345678901234567890"))
	vectors := map[int64]string{
		59:          "94287082",
		1111111109:  "07081804",
		1111111111:  "14050471",
		1234567890:  "89005924",
		2000000000:  "69279037",
		20000000000: "65353130",
	}
	for unix, want := range vectors {
		got, err := Code(secret, time.Unix(unix, 0))
		if err != nil {
			t.Fatal(err)
		}
		if got != want[2:] {
			t.Errorf("Code at %d = %s, want %s", unix, got, want[2:])
		}
	}
}

func TestVerifyAllowsOneStepOfDrift(t *testing.T) {
	secret := NewSecret()
	now := time.Unix(1_800_000_000, 0)

	for _, offset := range []time.Duration{-30 * time.Second, 0, 30 * time.Second} {
		code, _ := Code(secret, now.Add(offset))
		if _, ok := Verify(secret, code, now); !ok {
			t.Errorf("code from %v away was refused", offset)
		}
	}

	old, _ := Code(secret, now.Add(-90*time.Second))
	if _, ok := Verify(secret, old, now); ok {
		t.Error("a code three steps old was accepted")
	}
	if _, ok := Verify(secret, "12345", now); ok {
		t.Error("a short code was accepted")
	}
	if _, ok := Verify("not base32!", "123456", now); ok {
		t.Error("a bad secret was accepted")
	}
}

func TestVerifyReturnsTheMatchedStep(t *testing.T) {
	secret := NewSecret()
	now := time.Unix(1_800_000_000, 0)
	code, _ := Code(secret, now.Add(-30*time.Second))

	got, ok := Verify(secret, code, now)
	if !ok || got != step(now)-1 {
		t.Fatalf("Verify = %d, %v; want %d, true", got, ok, step(now)-1)
	}
}

func TestRecoveryCodesAreUsedOnce(t *testing.T) {
	codes, hashes := NewRecoveryCodes()
	if len(codes) != RecoveryCodeCount || len(hashes) != RecoveryCodeCount {
		t.Fatalf("got %d codes and %d hashes", len(codes), len(hashes))
	}
	for _, hash := range hashes {
		for _, code := range codes {
			if strings.Contains(hash, code) {
				t.Fatal("a hash contains its plain code")
			}
		}
	}

	rest, ok := UseRecoveryCode(hashes, " "+strings.ToUpper(codes[2])+" ")
	if !ok || len(rest) != RecoveryCodeCount-1 {
		t.Fatalf("first use: ok=%v, %d left", ok, len(rest))
	}
	if _, ok := UseRecoveryCode(rest, codes[2]); ok {
		t.Fatal("a used code was accepted again")
	}
	if _, ok := UseRecoveryCode(rest, "nope-nope"); ok {
		t.Fatal("an unknown code was accepted")
	}
}

func TestURLAndQRCode(t *testing.T) {
	link := URL("Acme App", "taylor@example.com", "JBSWY3DPEHPK3PXP")
	if !strings.HasPrefix(link, "otpauth://totp/Acme%20App:taylor@example.com?") || !strings.Contains(link, "secret=JBSWY3DPEHPK3PXP") {
		t.Fatalf("unexpected URL %s", link)
	}

	image, err := QRCode(link)
	if err != nil || !strings.HasPrefix(image, "data:image/png;base64,") {
		t.Fatalf("QRCode = %.40q, %v", image, err)
	}
}
