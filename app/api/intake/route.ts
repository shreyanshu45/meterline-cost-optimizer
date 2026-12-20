import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { ZodError } from "zod";
import { MODELS } from "@/lib/models";
import { workloadSchema } from "@/lib/intake";

const windows = new Map<string, { count: number; started: number }>();
let estimatedDailyCost = 0;
let dailyStarted = Date.now();
const MAX_PROMPT_LENGTH = 4000;
const MAX_REQUESTS_PER_MINUTE = 10;
const REQUEST_TIMEOUT_MS = 12_000;
const HARD_DAILY_SPEND_CAP_USD = 5;
const CONSERVATIVE_CALL_COST_USD = 0.02;

function extractJsonValue(raw: string) {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const objectStart = trimmed.indexOf("{");
  const arrayStart = trimmed.indexOf("[");
  let start = objectStart;
  let end = trimmed.lastIndexOf("}");
  if (arrayStart >= 0 && (objectStart < 0 || arrayStart < objectStart)) {
    start = arrayStart;
    end = trimmed.lastIndexOf("]");
  }
  if (start < 0 || end <= start) throw new Error("Gemini returned no JSON value");
  return JSON.parse(trimmed.slice(start, end + 1));
}

function normalizeExtraction(value: unknown, sourceText: string) {
  const data = Array.isArray(value) ? { lines:value } : value;
  if (!data || typeof data !== "object" || !("lines" in data) || !Array.isArray(data.lines)) {
    throw new Error("Gemini returned no workload lines");
  }
  const providerMap: Record<string, "OpenAI" | "Anthropic" | "Google" | "Mistral" | "DeepSeek" | "Groq"> = {
    openai:"OpenAI", anthropic:"Anthropic", google:"Google", gemini:"Google",
    mistral:"Mistral", deepseek:"DeepSeek", groq:"Groq",
  };
  const taskMap: Record<string, "chat" | "classification" | "summarisation" | "code" | "rag" | "agent"> = {
    chat:"chat", "support chat":"chat", "chat assistant":"chat",
    classification:"classification", extraction:"classification", "classification/extraction":"classification",
    summarisation:"summarisation", summarization:"summarisation",
    code:"code", "code generation":"code",
    rag:"rag", "rag/q&a":"rag", "q&a":"rag",
    agent:"agent", "agentic/multi-step":"agent", "agentic":"agent",
  };
  const qualityMap: Record<string, "frontier" | "good" | "cheap"> = {
    frontier:"frontier", "must stay frontier":"frontier",
    good:"good", "good enough":"good", "good enough is fine":"good",
    cheap:"cheap", "cheapest":"cheap", "cheapest that works":"cheap",
  };
  const numberValue = (value: unknown, fallback:number) =>
    typeof value === "number" && Number.isFinite(value) ? value : fallback;
  const parseCount = (match: RegExpMatchArray | null, fallback:number) => {
    if (!match) return fallback;
    const raw = match[1].replace(/,/g, "");
    let result = Number(raw);
    if (/k\b/i.test(match[0]) || /thousand/i.test(match[0])) result *= 1000;
    return Number.isFinite(result) ? result : fallback;
  };
  const requestsFromText = parseCount(
    sourceText.match(/([0-9][0-9,]*)(?:\s*(?:k|thousand))?\s*(?:requests|chats|tickets)\s*(?:a month|per month|monthly)?/i),
    40000,
  );
  const inputFromText = parseCount(
    sourceText.match(/([0-9][0-9,]*)\s*(?:average\s*)?(?:input|prompt)\s*tokens?/i),
    1500,
  );
  const outputFromText = parseCount(
    sourceText.match(/([0-9][0-9,]*)\s*(?:average\s*)?(?:output|response)\s*tokens?/i),
    500,
  );
  const modelMatch = MODELS.find((model) =>
    sourceText.toLowerCase().includes(model.name.toLowerCase()) ||
    sourceText.toLowerCase().includes(model.id.toLowerCase())
  );
  const lines = data.lines.map((raw: unknown, index:number) => {
    const line = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    const providerKey = String(line.provider ?? "OpenAI").toLowerCase();
    const provider = providerMap[providerKey] ?? "OpenAI";
    const modelId = String(line.modelId ?? "gpt-5");
    const taskKey = String(line.taskType ?? "chat").toLowerCase();
    const qualityKey = String(line.quality ?? "good").toLowerCase();
    const repeated = numberValue(line.repeatedPrefixShare, 0);
    const batch = numberValue(line.batchShare, 0);
    return {
      id:`extracted-${index+1}`,
      modelId:modelMatch?.id ?? modelId,
      provider:modelMatch?.provider ?? provider,
      requests:Math.max(1, Math.min(100_000_000, Math.round(requestsFromText))),
      inputTokens:Math.max(1, Math.min(2_000_000, Math.round(inputFromText))),
      outputTokens:Math.max(1, Math.min(2_000_000, Math.round(outputFromText))),
      taskType:taskMap[taskKey] ?? "chat",
      quality:qualityMap[qualityKey] ?? "good",
      repeatedPrefixShare:Math.max(0, Math.min(1, repeated)),
      batchShare:Math.max(0, Math.min(1, batch)),
      inferred:true,
    };
  });
  return { lines };
}

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (now - dailyStarted > 86_400_000) {
    estimatedDailyCost = 0;
    dailyStarted = now;
  }
  if (estimatedDailyCost + CONSERVATIVE_CALL_COST_USD > HARD_DAILY_SPEND_CAP_USD) {
    return NextResponse.json(
      { error:"Daily AI spend cap reached. Use the manual form." },
      { status:503 },
    );
  }

  const bucket = windows.get(ip);
  if (!bucket || now - bucket.started > 60_000) windows.set(ip, { count:1, started:now });
  else if (bucket.count >= MAX_REQUESTS_PER_MINUTE) {
    return NextResponse.json(
      { error:"Too many requests. Try again in a minute." },
      { status:429 },
    );
  }
  else bucket.count++;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error:"Invalid request body." }, { status:400 });
  }
  const text = typeof body === "object" && body !== null && "text" in body
    ? String(body.text ?? "")
    : "";
  if (!text.trim()) return NextResponse.json({ error:"Enter a workload description." }, { status:400 });
  if (text.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error:`Description exceeds the ${MAX_PROMPT_LENGTH}-character limit.` },
      { status:413 },
    );
  }
  if (!process.env.GEMINI_API_KEY) {
    return NextResponse.json(
      { error:"AI is not configured. Continue in the manual form." },
      { status:503 },
    );
  }

  try {
    const modelList = MODELS.map((m) => m.id).join(", ");
    const model = process.env.GEMINI_INTAKE_MODEL || "gemini-2.5-flash";
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const intakeModel = genAI.getGenerativeModel({
      model,
      systemInstruction:`Extract workload lines. Return JSON only: {"lines":[{"provider":"OpenAI|Anthropic|Google|Mistral|DeepSeek|Groq","modelId":"...","requests":number,"inputTokens":number,"outputTokens":number,"taskType":"chat|classification|summarisation|code|rag|agent","quality":"frontier|good|cheap","repeatedPrefixShare":0..1,"batchShare":0..1,"inferred":true}]}. Valid model ids: ${modelList}. Infer reasonably and mark every inferred field true. Never invent precise usage: use conservative estimates and explain nothing outside JSON.`,
      generationConfig:{
        temperature:0,
        responseMimeType:"application/json",
      },
    });

    estimatedDailyCost += CONSERVATIVE_CALL_COST_USD;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => {
        reject(new Error("Gemini intake timed out"));
      }, REQUEST_TIMEOUT_MS);
    });
    const result = await Promise.race([
      intakeModel.generateContent(text),
      timeout,
    ]);
    if (timeoutId) clearTimeout(timeoutId);

    const raw = result.response.text();
    const parsed = workloadSchema.parse(normalizeExtraction(extractJsonValue(raw), text));
    return NextResponse.json(parsed);
  } catch (error) {
    if (error instanceof ZodError) {
      const fields = error.issues.slice(0, 3).map((issue) =>
        issue.path.length ? `${issue.path.join(".")}: ${issue.message}` : issue.message
      ).join("; ");
      return NextResponse.json(
        { error:`The AI returned invalid workload fields (${fields}). Continue in the manual form.` },
        { status:422 },
      );
    }
    if (error instanceof Error && /timed out/i.test(error.message)) {
      return NextResponse.json(
        { error:"The AI timed out. Continue in the manual form." },
        { status:504 },
      );
    }
    return NextResponse.json(
      { error:"The AI could not read this description. Continue in the manual form." },
      { status:422 },
    );
  }
}

