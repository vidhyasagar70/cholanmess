"use client";

import { useEffect } from "react";
import { ERP_STORAGE_KEY, useErpStore } from "@/lib/storage/use-erp-store";

/**
 * Synchronizes shared menu, categories, settings, and orders across open browser tabs
 * whenever localStorage changes (e.g., ERP Menu Management -> Customer Menu tab).
 */
export function StoreSync() {
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === ERP_STORAGE_KEY) {
        void useErpStore.persist.rehydrate();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return null;
}
