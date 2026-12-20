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
  const [workloadsHydrated, setWorkloadsHydrated] = useState(false);
  const [description, setDescription] = useState("");
  const [aiMessage, setAiMessage] = useState("");
  const [report, setReport] = useState<CostReport | null>(null);
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = window.localStorage.getItem("meterline-workloads");
      if (saved) {
        try {
          const parsed = JSON.parse(saved) as WorkloadLine[];
          if (parsed.length > 0) setLines(parsed);
        } catch {}
      }
      setWorkloadsHydrated(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    if (workloadsHydrated) {
      window.localStorage.setItem("meterline-workloads", JSON.stringify(lines));
    }
  }, [lines, workloadsHydrated]);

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
    setSaveError("");
    const response = await fetch("/api/reports", {
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body:JSON.stringify({ report,email,company,role,spendBand }),
    });
    const data = await response.json().catch(() => ({ error:"Could not save the report." }));
    setSaving(false);
    if (!response.ok) {
      setSaveError(data.error || "Could not save the report.");
      return;
    }
    router.push(`/r/${report.id}`);
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 sm:px-7">
      <nav className="flex items-center justify-between">
        <div className="text-xl font-black tracking-tight text-white">Meterline <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">Cost Optimizer</span></div>
        <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300">Free · no login</span>
      </nav>

      <section className="mt-12 max-w-3xl">
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-cyan-300">LLM spend, decoded</p>
        <h1 className="mt-3 text-4xl font-black leading-[1.05] text-white sm:text-6xl">Stop paying frontier prices for routine AI work.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">Estimate monthly savings, missing caching and batch discounts, and a safer model mix in under a minute.</p>
      </section>

      <section className="glass-panel mt-8 rounded-3xl p-5 sm:p-7">
        <label className="font-bold text-slate-100" htmlFor="description">Describe your workload</label>
        <p className="mt-1 text-sm text-slate-400">Example: “We run 40k support chats a month on GPT-5 with long shared prompts.”</p>
        <textarea id="description" value={description} onChange={(event)=>setDescription(event.target.value)} maxLength={4000} className="mt-3 min-h-28 w-full rounded-2xl border p-4 outline-none" />
        <div className="mt-3 flex items-center gap-3">
          <button type="button" onClick={extract} className="rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-3 text-sm font-bold text-indigo-200 transition hover:bg-indigo-500/25">Extract with AI</button>
          <button type="button" onClick={()=>setDescription("")} className="text-sm font-semibold text-slate-400 transition hover:text-white">Clear</button>
        </div>
        {aiMessage && <p role="status" className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-800">{aiMessage}</p>}
      </section>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Workload lines</h2>
          <button type="button" onClick={()=>setLines((items)=>[...items,blankLine()])} className="rounded-xl border border-cyan-400/20 bg-cyan-400/10 px-3 py-2 text-sm font-bold text-cyan-200 transition hover:bg-cyan-400/20">+ Add line</button>
        </div>
        <div className="mt-3 space-y-4">
          {lines.map((line,index)=>(
            <fieldset key={line.id} className={`glass-panel grid gap-3 rounded-2xl p-4 md:grid-cols-4 ${line.inferred ? "border-amber-300/40" : ""}`}>
              <legend className="px-2 text-sm font-bold text-slate-200">Line {index+1}{line.inferred ? " · inferred values" : ""}</legend>
              <label className="text-sm font-semibold">Provider<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.provider} onChange={(e)=>{const provider=e.target.value as Provider;const model=MODELS.find((m)=>m.provider===provider)!;update(index,{provider,modelId:model.id});}}>{["OpenAI","Anthropic","Google","Mistral","DeepSeek","Groq"].map((provider)=><option className="bg-slate-900 text-white" key={provider}>{provider}</option>)}</select></label>
              <label className="text-sm font-semibold">Model<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.modelId} onChange={(e)=>update(index,{modelId:e.target.value})}>{MODELS.filter((model)=>model.provider===line.provider).map((model)=><option className="bg-slate-900 text-white" value={model.id} key={model.id}>{model.name}</option>)}</select></label>
              <label className="text-sm font-semibold">Requests/month<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" max="100000000" value={line.requests} onFocus={(e)=>e.target.select()} onClick={(e)=>e.currentTarget.select()} onChange={(e)=>update(index,{requests:Math.max(1,Math.min(100_000_000,Number(e.target.value)||1))})}/></label>
              <label className="text-sm font-semibold">Avg input tokens<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" value={line.inputTokens} onFocus={(e)=>e.target.select()} onClick={(e)=>e.currentTarget.select()} onChange={(e)=>update(index,{inputTokens:Math.max(1,Math.min(2_000_000,Number(e.target.value)||1))})}/></label>
              <label className="text-sm font-semibold">Avg output tokens<input className="mt-1 w-full rounded-lg border p-2" type="number" min="1" value={line.outputTokens} onFocus={(e)=>e.target.select()} onClick={(e)=>e.currentTarget.select()} onChange={(e)=>update(index,{outputTokens:Math.max(1,Math.min(2_000_000,Number(e.target.value)||1))})}/></label>
              <label className="text-sm font-semibold">Task<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.taskType} onChange={(e)=>update(index,{taskType:e.target.value as TaskType})}>{[["chat","Chat"],["classification","Classification / extraction"],["summarisation","Summarisation"],["code","Code generation"],["rag","RAG / Q&A"],["agent","Agentic / multi-step"]].map(([value,label])=><option className="bg-slate-900 text-white" value={value} key={value}>{label}</option>)}</select></label>
              <label className="text-sm font-semibold">Quality<select className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-900 p-2 text-white" value={line.quality} onChange={(e)=>update(index,{quality:e.target.value as QualityRequirement})}><option className="bg-slate-900 text-white" value="frontier">Must stay frontier</option><option className="bg-slate-900 text-white" value="good">Good enough is fine</option><option className="bg-slate-900 text-white" value="cheap">Cheapest that works</option></select></label>
              <label className="text-sm font-semibold">Repeated prefix %<input className="mt-1 w-full rounded-lg border p-2" type="number" min="0" max="100" value={Math.round(line.repeatedPrefixShare*100)} onFocus={(e)=>e.target.select()} onClick={(e)=>e.currentTarget.select()} onChange={(e)=>update(index,{repeatedPrefixShare:Math.max(0,Math.min(100,Number(e.target.value)||0))/100})}/></label>
              <label className="text-sm font-semibold">Batch-eligible %<input className="mt-1 w-full rounded-lg border p-2" type="number" min="0" max="100" value={Math.round(line.batchShare*100)} onFocus={(e)=>e.target.select()} onClick={(e)=>e.currentTarget.select()} onChange={(e)=>update(index,{batchShare:Math.max(0,Math.min(100,Number(e.target.value)||0))/100})}/></label>
              {lines.length>1 && <button type="button" className="text-left text-sm font-bold text-red-600" onClick={()=>setLines((items)=>items.filter((_,i)=>i!==index))}>Remove line</button>}
            </fieldset>
          ))}
        </div>
      </section>

      <button type="button" onClick={calculate} className="mt-6 w-full rounded-2xl bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-500 px-5 py-4 text-lg font-black text-white shadow-[0_16px_50px_rgba(99,102,241,.28)] transition hover:-translate-y-0.5 hover:shadow-[0_20px_60px_rgba(99,102,241,.38)]">Calculate my savings</button>

      {report && (
        <section className="mt-10">
          <h2 className="text-3xl font-black text-white">Your potential savings</h2>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[["Current / month",report.currentMonthlyCost],["Optimised / month",report.optimizedMonthlyCost],["Annual savings",report.annualSavings]].map(([label,value])=>(
              <div key={String(label)} className="glass-panel rounded-2xl p-5"><p className="text-sm text-slate-400">{label}</p><p className="mt-2 text-3xl font-black text-white">${Number(value).toLocaleString()}</p></div>
            ))}
          </div>
          {report.monthlySavings >= 1000 && <div className="mt-5 rounded-2xl border border-indigo-400/20 bg-indigo-500/15 p-5 text-white"><b>Meterline can help capture more</b><p className="mt-1 text-sm text-indigo-100">At this scale, a 20% committed-capacity assumption may be worth validating with your usage profile.</p></div>}
          {report.monthlySavings < 50 && <div className="mt-5 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-5 text-emerald-100"><b>You look efficient already.</b><p className="text-sm text-emerald-200/80">We did not invent savings. Sign up below for a price-drop alert instead.</p></div>}

          <div className="mt-6 space-y-3">
            {report.lines.map((line)=>(
              <article key={line.line.id} className="glass-panel rounded-2xl p-5">
                <p className="text-xs font-bold uppercase text-cyan-300">{line.line.taskType}</p>
                <p className="mt-1 font-bold text-white">${line.currentCost}/month → ${line.optimizedCost}/month with {line.recommendedModel.name}</p>
                <p className="mt-2 text-sm text-slate-400">{line.reason}</p>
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
            {saveError && <p role="alert" className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200">{saveError}</p>}
          </div>
        </section>
      )}
    </main>
  );
}
