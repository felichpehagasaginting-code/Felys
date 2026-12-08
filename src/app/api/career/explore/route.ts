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
