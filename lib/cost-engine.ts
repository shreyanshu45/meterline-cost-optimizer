import { MODELS, getModel } from "./models";
import type { CostReport, LeverSaving, LineResult, Model, TaskType, WorkloadLine } from "./types";

const round = (value: number) => Math.round(value * 100) / 100;
const monthlyCost = (model: Model, line: WorkloadLine) =>
  (line.requests * (line.inputTokens * model.inputPrice + line.outputTokens * model.outputPrice)) / 1_000_000;

const minimumQuality = (task: TaskType, quality: WorkloadLine["quality"]) =>
  quality === "frontier" ? 5 : quality === "good" ? 4 : 3;

const tradeOff = (model: Model) => {
  if (model.tier === "frontier") return "Highest-quality fit, with the highest cost.";
  if (model.tier === "mid") return "Good balance of quality and cost for this task.";
  return "Lowest-cost option; verify outputs for complex or safety-sensitive work.";
};

export function calculateReport(lines: WorkloadLine[], id = crypto.randomUUID?.() ?? `${Date.now()}`): CostReport {
  const results: LineResult[] = lines.map((line) => {
    const current = getModel(line.modelId);
    if (!current) throw new Error(`Unknown model: ${line.modelId}`);

    const minimum = minimumQuality(line.taskType, line.quality);
    const eligible = MODELS.filter((model) => model.quality[line.taskType] >= minimum);
    const ranked = [...eligible].sort((a, b) =>
      monthlyCost(a, line) - monthlyCost(b, line) ||
      b.quality[line.taskType] - a.quality[line.taskType]
    );
    const recommended = ranked[0];
    const options = ranked.slice(0, 3).map((model) => ({
      model,
      cost: round(monthlyCost(model, line)),
      tradeOff: tradeOff(model),
    }));

    const currentMonthly = monthlyCost(current, line);
    const downgradeCost = monthlyCost(recommended, line);
    const downgrade = Math.max(0, currentMonthly - downgradeCost);

    const repeatTokens = line.inputTokens * line.repeatedPrefixShare;
    const cachedCost = (line.requests * (
      ((line.inputTokens - repeatTokens) * recommended.inputPrice) +
      (repeatTokens * recommended.cacheReadPrice) +
      (line.outputTokens * recommended.outputPrice)
    )) / 1_000_000;
    const caching = Math.max(0, downgradeCost - cachedCost);

    const afterCache = cachedCost;
    const batchCost = afterCache * (1 - line.batchShare * (1 - recommended.batchMultiplier));
    const batch = Math.max(0, afterCache - batchCost);

    const easySplit = line.taskType === "classification" || line.taskType === "summarisation" ? 0.30 : 0.15;
    const smallCandidates = MODELS.filter((model) =>
      model.tier === "small" && model.quality[line.taskType] >= Math.min(minimum, 3)
    ).sort((a, b) => monthlyCost(a, line) - monthlyCost(b, line));
    const small = smallCandidates[0] ?? recommended;
    const smallCost = monthlyCost(small, line);
    const routedCost = batchCost - easySplit * (batchCost - smallCost);
    const routing = Math.max(0, batchCost - routedCost);

    const afterRouting = routedCost;
    const committedCost = afterRouting * 0.80;
    const committed = Math.max(0, afterRouting - committedCost);

    const optimizedCost = committedCost;
    const saving: LeverSaving = {
      downgrade: round(downgrade),
      caching: round(caching),
      batch: round(batch),
      routing: round(routing),
      committed: round(committed),
    };
    const savings = round(currentMonthly - optimizedCost);

    return {
      line,
      currentCost: round(currentMonthly),
      recommendedModel: recommended,
      optimizedCost: round(optimizedCost),
      savings: Math.max(0, savings),
      reason: `${recommended.name} meets the ${line.quality === "cheap" ? "lowest-cost" : line.quality === "good" ? "good-enough" : "frontier"} quality target for ${line.taskType} workloads.`,
      savingsByLever: saving,
      options,
    };
  });

  const currentMonthlyCost = round(results.reduce((sum, result) => sum + result.currentCost, 0));
  const optimizedMonthlyCost = round(results.reduce((sum, result) => sum + result.optimizedCost, 0));
  const monthlySavings = round(Math.max(0, currentMonthlyCost - optimizedMonthlyCost));
  return {
    id,
    createdAt: new Date().toISOString(),
    lines: results,
    currentMonthlyCost,
    optimizedMonthlyCost,
    monthlySavings,
    annualSavings: round(monthlySavings * 12),
  };
}

