import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export interface ExploreOpportunityItem {
  id: string;
  company: string;
  role: string;
  category: string;
  location: string;
  applyUrl: string;
  publishedAt: string;
  tags: string[];
  source: "Remotive Public API" | "Kurasi Felys";
}

interface CacheEntry {
  fetchedAt: number;
  items: ExploreOpportunityItem[];
}

const CACHE_TTL_MS = 30 * 60 * 1000;
let memoryCache: CacheEntry | null = null;

const CURATED_FALLBACK: ExploreOpportunityItem[] = [
  {
    id: "curated_msib",
    company: "Kemendikbudristek / Mitra Industri",
    role: "Program Magang & Studi Independen (MSIB / Magang Berdampak)",
    category: "Internship Indonesia",
    location: "Indonesia (Hybrid/Remote)",
    applyUrl: "https://kampusmerdeka.kemdikbud.go.id/",
    publishedAt: new Date().toISOString(),
    tags: ["Mahasiswa", "Konversi SKS", "Uang Saku"],
    source: "Kurasi Felys",
  },
  {
    id: "curated_djarum",
    company: "Djarum Foundation",
    role: "Beasiswa Plus & Soft-Skill Leadership Program",
    category: "Beasiswa",
    location: "Nasional",
    applyUrl: "https://djarumbeasiswaplus.org/",
    publishedAt: new Date().toISOString(),
    tags: ["Beasiswa", "S1/D4", "Leadership"],
    source: "Kurasi Felys",
  },
];

/**
 * GET /api/career/explore — mengambil lowongan remote/tech legal dari Remotive Public API
 * (tanpa scraping, tanpa API key, cache 30 menit + fallback kurasi).
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();

  let items: ExploreOpportunityItem[] = [];

  if (memoryCache && Date.now() - memoryCache.fetchedAt < CACHE_TTL_MS) {
    items = memoryCache.items;
  } else {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const res = await fetch("https://remotive.com/api/remote-jobs?limit=24", {
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timeout);

      if (res.ok) {
        const json = (await res.json()) as {
          jobs?: {
            id: number;
            company_name?: string;
            title?: string;
            category?: string;
            candidate_required_location?: string;
            url?: string;
            publication_date?: string;
            tags?: string[];
          }[];
        };

        const remoteItems: ExploreOpportunityItem[] = (json.jobs || []).slice(0, 20).map((j) => ({
          id: `rem_${j.id}`,
          company: j.company_name || "Remote Company",
          role: j.title || "Tech Role",
          category: j.category || "Software",
          location: j.candidate_required_location || "Remote",
          applyUrl: j.url || "https://remotive.com",
          publishedAt: j.publication_date || new Date().toISOString(),
          tags: Array.isArray(j.tags) ? j.tags.slice(0, 4) : [],
          source: "Remotive Public API",
        }));

        items = [...CURATED_FALLBACK, ...remoteItems];
        memoryCache = { fetchedAt: Date.now(), items };
      } else {
        items = CURATED_FALLBACK;
      }
    } catch {
      items = CURATED_FALLBACK;
    }
  }

  const filtered = q
    ? items.filter(
        (i) =>
          i.role.toLowerCase().includes(q) ||
          i.company.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q) ||
          i.tags.some((t) => t.toLowerCase().includes(q))
      )
    : items;

  return NextResponse.json(
    { success: true, data: filtered },
    { status: 200, headers: { "Cache-Control": "public, max-age=300" } }
  );
}
