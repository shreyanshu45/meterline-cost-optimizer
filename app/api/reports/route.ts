import { NextRequest, NextResponse } from "next/server";
import { getReport, saveReport } from "@/lib/report-store";
import type { CostReport } from "@/lib/types";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const report = body.report as CostReport;
  if (!report?.id || !Array.isArray(report.lines) || typeof report.monthlySavings !== "number") {
    return NextResponse.json({ error:"Invalid report" }, { status:400 });
  }
  await saveReport(report);

  if (body.email && process.env.RESEND_API_KEY) {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    const base = process.env.NEXT_PUBLIC_APP_URL || "https://meterlens.vercel.app";
    await resend.emails.send({
      from: process.env.RESEND_FROM || "Meterline <reports@meterline.example>",
      to: body.email,
      subject: "Your Meterline cost report",
      html: `<p>Your report is ready: <a href="${base}/r/${report.id}">View report</a></p>`,
    }).catch(() => undefined);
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
