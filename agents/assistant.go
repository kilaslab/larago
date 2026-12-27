// Package agents holds the application's AI agents and their tools.
package agents

import (
	"context"
	"errors"
	"time"

	"go.laravel.com/ai"

	"app/models"
)

// Assistant answers the chat at /assistant.
var Assistant = ai.Agent("assistant").
	Instructions("You are a helpful assistant inside a web app. Answer briefly, in the user's language. Write plain text without Markdown, because the chat shows your answer as it is.").
	MaxSteps(5).
	Timeout(2 * time.Minute). // for each step
	Tools(MyAccount)

type AccountDetails struct {
	Name     string `json:"name"`
	JoinedOn string `json:"joined_on"`
}

// MyAccount is an example tool. The model never picks whose account it reads:
// the tool takes no input and uses the signed-in user. What a tool returns goes
// to the AI provider, so it leaves out the email address.
var MyAccount = ai.Function("my_account", "Look up the signed-in user's name and the date they joined.",
	func(ctx context.Context, _ struct{}) (AccountDetails, error) {
		user := models.CurrentUser(ctx)
		if user == nil {
			return AccountDetails{}, errors.New("nobody is signed in")
		}

		return AccountDetails{Name: user.Name, JoinedOn: user.CreatedAt.Format("2 January 2006")}, nil
	},
)
