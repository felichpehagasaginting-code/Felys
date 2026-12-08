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
