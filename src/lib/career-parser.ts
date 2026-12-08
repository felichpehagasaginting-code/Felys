import type {
  OpportunityType,
  WorkMode,
  OpportunityChecklistItem,
} from "@/types/career";
import { parseAmountIDR } from "@/lib/fio-skills-client";

export interface ParsedOpportunityDraft {
  company: string;
  role: string;
  type: OpportunityType;
  workMode: WorkMode;
  location?: string;
  deadline?: string;
  estimatedStipend?: number;
  applyUrl?: string;
  checklist: OpportunityChecklistItem[];
}

const MONTH_MAP: Record<string, number> = {
  januari: 0,
  jan: 0,
  februari: 1,
  feb: 1,
  maret: 2,
  mar: 2,
  april: 3,
  apr: 3,
  mei: 4,
  may: 4,
  juni: 5,
  jun: 5,
  juli: 6,
  jul: 6,
  agustus: 7,
  agu: 7,
  aug: 7,
  september: 8,
  sep: 8,
  oktober: 9,
  okt: 9,
  oct: 9,
  november: 10,
  nov: 10,
  desember: 11,
  des: 11,
  dec: 11,
};

function parseDeadlineFromText(text: string): string | undefined {
  // Format ISO YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const d = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T23:59:00`);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }

  // Format Indonesia: "25 Desember 2026" atau "25 Des"
  const idMatch = text.match(
    /\b(\d{1,2})\s+(januari|jan|februari|feb|maret|mar|april|apr|mei|may|juni|jun|juli|jul|agustus|agu|aug|september|sep|oktober|okt|oct|november|nov|desember|des|dec)(?:\s+(20\d{2}))?\b/i
  );
  if (idMatch) {
    const day = parseInt(idMatch[1], 10);
    const monthIdx = MONTH_MAP[idMatch[2].toLowerCase()];
    const year = idMatch[3] ? parseInt(idMatch[3], 10) : new Date().getFullYear();
    const d = new Date(year, monthIdx, day, 23, 59, 0);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }

  return undefined;
}

/**
 * Smart Capture Parser:
 * Mengubah teks bebas dari WhatsApp, caption Instagram, LinkedIn, atau hasil OCR poster
 * menjadi draft peluang karier terstruktur tanpa scraping ilegal.
 */
export function parseCareerOpportunityText(rawText: string): ParsedOpportunityDraft {
  const text = rawText.replace(/\r/g, "").trim();
  const lower = text.toLowerCase();

  // 1. Deteksi tipe peluang
  let type: OpportunityType = "internship";
  if (/(beasiswa|scholarship|lpdp|djarum|kip)/i.test(lower)) {
    type = "scholarship";
  } else if (/(lomba|hackathon|competition|gemastik|pkm|olimpiade|case\s*comp)/i.test(lower)) {
    type = "competition";
  } else if (/(part[\s-]*time|freelance|asisten|aslab)/i.test(lower)) {
    type = "part_time";
  } else if (/(full[\s-]*time|fresh\s*graduate|mt\b|management\s*trainee)/i.test(lower)) {
    type = "full_time";
  }

  // 2. Deteksi mode kerja
  let workMode: WorkMode = "hybrid";
  if (/(remote|wfh|work\s*from\s*home|online)/i.test(lower)) workMode = "remote";
  else if (/(wfo|onsite|on-site|offline)/i.test(lower)) workMode = "onsite";

  // 3. Ekstrak URL pendaftaran
  const urlMatch = text.match(/https?:\/\/[^\s)>"']+/i);
  const applyUrl = urlMatch ? urlMatch[0] : undefined;

  // 4. Ekstrak uang saku / gaji / hadiah
  let estimatedStipend: number | undefined;
  const stipendLine = text.match(
    /(?:uang\s*saku|stipend|gaji|salary|allowance|tunjangan|hadiah)[^\n]{0,45}/i
  );
  if (stipendLine) {
    const parsed = parseAmountIDR(stipendLine[0]);
    if (parsed && parsed >= 50_000) estimatedStipend = parsed;
  }

  // 5. Ekstrak perusahaan & posisi
  let company = "";
  let role = "";

  const explicitCompany = text.match(/(?:perusahaan|company|instansi|penyelenggara|di|at|@)\s*[:\-]?\s*([A-Z][A-Za-z0-9 &.,'-]{1,45})/);
  if (explicitCompany) {
    company = explicitCompany[1].split(/[,\n|•]/)[0].trim();
  }

  const explicitRole = text.match(/(?:posisi|role|lowongan|program|dibutuhkan|hiring)\s*[:\-]?\s*([^\n,|•]{3,70})/i);
  if (explicitRole) {
    role = explicitRole[1].trim();
  }

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && !l.startsWith("http"));

  if (!role && lines.length > 0) {
    role = lines[0].slice(0, 80);
  }
  if (!company) {
    const atSplit = role.match(/(.+?)\s+(?:di|at|@|-|–)\s+([A-Z][A-Za-z0-9 &.]{2,40})/i);
    if (atSplit) {
      role = atSplit[1].trim();
      company = atSplit[2].trim();
    } else if (lines.length > 1) {
      company = lines[1].slice(0, 60);
    } else {
      company = "Instansi / Perusahaan";
    }
  }

  // 6. Checklist berkas otomatis
  const checklistDefs: { key: string; regex: RegExp; label: string }[] = [
    { key: "cv", regex: /\b(cv|resume|curriculum\s*vitae)\b/i, label: "CV / Resume terbaru" },
    { key: "port", regex: /(portofolio|portfolio|github|behance|dribbble)/i, label: "Portofolio / Link Proyek" },
    { key: "transkrip", regex: /(transkrip|khs|ipk|transcript)/i, label: "Transkrip Nilai / KHS" },
    { key: "cover", regex: /(cover\s*letter|motivation\s*letter|esai|essay)/i, label: "Cover / Motivation Letter" },
    { key: "rekom", regex: /(rekomendasi|recommendation|surat\s*pengantar)/i, label: "Surat Rekomendasi / Pengantar" },
  ];

  const checklist: OpportunityChecklistItem[] = checklistDefs
    .filter((c) => c.regex.test(lower))
    .map((c, idx) => ({ id: `chk_${c.key}_${idx}`, label: c.label, isDone: false }));

  if (checklist.length === 0) {
    checklist.push(
      { id: "chk_cv_0", label: "CV / Resume terbaru", isDone: false },
      { id: "chk_port_1", label: "Portofolio proyek relevan", isDone: false }
    );
  }

  return {
    company: company.slice(0, 120),
    role: role.slice(0, 160),
    type,
    workMode,
    deadline: parseDeadlineFromText(text),
    estimatedStipend,
    applyUrl,
    checklist,
  };
}
