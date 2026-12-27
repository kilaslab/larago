---
title: AI assistant
description: The chat page that --features ai adds, the providers and free models it works with, and how to give it tools.
---

Pass `--features ai` (or tick it in the wizard) to add a chat page at `/assistant`, linked from the sidebar. It is a small, complete example of the [AI SDK](https://laravel.com/go/ai) in Laravel for Go:

```bash
npx create-larago my-saas --template dashboard --features ai --yes
```

- Answers stream in as the model writes them.
- Chats are saved per user. The **History** menu opens an earlier one, and a user can delete a chat.
- One example tool, `my_account`, lets the assistant look up the signed-in user's name and the date they joined.
- When an answer fails, the message stays, with a **Try again** button.

It works in the `dashboard` and `barebone` templates, with Svelte or React.

## Set the key

The starter uses [OpenRouter](https://openrouter.ai), which has free models. Make a key at [openrouter.ai/keys](https://openrouter.ai/keys) and put it in `.env`, then restart the app:

```ini
AI_PROVIDER=openrouter
OPENROUTER_API_KEY=
OPENROUTER_MODEL=openrouter/free
```

`openrouter/free` picks a free model that is available. To keep to one model, set `OPENROUTER_MODEL` to its name from [openrouter.ai/models](https://openrouter.ai/models); the example tool needs a model with tool support. Free models have daily limits and may keep what you send them, so choose a paid one for real user data.

For a provider that the framework supports itself, set its name and its key, such as `AI_PROVIDER=anthropic` with `ANTHROPIC_API_KEY`. While the key is empty, the page says which one to add.

## Routes

| Method | Path | Handler |
| --- | --- | --- |
| `GET` | `/assistant` | `assistant.Index` shows a new chat |
| `POST` | `/assistant` | `assistant.Store` streams the answer as server-sent events, 20 messages a minute per user |
| `GET` | `/assistant/{conversation}` | `assistant.Show` |
| `DELETE` | `/assistant/{conversation}` | `assistant.Destroy` |

Every query is scoped to the signed-in user, so another user's chat answers `404`. Deleting a user also deletes their chats.

## Change what it does

The agent lives in `agents/assistant.go`: its instructions, the number of steps it may take and its tools. A tool is a Go function with a name and a description:

```go
var CountTeammates = ai.Function("count_teammates", "Count the people in the app.",
	func(ctx context.Context, _ struct{}) (int, error) {
		return model.Query[models.User]().Count(ctx)
	},
)
```

Add it with `Tools(MyAccount, CountTeammates)`. What a tool returns goes to the AI provider, so return only what the answer needs. Read the user from `models.CurrentUser(ctx)`, never from the tool's input, which the model writes.

The provider is set up in `services/ai.go`, and the page in `resources/js/modules/assistant/`. Tests use the framework's fake provider and never call a real model; see `tests/feature/assistant_test.go`.
