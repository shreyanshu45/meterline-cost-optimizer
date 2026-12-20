export type Provider = "OpenAI" | "Anthropic" | "Google" | "Mistral" | "DeepSeek" | "Groq";
export type TaskType = "chat" | "classification" | "summarisation" | "code" | "rag" | "agent";
export type QualityRequirement = "frontier" | "good" | "cheap";

export interface Model {
  id: string;
  provider: Provider;
  name: string;
  tier: "frontier" | "mid" | "small";
  inputPrice: number;
  outputPrice: number;
  cacheReadPrice: number;
  batchMultiplier: number;
  quality: Record<TaskType, number>;
  source: string;
}

export interface WorkloadLine {
  id: string;
  provider: Provider;
  modelId: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  taskType: TaskType;
  quality: QualityRequirement;
  repeatedPrefixShare: number;
  batchShare: number;
  inferred?: boolean;
}

export interface LeverSaving {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committed: number;
}

export interface LineResult {
  line: WorkloadLine;
  currentCost: number;
  recommendedModel: Model;
  optimizedCost: number;
  savings: number;
  reason: string;
  savingsByLever: LeverSaving;
  options: Array<{ model: Model; cost: number; tradeOff: string }>;
}

export interface CostReport {
  id: string;
  createdAt: string;
  lines: LineResult[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
}

