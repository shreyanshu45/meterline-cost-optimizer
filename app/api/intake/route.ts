import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { MODELS } from "@/lib/models";
import { workloadSchema } from "@/lib/intake";

const windows = new Map<string, { count:number; started:number }>();
let dailyCost = 0;
let dailyStarted = Date.now();

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  if (now - dailyStarted > 86_400_000) { dailyCost = 0; dailyStarted = now; }
  if (dailyCost >= 5) return NextResponse.json({ error:"Daily AI spend cap reached. Use the manual form." }, { status:503 });
  const bucket = windows.get(ip);
  if (!bucket || now - bucket.started > 60_000) windows.set(ip, { count:1, started:now });
  else if (bucket.count >= 10) return NextResponse.json({ error:"Too many requests. Try again in a minute." }, { status:429 });
  else bucket.count++;

  const body = await request.json();
  const text = String(body.text ?? "").slice(0, 4000);
  if (!text.trim()) return NextResponse.json({ error:"Enter a workload description." }, { status:400 });
  if (!process.env.OPENAI_API_KEY) return NextResponse.json({ error:"AI is not configured. Continue in the manual form." }, { status:503 });

  try {
    const client = new OpenAI({ apiKey:process.env.OPENAI_API_KEY });
    const modelList = MODELS.map((m) => m.id).join(", ");
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_INTAKE_MODEL || "gpt-5-nano",
      temperature: 0,
      response_format: { type:"json_object" },
      messages:[
        { role:"system", content:`Extract workload lines. Return JSON only: {"lines":[{"provider":"OpenAI|Anthropic|Google|Mistral|DeepSeek|Groq","modelId":"...","requests":number,"inputTokens":number,"outputTokens":number,"taskType":"chat|classification|summarisation|code|rag|agent","quality":"frontier|good|cheap","repeatedPrefixShare":0..1,"batchShare":0..1,"inferred":true}]}. Valid model ids: ${modelList}. Infer reasonably and mark every inferred field true. Never invent precise usage: use conservative estimates and explain nothing outside JSON.` },
        { role:"user", content:text },
      ],
    }, { timeout:12_000 });
    dailyCost += 0.01;
    const parsed = workloadSchema.parse(JSON.parse(completion.choices[0]?.message?.content || "{}"));
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error:"The AI could not read this description. Continue in the manual form." }, { status:422 });
  }
}

