"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MODELS } from "@/lib/models";
import { calculateReport } from "@/lib/cost-engine";
import type { CostReport, Provider, TaskType, QualityRequirement, WorkloadLine } from "@/lib/types";

const blankLine = (): WorkloadLine => ({
  id:"line-1",
  provider:"OpenAI",
  modelId:"gpt-5",
  requests:40000,
  inputTokens:1500,
  outputTokens:500,
  taskType:"chat",
  quality:"good",
  repeatedPrefixShare:0.50,
  batchShare:0.10,
});

export default function Home() {
  const router = useRouter();
  const [lines, setLines] = useState<WorkloadLine[]>([blankLine()]);
  const [description, setDescription] = useState("");
  const [aiMessage, setAiMessage] = useState("");
  const [report, setReport] = useState<CostReport | null>(null);
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = window.localStorage.getItem("meterline-workloads");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as WorkloadLine[];
          if (parsed.length > 0) setLines(parsed);
        } catch {}
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  useEffect(() => { localStorage.setItem("meterline-workloads", JSON.stringify(lines)); }, [lines]);

  const update = (index:number, patch:Partial<WorkloadLine>) =>
    setLines((current) => current.map((line,i) => i === index ? {...line,...patch} : line));

  const extract = async () => {
    setAiMessage("Reading your workload…");
    try {
      const response = await fetch("/api/intake", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ text:description }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setLines(data.lines.map((line:WorkloadLine,index:number) => ({...line,id:`line-${Date.now()}-${index}`,inferred:true})));
      setAiMessage("Review the extracted values below. Inferred fields are highlighted.");
    } catch (error) {
      setAiMessage(error instanceof Error ? error.message : "AI unavailable. Continue with the manual form.");
    }
  };

  const calculate = () => setReport(calculateReport(lines));

  const save = async () => {
    if (!report || !email) return;
    setSaving(true);
    await fetch("/api/reports", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify({ report,email,company,role,spendBand }) });
    setSaving(false);
    router.push(`/r/${report.id}`);
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-10">
      <nav className="flex items-center justify-between">
        <div className="text-xl font-black tracking-tight">Meterline <span className="text-indigo-600">Cost Optimizer</span></div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Free · no login</span>
      </nav>

      <section className="mt-10 max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-600">LLM spend, decoded</p>
        <h1 className="mt-3 text-4xl font-black leading-tight sm:text-6xl">Stop paying frontier prices for routine AI work.</h1>
        <p className="mt-5 max-w-2xl text-lg text-slate-600">Estimate monthly savings, missing caching and batch discounts, and a safer model mix in under a minute.</p>
      </section>

      <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <label className="font-bold" htmlFor="description">Describe your workload</label>
        <p className="mt-1 text-sm text-slate-500">Example: “We run 40k support chats a month on GPT-5 with long shared prompts.”</p>
        <textarea id="description" value={description} onChange={(event)=>setDescription(event.target.value)} maxLength={4000} className="mt-3 min-h-28 w-full rounded-2xl border border-slate-200 p-4 outline-none focus:border-indigo-500" />
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={extract} className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white">Extract with AI</button>
          <button type="button" onClick={()=>setDescription("")} className="text-sm font-semibold text-slate-500">Clear</button>
        </div>
        {aiMessage && <p role="status" className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-800">{aiMessage}</p>}
      </section>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Workload lines</h2>
          <button type="button" onClick={()=>setLines((items)=>[...items,blankLine()])} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold">+ Add line</button>
        </div>
        <div className="mt-3 space-y-4">
          {lines.map((line,index)=>(
            <fieldset key={line.id} className={`grid gap-3 rounded-2xl border p-4 md:grid-cols-4 ${line.inferred ? "border-amber-300 bg-amber-50/40" : "border-slate-200 bg-white"}`}>
              <legend className="px-2 text-sm font-bold">Line {index+1}{line.inferred ? " · inferred values" : ""}</legend>
              <label className="text-sm font-semibold">Provider<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.provider} onChange={(e)=>{const provider=e.target.value as Provider;const model=MODELS.find((m)=>m.provider===provider)!;update(index,{provider,modelId:model.id});}}>{["OpenAI","Anthropic","Google","Mistral","DeepSeek","Groq"].map((provider)=><option className="bg-slate-900 text-white" key={provider}>{provider}</option>)}</select></label>
              <label className="text-sm font-semibold">Model<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.modelId} onChange={(e)=>update(index,{modelId:e.target.value})}>{MODELS.filter((model)=>model.provider===line.provider).map((model)=><option className="bg-slate-900 text-white" value={model.id} key={model.id}>{model.name}</option>)}</select></label>
              <label className="text-sm font-semibold">Requests/month<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" max="100000000" value={line.requests} onChange={(e)=>update(index,{requests:Number(e.target.value)})}/></label>
              <label className="text-sm font-semibold">Avg input tokens<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" value={line.inputTokens} onChange={(e)=>update(index,{inputTokens:Number(e.target.value)})}/></label>
              <label className="text-sm font-semibold">Avg output tokens<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" value={line.outputTokens} onChange={(e)=>update(index,{outputTokens:Number(e.target.value)})}/></label>
              <label className="text-sm font-semibold">Task<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.taskType} onChange={(e)=>update(index,{taskType:e.target.value as TaskType})}>{[["chat","Chat"],["classification","Classification / extraction"],["summarisation","Summarisation"],["code","Code generation"],["rag","RAG / Q&A"],["agent","Agentic / multi-step"]].map(([value,label])=><option className="bg-slate-900 text-white" value={value} key={value}>{label}</option>)}</select></label>
              <label className="text-sm font-semibold">Quality<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.quality} onChange={(e)=>update(index,{quality:e.target.value as QualityRequirement})}><option className="bg-slate-900 text-white" value="frontier">Must stay frontier</option><option className="bg-slate-900 text-white" value="good">Good enough is fine</option><option className="bg-slate-900 text-white" value="cheap">Cheapest that works</option></select></label>
              <label className="text-sm font-semibold">Repeated prefix %<input className="mt-1 w-full rounded-lg border p-2" type="number" min="0" max="100" value={Math.round(line.repeatedPrefixShare*100)} onChange={(e)=>update(index,{repeatedPrefixShare:Number(e.target.value)/100})}/></label>
              <label className="text-sm font-semibold">Batch-eligible %<input className="mt-1 w-full rounded-lg border p-2" type="number" min="0" max="100" value={Math.round(line.batchShare*100)} onChange={(e)=>update(index,{batchShare:Number(e.target.value)/100})}/></label>
              {lines.length>1 && <button type="button" className="text-left text-sm font-bold text-red-600" onClick={()=>setLines((items)=>items.filter((_,i)=>i!==index))}>Remove line</button>}
            </fieldset>
          ))}
        </div>
      </section>

      <button type="button" onClick={calculate} className="mt-6 w-full rounded-2xl bg-indigo-600 px-5 py-4 text-lg font-black text-white shadow-lg shadow-indigo-200">Calculate my savings</button>

      {report && (
        <section className="mt-10">
          <h2 className="text-3xl font-black">Your potential savings</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[["Current / month",report.currentMonthlyCost],["Optimised / month",report.optimizedMonthlyCost],["Annual savings",report.annualSavings]].map(([label,value])=>(
              <div key={String(label)} className="rounded-2xl border border-slate-200 p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-black">${Number(value).toLocaleString()}</p></div>
            ))}
          </div>
          {report.monthlySavings >= 1000 && <div className="mt-5 rounded-2xl bg-indigo-600 p-5 text-white"><b>Meterline can help capture more</b><p className="mt-1 text-sm text-indigo-100">At this scale, a 20% committed-capacity assumption may be worth validating with your usage profile.</p></div>}
          {report.monthlySavings < 50 && <div className="mt-5 rounded-2xl bg-emerald-50 p-5 text-emerald-900"><b>You look efficient already.</b><p className="text-sm">We did not invent savings. Sign up below for a price-drop alert instead.</p></div>}

          <div className="mt-6 space-y-3">
            {report.lines.map((line)=>(
              <article key={line.line.id} className="rounded-2xl border border-slate-200 p-5">
                <p className="text-xs font-bold uppercase text-slate-400">{line.line.taskType}</p>
                <p className="mt-1 font-bold">${line.currentCost}/month → ${line.optimizedCost}/month with {line.recommendedModel.name}</p>
                <p className="mt-2 text-sm text-slate-600">{line.reason}</p>
              </article>
            ))}
          </div>

          <div className="mt-8 rounded-3xl bg-slate-950 p-6 text-white">
            <h3 className="text-xl font-bold">Save and share this report</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <input aria-label="Email" className="rounded-xl px-4 py-3 text-slate-900" type="email" placeholder="you@company.com" value={email} onChange={(e)=>setEmail(e.target.value)} required/>
              <input aria-label="Company" className="rounded-xl px-4 py-3 text-slate-900" placeholder="Company (optional)" value={company} onChange={(e)=>setCompany(e.target.value)}/>
              <input aria-label="Role" className="rounded-xl px-4 py-3 text-slate-900" placeholder="Role (optional)" value={role} onChange={(e)=>setRole(e.target.value)}/>
              <select aria-label="Monthly LLM spend" className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white" value={spendBand} onChange={(e)=>setSpendBand(e.target.value)}><option className="bg-slate-900 text-white" value="">Monthly LLM spend band</option><option className="bg-slate-900 text-white">Under $500</option><option className="bg-slate-900 text-white">$500–$2,000</option><option className="bg-slate-900 text-white">$2,000–$10,000</option><option className="bg-slate-900 text-white">$10,000+</option></select>
            </div>
            <button type="button" disabled={!email||saving} onClick={save} className="mt-4 rounded-xl bg-indigo-500 px-5 py-3 font-bold disabled:opacity-50">{saving?"Saving…":"Save report"}</button>
          </div>
        </section>
      )}
    </main>
  );
}
