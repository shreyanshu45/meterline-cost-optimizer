import type { Model } from "./types";

const quality = (frontier: number, mid: number) => ({
  chat: frontier,
  classification: mid,
  summarisation: mid,
  code: frontier,
  rag: mid,
  agent: frontier,
});

export const MODELS: Model[] = [
  { id:"gpt-5", provider:"OpenAI", name:"GPT-5", tier:"frontier", inputPrice:1.25, outputPrice:10, cacheReadPrice:0.125, batchMultiplier:0.5, quality:quality(5,5), source:"https://platform.openai.com/docs/pricing" },
  { id:"gpt-5-mini", provider:"OpenAI", name:"GPT-5 mini", tier:"mid", inputPrice:0.25, outputPrice:2, cacheReadPrice:0.025, batchMultiplier:0.5, quality:quality(4,5), source:"https://platform.openai.com/docs/pricing" },
  { id:"gpt-5-nano", provider:"OpenAI", name:"GPT-5 nano", tier:"small", inputPrice:0.05, outputPrice:0.40, cacheReadPrice:0.005, batchMultiplier:0.5, quality:quality(3,5), source:"https://platform.openai.com/docs/pricing" },
  { id:"claude-opus-4-1", provider:"Anthropic", name:"Claude Opus 4.1", tier:"frontier", inputPrice:15, outputPrice:75, cacheReadPrice:1.50, batchMultiplier:0.5, quality:quality(5,5), source:"https://platform.claude.com/docs/en/about-claude/pricing" },
  { id:"claude-sonnet-4", provider:"Anthropic", name:"Claude Sonnet 4", tier:"mid", inputPrice:3, outputPrice:15, cacheReadPrice:0.30, batchMultiplier:0.5, quality:quality(4,5), source:"https://platform.claude.com/docs/en/about-claude/pricing" },
  { id:"claude-haiku-3-5", provider:"Anthropic", name:"Claude Haiku 3.5", tier:"small", inputPrice:0.80, outputPrice:4, cacheReadPrice:0.08, batchMultiplier:0.5, quality:quality(3,5), source:"https://platform.claude.com/docs/en/about-claude/pricing" },
  { id:"gemini-2-5-pro", provider:"Google", name:"Gemini 2.5 Pro", tier:"frontier", inputPrice:1.25, outputPrice:10, cacheReadPrice:0.125, batchMultiplier:0.5, quality:quality(5,5), source:"https://ai.google.dev/gemini-api/docs/pricing" },
  { id:"gemini-2-5-flash", provider:"Google", name:"Gemini 2.5 Flash", tier:"mid", inputPrice:0.30, outputPrice:2.50, cacheReadPrice:0.03, batchMultiplier:0.5, quality:quality(4,5), source:"https://ai.google.dev/gemini-api/docs/pricing" },
  { id:"gemini-2-5-flash-lite", provider:"Google", name:"Gemini 2.5 Flash-Lite", tier:"small", inputPrice:0.10, outputPrice:0.40, cacheReadPrice:0.01, batchMultiplier:0.5, quality:quality(3,5), source:"https://ai.google.dev/gemini-api/docs/pricing" },
  { id:"mistral-large", provider:"Mistral", name:"Mistral Large", tier:"frontier", inputPrice:2, outputPrice:6, cacheReadPrice:0.20, batchMultiplier:0.5, quality:quality(5,5), source:"https://docs.mistral.ai/getting-started/models/models_overview/" },
  { id:"mistral-medium", provider:"Mistral", name:"Mistral Medium", tier:"mid", inputPrice:0.40, outputPrice:2, cacheReadPrice:0.04, batchMultiplier:0.5, quality:quality(4,5), source:"https://docs.mistral.ai/getting-started/models/models_overview/" },
  { id:"mistral-small", provider:"Mistral", name:"Mistral Small", tier:"small", inputPrice:0.10, outputPrice:0.30, cacheReadPrice:0.01, batchMultiplier:0.5, quality:quality(3,5), source:"https://docs.mistral.ai/getting-started/models/models_overview/" },
  { id:"deepseek-v4-pro", provider:"DeepSeek", name:"DeepSeek-V4-Pro", tier:"frontier", inputPrice:0.66, outputPrice:1.98, cacheReadPrice:0.022, batchMultiplier:0.5, quality:quality(5,5), source:"https://api-docs.deepseek.com/quick_start/pricing" },
  { id:"deepseek-flash", provider:"DeepSeek", name:"DeepSeek-Flash", tier:"small", inputPrice:0.15, outputPrice:0.60, cacheReadPrice:0.003, batchMultiplier:0.5, quality:quality(3,5), source:"https://api-docs.deepseek.com/quick_start/pricing" },
  { id:"deepseek-v3", provider:"DeepSeek", name:"DeepSeek-V3", tier:"mid", inputPrice:0.27, outputPrice:1.10, cacheReadPrice:0.07, batchMultiplier:0.5, quality:quality(4,5), source:"https://api-docs.deepseek.com/quick_start/pricing" },
  { id:"llama-4-maverick", provider:"Groq", name:"Llama 4 Maverick", tier:"mid", inputPrice:0.50, outputPrice:0.77, cacheReadPrice:0.05, batchMultiplier:0.5, quality:quality(4,5), source:"https://console.groq.com/docs/models" },
  { id:"llama-4-scout", provider:"Groq", name:"Llama 4 Scout", tier:"small", inputPrice:0.11, outputPrice:0.34, cacheReadPrice:0.011, batchMultiplier:0.5, quality:quality(3,5), source:"https://console.groq.com/docs/models" },
  { id:"llama-3-1-8b", provider:"Groq", name:"Llama 3.1 8B", tier:"small", inputPrice:0.05, outputPrice:0.08, cacheReadPrice:0.005, batchMultiplier:0.5, quality:quality(2,4), source:"https://console.groq.com/docs/models" },
];

export const getModel = (id: string) => MODELS.find((model) => model.id === id);

