# Model Quality Tiers

The engine stores a 1–5 quality score per task type. "Good" requires 4; "cheap" requires 3; "frontier" requires 5. These placements are judgments, not universal rankings.

- OpenAI model documentation and GPT-5 API pricing: https://platform.openai.com/docs/models
- Anthropic model comparison: https://platform.claude.com/docs/en/about-claude/models
- Google Gemini model comparison: https://ai.google.dev/gemini-api/docs/models
- Mistral model overview: https://docs.mistral.ai/getting-started/models/models_overview/
- DeepSeek model pricing and capabilities: https://api-docs.deepseek.com/quick_start/pricing
- Groq hosted models: https://console.groq.com/docs/models

Judgment:
- Frontier: Opus 4.1, GPT-5, Gemini 2.5 Pro, Mistral Large, and DeepSeek-V4-Pro receive frontier scores for complex reasoning and agent tasks.
- Mid: Sonnet 4, GPT-5 mini, Gemini 2.5 Flash, Mistral Medium, DeepSeek-V3, and Llama 4 Maverick receive good scores for chat, summarisation, RAG, and many extraction jobs.
- Small: GPT-5 nano, Claude Haiku 3.5, Gemini 2.5 Flash-Lite, Mistral Small, DeepSeek-Flash, Llama 4 Scout, and Llama 3.1 8B receive small-task scores.
- Every user should validate a sampled workload against an organization's own quality bar.
