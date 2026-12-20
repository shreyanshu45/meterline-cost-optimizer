import { NextRequest, NextResponse } from "next/server";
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
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error:"AI is not configured. Continue in the manual form." }, { status:503 });

  try {
    const modelList = MODELS.map((m) => m.id).join(", ");
    const model = process.env.GEMINI_INTAKE_MODEL || "gemini-2.5-flash";
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(process.env.GEMINI_API_KEY)}`,
      {
        method:"POST",
        headers:{ "Content-Type":"application/json" },
        signal:controller.signal,
        body:JSON.stringify({
          generationConfig:{ temperature:0, responseMimeType:"application/json" },
          systemInstruction:{ parts:[{ text:`Extract workload lines. Return JSON only: {"lines":[{"provider":"OpenAI|Anthropic|Google|Mistral|DeepSeek|Groq","modelId":"...","requests":number,"inputTokens":number,"outputTokens":number,"taskType":"chat|classification|summarisation|code|rag|agent","quality":"frontier|good|cheap","repeatedPrefixShare":0..1,"batchShare":0..1,"inferred":true}]}. Valid model ids: ${modelList}. Infer reasonably and mark every inferred field true. Never invent precise usage: use conservative estimates and explain nothing outside JSON.` }] },
          contents:[{ role:"user", parts:[{ text }] }],
        }),
      },
    );
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Gemini API returned ${response.status}`);
    const completion = await response.json();
    const raw = completion.candidates?.[0]?.content?.parts?.[0]?.text;
    dailyCost += 0.01;
    const parsed = workloadSchema.parse(JSON.parse(raw || "{}"));
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json({ error:"The AI could not read this description. Continue in the manual form." }, { status:422 });
  }
}

