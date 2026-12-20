import { NextRequest, NextResponse } from "next/server";
import { getReport, saveLead, saveReport } from "@/lib/report-store";
import type { CostReport } from "@/lib/types";

const leadWindows = new Map<string, { count:number; started:number }>();

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error:"Invalid request body" }, { status:400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = `lead:${ip}`;
  const now = Date.now();
  const bucket = leadWindows.get(key);
  if (!bucket || now - bucket.started > 60_000) leadWindows.set(key,{count:1,started:now});
  else if (bucket.count >= 5) return NextResponse.json({ error:"Too many submissions. Try again later." }, { status:429 });
  else bucket.count++;

  const report = body.report as CostReport;
  if (!report?.id || !Array.isArray(report.lines) || typeof report.monthlySavings !== "number") {
    return NextResponse.json({ error:"Invalid report" }, { status:400 });
  }
  const firebaseConfigured = Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_PATH);
  const firebaseReportSaved = await saveReport(report);
  const email = typeof body.email === "string" ? body.email.trim().slice(0,254) : "";
  const company = typeof body.company === "string" ? body.company.trim().slice(0,150) : undefined;
  const role = typeof body.role === "string" ? body.role.trim().slice(0,150) : undefined;
  const spendBand = typeof body.spendBand === "string" ? body.spendBand.trim().slice(0,50) : undefined;
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    await saveLead({ email, company, role, spendBand, reportId:report.id });
  }

  if (email && process.env.RESEND_API_KEY) {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    const base = process.env.NEXT_PUBLIC_APP_URL || "https://meterlens.vercel.app";
    await resend.emails.send({
      from: process.env.RESEND_FROM || "Meterline <reports@meterline.example>",
      to: email,
      subject: "Your Meterline cost report",
      html: `<p>Your report is ready: <a href="${base}/r/${report.id}">View report</a></p>`,
    }).catch(() => undefined);
  }
  if (firebaseConfigured && !firebaseReportSaved) {
    return NextResponse.json({
      error:"Firebase is not ready. Firestore database or API access is missing.",
      id:report.id,
    }, { status:503 });
  }
  return NextResponse.json({ id:report.id });
}

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error:"Missing id" }, { status:400 });
  const report = await getReport(id);
  if (!report) return NextResponse.json({ error:"Report not found" }, { status:404 });
  return NextResponse.json(report);
}
