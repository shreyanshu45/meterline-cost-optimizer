import type { CostReport } from "./types";

const memory = new Map<string, CostReport>();
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const localReportDirectory = path.join(process.cwd(), ".data", "reports");

async function saveLocalReport(report: CostReport) {
  await mkdir(localReportDirectory, { recursive:true });
  await writeFile(path.join(localReportDirectory, `${report.id}.json`), JSON.stringify(report), "utf8");
}

async function readLocalReport(id: string) {
  try {
    return JSON.parse(await readFile(path.join(localReportDirectory, `${id}.json`), "utf8")) as CostReport;
  } catch {
    return undefined;
  }
}

export async function saveReport(report: CostReport) {
  memory.set(report.id, report);
  await saveLocalReport(report);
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
  const localReport = await readLocalReport(id);
  if (localReport) {
    memory.set(id, localReport);
    return localReport;
  }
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

