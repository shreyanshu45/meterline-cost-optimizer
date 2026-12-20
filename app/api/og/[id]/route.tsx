import { ImageResponse } from "next/og";
import { getReport } from "@/lib/report-store";

export async function GET(_request: Request, context: { params: Promise<{id:string}> }) {
  const { id } = await context.params;
  const report = await getReport(id);
  const savings = report ? `$${report.monthlySavings.toLocaleString()}/month` : "LLM Cost Report";
  return new ImageResponse(
    <div style={{height:"100%",width:"100%",display:"flex",flexDirection:"column",justifyContent:"center",background:"#0f172a",color:"white",padding:"70px"}}>
      <div style={{fontSize:28,color:"#a5b4fc"}}>Meterline Cost Optimizer</div>
      <div style={{fontSize:76,fontWeight:700,marginTop:20}}>{savings}</div>
      <div style={{fontSize:32,marginTop:20}}>potential savings</div>
    </div>,
    { width:1200, height:630 },
  );
}
