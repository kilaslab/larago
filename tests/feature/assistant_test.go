package feature_test

// The assistant has its own file because the installer drops it with the
// feature. api_tokens_test.go is the closest match, but shares no setup.

import (
	"strings"
	"testing"

	"go.laravel.com/ai"
	"go.laravel.com/aitest"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/laraveltest"

	"app/agents"
	"app/database/factories"
	"app/models"
	"app/services"
	"app/tests"
)

// ask sends a message to the assistant as the signed-in user and returns the
// body of the stream.
func ask(t *testing.T, client *laraveltest.Client, message string, conversation ai.ConversationID) string {
	t.Helper()

	return client.PostJSON("/assistant", map[string]any{"message": message, "conversation_id": conversation}).AssertOK().Body
}

// chats returns the user's conversations, newest first.
func chats(t *testing.T, client *laraveltest.Client, user *models.User) []ai.Conversation {
	t.Helper()
	list, err := ai.Conversations().ListFor(client.Context(), ai.OwnerForUser(user), 10)
	if err != nil {
		t.Fatal(err)
	}

	return list
}

func TestTheAssistantAnswersAndRemembersTheChat(t *testing.T) {
	client := tests.New(t)
	fake := aitest.New(client).PreventStrayPrompts()
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	client.Get("/assistant").AssertOK().AssertInertia("assistant/index").AssertProp("messages", []any{})
	client.PostJSON("/assistant", map[string]any{"message": ""}).AssertInvalid("message")
	client.PostJSON("/assistant", map[string]any{"message": strings.Repeat("a", 4001)}).AssertInvalid("message")
	fake.AssertNothingPrompted()

	call := aitest.Call("my_account", map[string]any{})
	call.Text = "Let me check."
	fake.Respond(call, aitest.Text("You are "+user.Name+"."))
	stream := ask(t, client, "Who am I?", "")
	for _, event := range []string{"event: stream_start", "event: text_delta", "event: stream_end"} {
		if !strings.Contains(stream, event) {
			t.Fatalf("the stream has no %q:\n%s", event, stream)
		}
	}
	fake.AssertToolCalled("my_account")
	// Free models may keep what they are sent, so the address stays here.
	if strings.Contains(stream, user.Email) {
		t.Fatal("the tool sent the user's email address to the model")
	}

	list := chats(t, client, &user)
	if len(list) != 1 {
		t.Fatalf("got %d chats, want 1", len(list))
	}
	url := "/assistant/" + string(list[0].ID)
	client.Get(url).AssertOK().
		AssertProp("conversation.title", "Who am I?").
		AssertProp("messages.0.text", "Who am I?").
		AssertProp("messages.1.text", "Let me check.\n\nYou are "+user.Name+".").
		AssertProp("messages.1.tools", []any{"my_account"})

	fake.Respond(aitest.Text("Any time."))
	ask(t, client, "Thanks!", list[0].ID)
	client.Get(url).AssertProp("messages.3.text", "Any time.")

	client.From(url).DeleteJSON(url, nil).AssertRedirect("/assistant")
	client.Get(url).AssertNotFound()
	client.AssertDatabaseMissing("agent_conversation_messages", db.Values{"conversation_id": string(list[0].ID)})
}

func TestAFailedAnswerCanBeTriedAgain(t *testing.T) {
	client := tests.New(t)
	fake := aitest.New(client).PreventStrayPrompts()
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	fake.Respond(aitest.Overloaded())
	if stream := ask(t, client, "Hello", ""); !strings.Contains(stream, "event: error") {
		t.Fatalf("the stream has no error event:\n%s", stream)
	}

	chat := chats(t, client, &user)[0]
	fake.Respond(aitest.Text("Hi there."))
	ask(t, client, "", chat.ID)
	client.Get("/assistant/"+string(chat.ID)).
		AssertProp("messages.0.text", "Hello").
		AssertProp("messages.1.text", "Hi there.").
		AssertProp("unanswered", false).
		AssertPropMissing("messages.2")

	// The tool call is saved before the second step fails.
	fake.Respond(aitest.Call("my_account", map[string]any{}), aitest.Overloaded())
	ask(t, client, "Who am I?", chat.ID)
	client.Get("/assistant/"+string(chat.ID)).AssertProp("messages.3.text", "").AssertProp("unanswered", true)
	fake.Respond(aitest.Text("You are you."))
	ask(t, client, "", chat.ID)
	client.Get("/assistant/"+string(chat.ID)).
		AssertProp("messages.3.text", "You are you.").
		AssertProp("unanswered", false)

	// Some models finish without a word.
	fake.Respond(aitest.Text(""))
	ask(t, client, "Still there?", chat.ID)
	client.Get("/assistant/"+string(chat.ID)).AssertPropMissing("messages.5").AssertProp("unanswered", true)
	fake.Respond(aitest.Text("Yes."))
	ask(t, client, "", chat.ID)
	client.Get("/assistant/"+string(chat.ID)).
		AssertProp("messages.5.text", "Yes.").
		AssertProp("unanswered", false)
}

