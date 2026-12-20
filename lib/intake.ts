import { z } from "zod";

export const workloadSchema = z.object({
  lines: z.array(z.object({
    id: z.string().min(1).optional(),
    provider: z.enum(["OpenAI","Anthropic","Google","Mistral","DeepSeek","Groq"]),
    modelId: z.string().min(1),
    requests: z.number().int().positive().max(100_000_000),
    inputTokens: z.number().int().positive().max(2_000_000),
    outputTokens: z.number().int().positive().max(2_000_000),
    taskType: z.enum(["chat","classification","summarisation","code","rag","agent"]),
    quality: z.enum(["frontier","good","cheap"]),
    repeatedPrefixShare: z.number().min(0).max(1),
    batchShare: z.number().min(0).max(1),
    inferred: z.boolean().optional(),
  })).min(1).max(10),
});

