"use client";

import React from "react";
import type { OrderStatus, TableStatus, VegType } from "@/types";
import { cn } from "@/lib/utils";

const ORDER_STATUS_STYLES: Record<
  OrderStatus,
  { bg: string; text: string; label: string }
> = {
  new: { bg: "bg-[#780B0B]/10 border-[#780B0B]/20", text: "text-[#780B0B]", label: "New" },
  confirmed: {
    bg: "bg-[#D58A20]/15 border-[#D58A20]/30",
    text: "text-[#9A5F0D]",
    label: "Confirmed",
  },
  preparing: {
    bg: "bg-[#E5B928]/25 border-[#E5B928]/50",
    text: "text-[#6D5002]",
    label: "Preparing",
  },
  ready: {
    bg: "bg-[#24834A]/15 border-[#24834A]/30",
    text: "text-[#24834A]",
    label: "Ready",
  },
  served: {
    bg: "bg-sky-500/15 border-sky-500/30",
    text: "text-sky-800",
    label: "Served",
  },
  completed: {
    bg: "bg-[#24834A]/15 border-[#24834A]/30",
    text: "text-[#24834A]",
    label: "Completed",
  },
  cancelled: {
    bg: "bg-[#D43B36]/10 border-[#D43B36]/25",
    text: "text-[#D43B36]",
    label: "Cancelled",
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const cfg = ORDER_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize",
        cfg.bg,
        cfg.text
      )}
    >
      {cfg.label}
    </span>
  );
}

const TABLE_STATUS_STYLES: Record<
  TableStatus,
  { bg: string; text: string; dot: string; label: string }
> = {
  available: {
    bg: "bg-[#24834A]/10 border-[#24834A]/30",
    text: "text-[#24834A]",
    dot: "bg-[#24834A]",
    label: "Available",
  },
  occupied: {
    bg: "bg-[#780B0B]/10 border-[#780B0B]/30",
    text: "text-[#780B0B]",
    dot: "bg-[#780B0B]",
    label: "Occupied",
  },
  reserved: {
    bg: "bg-[#E5B928]/25 border-[#D58A20]/40",
    text: "text-[#7D5505]",
    dot: "bg-[#D58A20]",
    label: "Reserved",
  },
  cleaning: {
    bg: "bg-[#8A7468]/15 border-[#8A7468]/30",
    text: "text-[#5D4B41]",
    dot: "bg-[#8A7468]",
    label: "Cleaning",
  },
};

export function TableStatusBadge({ status }: { status: TableStatus }) {
  const cfg = TABLE_STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border",
        cfg.bg,
        cfg.text
      )}
    >
      <span className={cn("w-1.5 h-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </span>
  );
}

export function VegIndicator({ type }: { type: VegType }) {
  const label =
    type === "veg"
      ? "Vegetarian (சைவம்)"
      : type === "egg"
      ? "Egg (முட்டை)"
      : "Non-Vegetarian (அசைவம்)";

  const borderClass =
    type === "veg"
      ? "border-[#24834A]"
      : type === "egg"
      ? "border-[#D58A20]"
      : "border-[#D43B36]";

  const dotClass =
    type === "veg"
      ? "bg-[#24834A]"
      : type === "egg"
      ? "bg-[#D58A20]"
      : "bg-[#D43B36]";

  return (
    <span
      title={label}
      className={cn(
        "inline-flex items-center justify-center w-4 h-4 rounded-[3px] border shrink-0 bg-white",
        borderClass
      )}
    >
      <span className={cn("w-2 h-2 rounded-full", dotClass)} />
    </span>
  );
}
