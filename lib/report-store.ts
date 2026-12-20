import type { CostReport } from "./types";

const memory = new Map<string, CostReport>();
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const localReportDirectory = path.join(process.cwd(), ".data", "reports");

async function saveLocalReport(report: CostReport) {
  try {
    await mkdir(localReportDirectory, { recursive:true });
    await writeFile(path.join(localReportDirectory, `${report.id}.json`), JSON.stringify(report), "utf8");
  } catch {
    return false;
  }
  return true;
}

async function readLocalReport(id: string) {
  try {
    return JSON.parse(await readFile(path.join(localReportDirectory, `${id}.json`), "utf8")) as CostReport;
  } catch {
    return undefined;
  }
}

async function getFirebaseDb() {
  try {
    const credentialJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    const credentialPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
    const [{ cert, getApps, initializeApp }, { getFirestore }] = await Promise.all([
      import("firebase-admin/app"),
      import("firebase-admin/firestore"),
    ]);
    let credential;
    if (credentialJson) {
      let parsed;
      try {
        parsed = JSON.parse(credentialJson);
      } catch {
        return undefined;
      }
      if (!parsed.project_id || !parsed.client_email || !parsed.private_key) return undefined;
      credential = cert(parsed);
    } else if (credentialPath) {
      const { existsSync } = await import("node:fs");
      if (!existsSync(credentialPath)) return undefined;
      credential = cert(credentialPath);
    } else {
      return undefined;
    }
    if (getApps().length === 0) initializeApp({ credential });
    return getFirestore();
  } catch (error) {
    console.error("Firebase initialization failed", error);
    return undefined;
  }
}

export async function saveReport(report: CostReport) {
  memory.set(report.id, report);
  await saveLocalReport(report);
  const db = await getFirebaseDb();
  if (!db) return false;
  try {
    await db.collection("reports").doc(report.id).set({
      public_report: report,
      created_at: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Firebase report save failed", error);
    return false;
  }
}

export async function saveLead(lead: {
  email:string;
  company?:string;
  role?:string;
  spendBand?:string;
  reportId:string;
}) {
  const db = await getFirebaseDb();
  if (!db) return false;
  try {
    await db.collection("leads").add({
      ...lead,
      created_at: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    console.error("Firebase lead save failed", error);
    return false;
  }
}

export async function getReport(id: string) {
  if (memory.has(id)) return memory.get(id);
  const localReport = await readLocalReport(id);
  if (localReport) {
    memory.set(id, localReport);
    return localReport;
  }
  const db = await getFirebaseDb();
  if (!db) return undefined;
  const snapshot = await db.collection("reports").doc(id).get();
  if (!snapshot.exists) return undefined;
  return snapshot.data()?.public_report as CostReport | undefined;
}

