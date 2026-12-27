// Package assistant is the chat with the AI assistant. Every conversation is
// looked up together with the signed-in user, so an ID from someone else's
// chat is a 404.
package assistant

import (
	"context"
	"strings"

	"go.laravel.com/ai"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/agents"
	"app/models"
	"app/services"
)

// MessageForm sends a message. An empty message in an existing conversation
// asks for an answer to the last one, after a stream that failed or stopped.
type MessageForm struct {
	Message        string            `json:"message"`
	ConversationID ai.ConversationID `json:"conversation_id"`
}

func (f *MessageForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Message, rule.When(f.ConversationID == "", rule.Required), rule.Max(4000)),
	)
}

// message is one chat bubble. The text and tool calls of all the steps the
// model took for one answer share a bubble.
type message struct {
	Role  ai.Role  `json:"role"`
	Text  string   `json:"text"`
	Tools []string `json:"tools"`
}

func Index(r *web.Request) *web.Response {
	return render(r, nil, nil)
}

func Show(r *web.Request) *web.Response {
	id, owner := ai.ConversationID(r.PathValue("conversation")), ai.OwnerFromContext(r)
	conversation, err := ai.Conversations().Find(r, id, owner)
	if err != nil {
		return web.Fail(err)
	}
	stored, err := ai.Conversations().Messages(r, id, owner)
	if err != nil {
		return web.Fail(err)
	}

	return render(r, &conversation, stored)
}

// Store streams the answer as server-sent events. The framework saves the
// conversation and the user's message before the first event.
func Store(r *web.Request) *web.Response {
	form, err := r.Validate[MessageForm]()
	if err != nil {
		return web.Fail(err)
	}

	owner := ai.OwnerFromContext(r)
	if form.ConversationID != "" {
		// Once the stream starts the status is 200, so check the owner first.
		if _, err := ai.Conversations().Find(r, form.ConversationID, owner); err != nil {
			return web.Fail(err)
		}
	}

	userID := models.CurrentUser(r).ID
	cleanUp := func(ctx context.Context) {
		if err := actions.DeleteOrphanedAssistantMessages(ctx, userID); err != nil {
			r.Report(err)
		}
	}

	return agents.Assistant.Prompt(form.Message).
		Provider(services.From(r).AI.Provider).
		Conversation(form.ConversationID, owner).
		Stream(r).
		OnFinish(func(ctx context.Context, _ *ai.Response[string]) error {
			cleanUp(ctx)

			return nil
		}).
		OnError(func(ctx context.Context, err error) {
			r.Report(err)
			cleanUp(ctx)
		}).
		OnAbort(cleanUp).
		Response()
}

func Destroy(r *web.Request) *web.Response {
	if err := ai.Conversations().Delete(r, ai.ConversationID(r.PathValue("conversation")), ai.OwnerFromContext(r)); err != nil {
		return web.Fail(err)
	}
	inertia.Flash(r, "toast", "Chat deleted.")

	return web.RedirectRoute("assistant.index")
}

func render(r *web.Request, conversation *ai.Conversation, stored []ai.Message) *web.Response {
	conversations, err := ai.Conversations().ListFor(r, ai.OwnerFromContext(r), 0)
	if err != nil {
		return web.Fail(err)
	}
	head.Merge(r, head.Head{Title: "Assistant"})

	return inertia.Render("assistant/index", inertia.Props{
		"conversations": conversations,
		"conversation":  conversation,
		"messages":      bubbles(stored),
		"unanswered":    unanswered(stored),
		"missingKey":    services.From(r).AI.MissingKey,
	})
}

// unanswered reports whether the chat still waits for an answer. An answer that
// failed after a tool call ends with that call or its result, and some models
// finish without a word.
func unanswered(stored []ai.Message) bool {
	if len(stored) == 0 {
		return false
	}
	last := stored[len(stored)-1]

	return last.Role != ai.RoleAssistant || len(last.ToolCalls()) > 0 || strings.TrimSpace(last.Text()) == ""
}

func bubbles(stored []ai.Message) []message {
	shown := []message{}
	for _, m := range stored {
		switch m.Role {
		case ai.RoleUser:
			shown = append(shown, message{Role: ai.RoleUser, Text: m.Text(), Tools: []string{}})
		case ai.RoleAssistant:
			text := strings.TrimSpace(m.Text())
			if text == "" && len(m.ToolCalls()) == 0 {
				continue
			}
			if len(shown) == 0 || shown[len(shown)-1].Role != ai.RoleAssistant {
				shown = append(shown, message{Role: ai.RoleAssistant, Tools: []string{}})
			}
			last := &shown[len(shown)-1]
			if last.Text != "" && text != "" {
				last.Text += "\n\n"
			}
			last.Text += text
			for _, call := range m.ToolCalls() {
				last.Tools = append(last.Tools, call.Name)
			}
		}
	}

	return shown
}
