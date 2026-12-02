"use client";

import React, { useState } from "react";
import { Crown, LayoutDashboard } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { MainDashboard } from "@/components/dashboard/main-dashboard";
import { FounderDashboard } from "@/components/dashboard/founder-dashboard";
import { usePermissions } from "@/hooks/use-permissions";

export default function DashboardPage() {
  const { isFounder, isSuperAdmin } = usePermissions();
  const [viewMode, setViewMode] = useState<"standard" | "founder">("standard");

  const showFounder = isFounder || (isSuperAdmin && viewMode === "founder");

  return (
    <AppShell requiredModule="dashboard">
      {isSuperAdmin && (
        <div className="flex justify-end mb-4">
          <div className="inline-flex rounded-xl bg-[#FFF9EF] border border-[#E5D5BA] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode("standard")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === "standard"
                  ? "bg-[#780B0B] text-white"
                  : "text-[#8A7468] hover:text-[#3D2118]"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Operations Dashboard
            </button>
            <button
              type="button"
              onClick={() => setViewMode("founder")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === "founder"
                  ? "bg-[#E5B928] text-[#3D2118]"
                  : "text-[#8A7468] hover:text-[#3D2118]"
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              Founder Executive View
            </button>
          </div>
        </div>
      )}

      {showFounder ? <FounderDashboard /> : <MainDashboard />}
    </AppShell>
  );
}
