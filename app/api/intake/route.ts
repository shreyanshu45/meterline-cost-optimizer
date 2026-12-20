import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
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
    const parsed = workloadSchema.parse(JSON.parse(raw));
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error:"The AI could not read this description. Continue in the manual form." }, { status:422 });
  }
}

