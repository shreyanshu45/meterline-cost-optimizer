import { describe, expect, it } from "vitest";
import { workloadSchema } from "../lib/intake";

const valid = {provider:"OpenAI",modelId:"gpt-5",requests:40000,inputTokens:1500,outputTokens:500,taskType:"chat",quality:"good",repeatedPrefixShare:0.5,batchShare:0.1};

describe("LLM intake schema", () => {
  it("accepts valid structured output", () => expect(workloadSchema.safeParse({lines:[valid]}).success).toBe(true));
  it("rejects missing model id", () => expect(workloadSchema.safeParse({lines:[{...valid,modelId:""}]}).success).toBe(false));
  it("rejects negative request counts", () => expect(workloadSchema.safeParse({lines:[{...valid,requests:-1}]}).success).toBe(false));
  it("rejects shares above one", () => expect(workloadSchema.safeParse({lines:[{...valid,batchShare:1.1}]}).success).toBe(false));
  it("rejects unsupported task types", () => expect(workloadSchema.safeParse({lines:[{...valid,taskType:"audio"}]}).success).toBe(false));
  it("requires at least one line", () => expect(workloadSchema.safeParse({lines:[]}).success).toBe(false));
  it("rejects a model that does not belong to the provider", () => {
    expect(workloadSchema.safeParse({lines:[{...valid,provider:"Anthropic",modelId:"gpt-5"}]}).success).toBe(false);
  });
  it("rejects unknown model ids", () => {
    expect(workloadSchema.safeParse({lines:[{...valid,modelId:"made-up-model"}]}).success).toBe(false);
  });
  it("rejects extra fields in strict LLM output", () => {
    expect(workloadSchema.safeParse({lines:[{...valid,unexpected:"value"}]}).success).toBe(false);
  });
});