func TestTheWholeChatAndTheWholeHistoryAreShown(t *testing.T) {
	client := tests.New(t)
	fake := aitest.New(client).PreventStrayPrompts()
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	fake.Respond(aitest.Text("Hi."))
	ask(t, client, "The first question", "")
	chat := chats(t, client, &user)[0]
	// The model gets to see the last 100 messages; the user sees them all. These
	// skip HTTP because of its rate limit.
	provider := services.From(client.Context()).AI.Provider
	for range 60 {
		for _, id := range []ai.ConversationID{chat.ID, ""} {
			fake.Respond(aitest.Text("Sure."))
			if _, err := agents.Assistant.Prompt("And then?").Provider(provider).Conversation(id, ai.OwnerForUser(&user)).Run(client.Context()); err != nil {
				t.Fatal(err)
			}
		}
	}

	client.Get("/assistant/"+string(chat.ID)).
		AssertProp("messages.0.text", "The first question").
		AssertPropCount("messages", 122).
		AssertPropCount("conversations", 61)
}

func TestTheAssistantNamesTheMissingKey(t *testing.T) {
	for _, test := range []struct {
		env     map[string]string
		missing string
	}{
		{map[string]string{}, "OPENROUTER_API_KEY"},
		{map[string]string{"AI_PROVIDER": "", "OPENROUTER_API_KEY": "key"}, ""},
		{map[string]string{"AI_PROVIDER": "Anthropic"}, "ANTHROPIC_API_KEY"},
		{map[string]string{"AI_PROVIDER": "anthropic", "ANTHROPIC_API_KEY": "key"}, ""},
		{map[string]string{"AI_PROVIDER": "ollama"}, ""},
	} {
		if got := services.New(config.NewEnv(test.env), nil).AI.MissingKey; got != test.missing {
			t.Errorf("%v: the missing key is %q, want %q", test.env, got, test.missing)
		}
	}
}

func TestAChatDeletedDuringItsAnswerLeavesNothingBehind(t *testing.T) {
	client := tests.New(t)
	fake := aitest.New(client).PreventStrayPrompts()
	user := client.Create(factories.User)
	signIn(t, client, &user, false)

	fake.RespondFunc(func(aitest.RecordedRequest) (aitest.Reply, error) {
		chat := chats(t, client, &user)[0]
		if err := ai.Conversations().Delete(client.Context(), chat.ID); err != nil {
			return aitest.Reply{}, err
		}

		return aitest.Text("Too late."), nil
	})
	ask(t, client, "Hello", "")
	client.AssertDatabaseEmpty("agent_conversation_messages")
}

func TestUsersCannotReachEachOthersChats(t *testing.T) {
	client := tests.New(t)
	fake := aitest.New(client).PreventStrayPrompts()
	owner := client.Create(factories.User)
	other := client.Create(factories.User)

	client.Get("/assistant").AssertRedirect("/login")

	signIn(t, client, &owner, false)
	fake.Respond(aitest.Text("Noted."))
	ask(t, client, "My secret", "")
	chat := chats(t, client, &owner)[0]
	url := "/assistant/" + string(chat.ID)

	browser := client.NewBrowser()
	signIn(t, browser, &other, false)
	browser.Get("/assistant").AssertProp("conversations", []any{})
	browser.Get(url).AssertNotFound()
	browser.PostJSON("/assistant", map[string]any{"message": "Hi", "conversation_id": chat.ID}).AssertNotFound()
	browser.DeleteJSON(url, nil).AssertNotFound()
	client.Get(url).AssertProp("messages.0.text", "My secret")
}

func TestDeletingAnAccountDeletesItsChats(t *testing.T) {
	client := tests.New(t)
	fake := aitest.New(client).PreventStrayPrompts()
	user := client.Create(factories.User)
	bystander := client.Create(factories.User)

	for _, account := range []*models.User{&user, &bystander} {
		browser := client.NewBrowser()
		signIn(t, browser, account, false)
		fake.Respond(aitest.Text("Hi."))
		ask(t, browser, "Hello", "")
	}

	signIn(t, client, &user, false)
	client.From("/user/profile").DeleteJSON("/user", map[string]string{"password": "password"}).AssertRedirect("/login")

	if left := chats(t, client, &user); len(left) != 0 {
		t.Fatalf("%d chats are left", len(left))
	}
	client.AssertDatabaseMissing("agent_conversation_messages", db.Values{"user_id": user.AuthIdentifier()})
	if kept := chats(t, client, &bystander); len(kept) != 1 {
		t.Fatalf("another user has %d chats, want 1", len(kept))
	}
	// @lgs-if dashboard

	admin := adminUser(client)
	client.ActingAs(&admin).DeleteJSON("/users/"+bystander.AuthIdentifier(), nil).AssertRedirect("/users")
	if left := chats(t, client, &bystander); len(left) != 0 {
		t.Fatalf("%d chats are left after an admin deleted the user", len(left))
	}
	client.AssertDatabaseEmpty("agent_conversation_messages")
	// @lgs-end
}
