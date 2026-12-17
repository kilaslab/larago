// Package browsersessions lists the signed-in user's browsers and logs them
// out of the others.
package browsersessions

import (
	"context"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia" // @lgs !views
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

// BrowserSession is one browser the user is signed in on. It never carries
// the session ID, which is a credential.
type BrowserSession struct {
	Agent           SessionAgent `json:"agent"`
	IPAddress       string       `json:"ip_address"`
	IsCurrentDevice bool         `json:"is_current_device"`
	LastActive      time.Time    `json:"last_active"`
}

type SessionAgent struct {
	Browser   string `json:"browser"`
	Platform  string `json:"platform"`
	IsDesktop bool   `json:"is_desktop"`
}

type LogoutOtherSessionsForm struct {
	Password string `json:"password"`
}

func (f *LogoutOtherSessionsForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Required, auth.CurrentPassword),
	)
}

type sessionRow struct {
	ID           string
	IPAddress    *string `db:"ip_address"`
	UserAgent    *string
	LastActivity time.Time
}

// Destroy logs out every other session of the user and revokes their API
// tokens. It works with every
// session driver: a new password hash invalidates the other sessions and
// "remember me" cookies, and the database driver also deletes their rows.
func Destroy(r *web.Request) *web.Response {
	form, err := r.Validate[LogoutOtherSessionsForm]()
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.UpdatePassword(r, form.Password); err != nil {
		return web.Fail(err)
	}
	if err := actions.RotateRememberToken(r); err != nil {
		return web.Fail(err)
	}
	// Tokens from POST /api/login are sign-ins too, so they go as well.
	if err := actions.RevokeAPITokens(r, models.CurrentUser(r).ID); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "You're logged out of your other browser sessions and apps.") // @lgs-swap views: r.Session().Flash("toast", "You're logged out of your other browser sessions and apps.")

	return web.Back()
}

// List returns the signed-in user's live sessions, newest first.
// ok is false when the session driver can't list them: only the database
// driver records each session's user, IP address and browser.
func List(r *web.Request) (sessions []BrowserSession, ok bool, err error) {
	cfg := config.From(r).Session
	if cfg.Driver != "database" {
		return nil, false, nil
	}

	var ctx context.Context = r
	if cfg.Connection != "" {
		ctx = db.Connection(r, cfg.Connection)
	}
	rows, err := db.Table(cfg.Table).
		Select("id", "ip_address", "user_agent", "last_activity").
		WhereEq("user_id", models.CurrentUser(r).ID).
		WhereGe("last_activity", date.Now(r).Add(-cfg.Lifetime)).
		OrderByDesc("last_activity").
		Get[sessionRow](ctx)
	if err != nil {
		return nil, false, err
	}

	current := r.Session().ID()
	sessions = make([]BrowserSession, 0, len(rows))
	for _, row := range rows {
		agent := ""
		if row.UserAgent != nil {
			agent = *row.UserAgent
		}
		ip := ""
		if row.IPAddress != nil {
			ip = *row.IPAddress
		}
		sessions = append(sessions, BrowserSession{
			Agent:           parseUserAgent(agent),
			IPAddress:       ip,
			IsCurrentDevice: row.ID == current,
			LastActive:      row.LastActivity,
		})
	}

	return sessions, true, nil
}

// parseUserAgent names the browser and the operating system well enough
// for a person to recognise their own devices. Order matters: Edge and Opera
// also say Chrome, and Chrome also says Safari.
func parseUserAgent(agent string) SessionAgent {
	ua := strings.ToLower(agent)
	pick := func(options [][2]string) string {
		for _, option := range options {
			if strings.Contains(ua, option[0]) {
				return option[1]
			}
		}

		return "Unknown"
	}

	browser := pick([][2]string{
		{"edg/", "Edge"}, {"edga/", "Edge"}, {"edgios/", "Edge"},
		{"opr/", "Opera"}, {"opera", "Opera"},
		{"samsungbrowser", "Samsung Internet"},
		{"firefox/", "Firefox"}, {"fxios/", "Firefox"},
		{"chrome/", "Chrome"}, {"crios/", "Chrome"}, {"chromium/", "Chrome"},
		{"safari/", "Safari"},
		{"curl/", "curl"},
	})
	platform := pick([][2]string{
		{"iphone", "iOS"}, {"ipad", "iPadOS"},
		{"android", "Android"},
		{"windows", "Windows"},
		{"cros", "ChromeOS"},
		{"mac os x", "macOS"}, {"macintosh", "macOS"},
		{"linux", "Linux"},
	})
	mobile := strings.Contains(ua, "mobile") || platform == "iOS" || platform == "iPadOS" || platform == "Android"

	return SessionAgent{Browser: browser, Platform: platform, IsDesktop: !mobile}
}
