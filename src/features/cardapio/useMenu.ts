import { useCallback, useEffect, useRef, useState } from "react";
import type { CatalogData } from "../../core/types";
import { errorMessage } from "../../core/validation";
import { loadCatalog } from "../../data/catalogRepository";
import { isSupabaseConfigured, supabase } from "../../data/supabase";

export interface CatalogState {
  catalog: CatalogData | null;
  loading: boolean;
  loadError: string;
  refreshCatalog: (silent?: boolean) => Promise<void>;
  retry: () => void;
}

export function useCatalog(): CatalogState {
  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [loadError, setLoadError] = useState("");

  const refreshCatalog = useCallback(async (silent = false) => {
    if (!isSupabaseConfigured) return;
    try {
      const data = await loadCatalog();
      setCatalog(data);
      setLoadError("");
    } catch (error) {
      if (!silent) {
        setLoadError(errorMessage(error, "Não foi possível carregar o cardápio."));
      }
      throw error;
    }
  }, []);

  const retry = useCallback(() => {
    setLoading(true);
    setLoadError("");
    refreshCatalog()
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [refreshCatalog]);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;
    loadCatalog()
      .then((data) => {
        if (!active) return;
        setCatalog(data);
        setLoadError("");
      })
      .catch((error) => {
        if (!active) return;
        setLoadError(errorMessage(error, "Não foi possível carregar o cardápio."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const realtimeTimer = useRef<number | null>(null);
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const channel = client.channel("catalog-live");
    const scheduleRefresh = () => {
      if (realtimeTimer.current) window.clearTimeout(realtimeTimer.current);
      realtimeTimer.current = window.setTimeout(() => {
        refreshCatalog(true).catch(() => {});
      }, 150);
    };
    (["categories", "products", "crusts", "settings"] as const).forEach((table) => {
      channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table },
        scheduleRefresh,
      );
    });
    channel.subscribe();
    return () => {
      if (realtimeTimer.current) window.clearTimeout(realtimeTimer.current);
      client.removeChannel(channel);
    };
  }, [refreshCatalog]);

  return { catalog, loading, loadError, refreshCatalog, retry };
}
