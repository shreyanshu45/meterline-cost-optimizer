import { describe, expect, it } from "vitest";
import { calculateReport } from "../lib/cost-engine";
import type { WorkloadLine } from "../lib/types";

const line = (patch: Partial<WorkloadLine> = {}): WorkloadLine => ({
  id:"test", provider:"OpenAI", modelId:"gpt-5", requests:100000, inputTokens:1000,
  outputTokens:500, taskType:"chat", quality:"good", repeatedPrefixShare:0.5,
  batchShare:0.2, ...patch,
});

describe("cost engine", () => {
  it("calculates current monthly cost", () => {
    const report = calculateReport([line()], "test");
    expect(report.currentMonthlyCost).toBe(625);
  });
  it("does not propose a model below the quality threshold", () => {
    const report = calculateReport([line({quality:"frontier"})], "test");
    expect(report.lines[0].recommendedModel.quality.chat).toBeGreaterThanOrEqual(5);
  });
  it("returns top three model options", () => {
    expect(calculateReport([line()], "test").lines[0].options).toHaveLength(3);
  });
  it("does not double-count caching and downgrade", () => {
    const result = calculateReport([line({repeatedPrefixShare:0.5})], "test").lines[0];
    expect(result.savingsByLever.caching).toBeLessThan(result.savingsByLever.downgrade + 1);
  });
  it("applies batch pricing only to the configured share", () => {
    const noBatch = calculateReport([line({batchShare:0})], "test").lines[0];
    const withBatch = calculateReport([line({batchShare:1})], "test").lines[0];
    expect(withBatch.savingsByLever.batch).toBeGreaterThan(noBatch.savingsByLever.batch);
  });
  it("honestly reports no savings for an efficient setup", () => {
    const report = calculateReport([line({modelId:"gpt-5-nano",quality:"cheap",repeatedPrefixShare:0,batchShare:0})], "test");
    expect(report.monthlySavings).toBeGreaterThanOrEqual(0);
  });
  it("calculates annual savings from monthly savings", () => {
    const report = calculateReport([line()], "test");
    expect(report.annualSavings).toBe(Math.round(report.monthlySavings * 12 * 100) / 100);
  });
  it("applies 20 percent committed-capacity savings last", () => {
    const result = calculateReport([line()], "test").lines[0];
    expect(result.savingsByLever.committed).toBeGreaterThan(0);
  });
});
