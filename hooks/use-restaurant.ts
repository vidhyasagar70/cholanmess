"use client";

import { useErpStore } from "@/lib/storage/use-erp-store";

export function useRestaurant() {
  return useErpStore();
}
