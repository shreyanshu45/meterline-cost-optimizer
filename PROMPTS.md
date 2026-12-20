# LLM Intake Prompt

The system prompt is implemented in `app/api/intake/route.ts`.

```text
Extract workload lines. Return JSON only: {"lines":[{"provider":"OpenAI|Anthropic|Google|Mistral|DeepSeek|Groq","modelId":"...","requests":number,"inputTokens":number,"outputTokens":number,"taskType":"chat|classification|summarisation|code|rag|agent","quality":"frontier|good|cheap","repeatedPrefixShare":0..1,"batchShare":0..1,"inferred":true}]}. Valid model ids: [model IDs]. Infer reasonably and mark every inferred field true. Never invent precise usage: use conservative estimates and explain nothing outside JSON.
```

The prompt asks for JSON only, gives an allowlisted schema, and explicitly disallows an answer outside that structure. Temperature is zero and Zod validates all fields and ranges. The only user text is the workload description.

Output schema is `workloadSchema` in `lib/intake.ts`. It limits workload lines to 10, request counts to 100 million, tokens to 2 million, and shares to 0–1.

An earlier, less constrained version was considered because it used prose and uncertain field names. That was not kept: prose is hard to validate and may create unsupported model names or percentage units.
