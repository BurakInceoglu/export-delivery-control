import { type DemoDataset } from "@/types/domain";
import { buildDemoDataset, SEED_VERSION } from "./seed";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const STORAGE_KEY = "edc_demo_dataset_v1";

/**
 * Repository interface separating persistence mechanism from UI and domain logic.
 * Currently ships with persistent localStorage DemoRepository; SupabaseRepository
 * can be wired cleanly when NEXT_PUBLIC_SUPABASE_URL / ANON_KEY are provided.
 */
export interface ProjectRepository {
  mode: "demo" | "supabase";
  load(): DemoDataset;
  save(dataset: DemoDataset): void;
  reset(): DemoDataset;
}

class DemoRepository implements ProjectRepository {
  mode: "demo" = "demo";

  load(): DemoDataset {
    if (typeof window === "undefined") {
      return buildDemoDataset();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = buildDemoDataset();
        this.save(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as DemoDataset;
      if (!parsed || parsed.version !== SEED_VERSION || !Array.isArray(parsed.vehicles)) {
        const seeded = buildDemoDataset();
        this.save(seeded);
        return seeded;
      }
      return parsed;
    } catch {
      const seeded = buildDemoDataset();
      this.save(seeded);
      return seeded;
    }
  }

  save(dataset: DemoDataset): void {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // Ignore quota errors in restricted browser environments
    }
  }

  reset(): DemoDataset {
    const seeded = buildDemoDataset();
    this.save(seeded);
    return seeded;
  }
}

export function getActiveRepository(): ProjectRepository {
  // Even if Supabase env vars exist, fall back safely to DemoRepository until
  // live migrations & auth session are provisioned.
  if (isSupabaseConfigured) {
    return new DemoRepository();
  }
  return new DemoRepository();
}

export function getAppModeInfo() {
  return {
    mode: isSupabaseConfigured ? "supabase-ready" : "demo",
    label: isSupabaseConfigured
      ? "Supabase Configured (Demo Fallback Active)"
      : "DEMO MODE — Local Persistence",
  };
}
