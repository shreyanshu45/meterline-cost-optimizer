import type { CostReport } from "./types";

const memory = new Map<string, CostReport>();

export async function saveReport(report: CostReport) {
  memory.set(report.id, report);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    await fetch(`${url}/rest/v1/reports`, {
      method: "POST",
      headers: { apikey:key, Authorization:`Bearer ${key}`, "Content-Type":"application/json", Prefer:"return=minimal" },
      body: JSON.stringify({ id: report.id, public_report: report }),
    });
  }
}

export async function getReport(id: string) {
  if (memory.has(id)) return memory.get(id);
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return undefined;
  const response = await fetch(`${url}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=public_report`, {
    headers: { apikey:key, Authorization:`Bearer ${key}` },
  });
  if (!response.ok) return undefined;
  const rows = await response.json();
  return rows[0]?.public_report as CostReport | undefined;
}

