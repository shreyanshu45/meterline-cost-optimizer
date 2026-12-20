# Pricing Sources

Prices are a submission snapshot checked 2026-12-20. Revisit official pages before deployment and update every dependent estimate.

- OpenAI: https://platform.openai.com/docs/pricing
- Anthropic: https://platform.claude.com/docs/en/about-claude/pricing
- Google Gemini: https://ai.google.dev/gemini-api/docs/pricing
- Mistral: https://docs.mistral.ai/getting-started/models/models_overview/
- DeepSeek: https://api-docs.deepseek.com/quick_start/pricing
- Groq: https://console.groq.com/docs/models

All engine prices are listed in `lib/models.ts` in dollars per 1 million input/output tokens. Prompt-cache reads use the provider cache-read price. Batch uses a 50% list-price multiplier until provider-specific rules are updated. Committed capacity is explicitly modeled as 20% off the final optimized list cost.
