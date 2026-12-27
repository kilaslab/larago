package services

import (
	"strings"

	"go.laravel.com/ai"
	"go.laravel.com/config"
)

// AI says which provider answers the assistant's prompts.
type AI struct {
	// Provider is the zero target unless AI_PROVIDER is openrouter, so the
	// framework picks its own provider for every other name.
	Provider ai.ProviderTarget
	// MissingKey names the .env variable to fill in before OpenRouter works.
	MissingKey string
}

// newAI adds OpenRouter, which has no built-in provider in the framework but
// speaks the same API as OpenAI.
func newAI(env *config.Env) AI {
	if !strings.EqualFold(env.String("AI_PROVIDER", ""), "openrouter") {
		return AI{}
	}

	key := env.String("OPENROUTER_API_KEY", "")
	provider := ai.OpenAICompatible(env.String("OPENROUTER_URL", "https://openrouter.ai/api/v1"), key).
		Option("name", "openrouter").
		WithModel(ai.ModelID(env.String("OPENROUTER_MODEL", "openrouter/free")))
	if key == "" {
		return AI{Provider: provider, MissingKey: "OPENROUTER_API_KEY"}
	}

	return AI{Provider: provider}
}
