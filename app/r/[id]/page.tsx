import { getReport } from "@/lib/report-store";
import type { Metadata } from "next";
import Link from "next/link";

export const instant = false;

export async function generateMetadata({ params }: { params:Promise<{id:string}> }): Promise<Metadata> {
  const { id } = await params;
  const report = await getReport(id);
  const title = report ? `$${report.monthlySavings.toLocaleString()} monthly savings` : "LLM Cost Report";
  return {
    title,
    description:"A transparent LLM cost optimisation report.",
    openGraph:{ title, description:"See the current, optimised, and annual cost.", images:[`/api/og/${id}`] },
    twitter:{ card:"summary_large_image", title, description:"LLM cost optimisation report", images:[`/api/og/${id}`] },
  };
}

export default async function ReportPage({ params }: { params:Promise<{id:string}> }) {
  const { id } = await params;
  const report = await getReport(id);
  if (!report) return <main className="mx-auto max-w-3xl p-8 text-white"><h1>Report not found</h1><Link className="text-cyan-300" href="/">Create a report</Link></main>;
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-10">
      <Link className="text-sm font-semibold text-cyan-300" href="/">← New calculation</Link>
      <h1 className="mt-5 text-4xl font-black text-white">{report.monthlySavings >= 1000 ? "Meterline can capture meaningful scale savings" : "Your monthly cost picture"}</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[["Current monthly",report.currentMonthlyCost],["Optimised monthly",report.optimizedMonthlyCost],["Annual savings",report.annualSavings]].map(([label,value]) => (
          <section key={String(label)} className="glass-panel rounded-2xl p-5">
            <p className="text-sm text-slate-400">{label}</p><p className="mt-2 text-3xl font-black text-white">${Number(value).toLocaleString()}</p>
          </section>
        ))}
      </div>
      <h2 className="mt-10 text-2xl font-bold text-white">Workload breakdown</h2>
      <div className="mt-4 space-y-4">
        {report.lines.map((result) => (
          <article key={result.line.id} className="glass-panel rounded-2xl p-5">
            <p className="text-sm text-cyan-300">{result.line.taskType} · {result.line.requests.toLocaleString()} requests/month</p>
            <p className="mt-2 font-semibold text-white">${result.currentCost}/month → {result.recommendedModel.name} at ${result.optimizedCost}/month</p>
            <p className="mt-2 text-slate-400">{result.reason}</p>
            <div className="mt-4 grid gap-2 md:grid-cols-3">
              {result.options.map((option) => <div key={option.model.id} className="rounded-xl border border-slate-700/60 bg-slate-950/50 p-3"><b className="text-white">{option.model.name}</b><p className="text-cyan-300">${option.cost}/mo</p><p className="text-xs text-slate-400">{option.tradeOff}</p></div>)}
            </div>
          </article>
        ))}
      </div>
      {report.monthlySavings < 50 && <p className="mt-8 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-emerald-100">Your setup is already close to efficient. Savings are not overstated. <a className="underline" href="mailto:hello@meterline.ai?subject=Price-drop alert">Ask to be notified when prices drop.</a></p>}
      {report.monthlySavings >= 1000 && <a className="mt-8 block rounded-2xl bg-gradient-to-r from-indigo-500 to-cyan-500 p-5 text-center font-bold text-white shadow-[0_16px_50px_rgba(99,102,241,.25)]" href="mailto:hello@meterline.ai?subject=Meterline capacity call">Talk to Meterline about committed capacity</a>}
    </main>
  );
}
