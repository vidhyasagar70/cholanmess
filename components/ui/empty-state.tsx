"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-6 rounded-2xl bg-[#FFF9EF] border border-dashed border-[#D8C5A8]">
      <div className="w-12 h-12 rounded-2xl bg-[#780B0B]/10 text-[#780B0B] flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h4 className="text-base font-semibold text-[#3D2118] font-tamil">{title}</h4>
      <p className="text-sm text-[#8A7468] mt-1 max-w-sm font-tamil">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
