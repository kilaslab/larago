package services

import (
	"cmp"
	"strings"

	"go.laravel.com/ai"
	"go.laravel.com/config"
)

// AI says which provider answers the assistant's prompts.
type AI struct {
	// Provider is the zero target unless AI_PROVIDER is openrouter or empty, so
	// the framework picks its own provider for every other name.
	Provider ai.ProviderTarget
	// MissingKey names the .env variable to fill in before the provider works.
	MissingKey string
}

// aiKeys names the .env variable with the key of each provider. A provider
// that is not here, such as ollama, works without one.
var aiKeys = map[string]string{
	"openrouter":    "OPENROUTER_API_KEY",
	"anthropic":     "ANTHROPIC_API_KEY",
	"openai":        "OPENAI_API_KEY",
	"gemini":        "GEMINI_API_KEY",
	"xai":           "XAI_API_KEY",
	"laravel-cloud": "LARAVEL_CLOUD_MODEL_GATEWAY_API_KEY",
}

// newAI adds OpenRouter, which has no built-in provider in the framework but
// speaks the same API as OpenAI.
func newAI(env *config.Env) AI {
	provider := strings.ToLower(cmp.Or(env.String("AI_PROVIDER", ""), "openrouter"))

	var settings AI
	if name := aiKeys[provider]; name != "" && env.String(name, "") == "" {
		settings.MissingKey = name
	}
	if provider == "openrouter" {
		settings.Provider = ai.OpenAICompatible(env.String("OPENROUTER_URL", "https://openrouter.ai/api/v1"), env.String("OPENROUTER_API_KEY", "")).
			Option("name", "openrouter").
			WithModel(ai.ModelID(env.String("OPENROUTER_MODEL", "openrouter/free")))
	}

	return settings
}
