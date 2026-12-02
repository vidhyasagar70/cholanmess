"use client";

import React from "react";
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatMonthDisplay,
  getWeekBounds,
  shiftDateKey,
  type PeriodFilterValues,
} from "@/lib/utils/period-filter";

interface PeriodFilterBarProps {
  value: PeriodFilterValues;
  availableYears: string[];
  onChange: (next: PeriodFilterValues) => void;
}

export function PeriodFilterBar({
  value,
  availableYears,
  onChange,
}: PeriodFilterBarProps) {
  const weekBounds = getWeekBounds(value.weekAnchorDate || value.todayKey);

  return (
    <div className="p-3 rounded-xl bg-white border border-[#EFE3CE] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-bold text-[#8A7468] mr-1 inline-flex items-center gap-1">
          <CalendarDays className="w-3.5 h-3.5 text-[#780B0B]" />
          Period:
        </span>
        {(
          [
            { id: "all", label: "All Time" },
            { id: "date", label: "Date Wise" },
            { id: "week", label: "Week Wise" },
            { id: "month", label: "Monthly Wise" },
            { id: "year", label: "Yearly Wise" },
            { id: "range", label: "Custom Range" },
          ] as const
        ).map((pm) => (
          <button
            key={pm.id}
            type="button"
            onClick={() => onChange({ ...value, mode: pm.id })}
            className={cn(
              "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
              value.mode === pm.id
                ? "bg-[#780B0B] text-white"
                : "bg-[#FFF9EF] border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
            )}
          >
            {pm.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {value.mode === "date" && (
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#780B0B]" />
            <input
              type="date"
              value={value.selectedDate}
              onChange={(e) =>
                onChange({ ...value, selectedDate: e.target.value })
              }
              aria-label="Filter by date"
              className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
            />
            {value.todayKey && value.selectedDate !== value.todayKey && (
              <button
                type="button"
                onClick={() =>
                  onChange({ ...value, selectedDate: value.todayKey })
                }
                className="px-2.5 py-1.5 rounded-lg bg-[#F6EBD5] text-[#780B0B] text-[11px] font-bold cursor-pointer"
              >
                Today
              </button>
            )}
          </div>
        )}

        {value.mode === "week" && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  weekAnchorDate: shiftDateKey(
                    value.weekAnchorDate || value.todayKey,
                    -7
                  ),
                })
              }
              title="Previous Week"
              className="p-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] hover:border-[#780B0B] text-[#3D2118] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 py-1 rounded-lg bg-[#F6EBD5]/70 border border-[#DECBAE] text-xs font-bold text-[#780B0B]">
              {weekBounds.label}
            </span>
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...value,
                  weekAnchorDate: shiftDateKey(
                    value.weekAnchorDate || value.todayKey,
                    7
                  ),
                })
              }
              title="Next Week"
              className="p-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] hover:border-[#780B0B] text-[#3D2118] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <input
              type="date"
              value={value.weekAnchorDate}
              onChange={(e) =>
                onChange({ ...value, weekAnchorDate: e.target.value })
              }
              title="Jump to week containing date"
              className="px-2 py-1 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-[11px] font-medium text-[#3D2118]"
            />
            {value.todayKey && (
              <button
                type="button"
                onClick={() =>
                  onChange({ ...value, weekAnchorDate: value.todayKey })
                }
                className="px-2.5 py-1 rounded-lg bg-[#F6EBD5] text-[#780B0B] text-[11px] font-bold cursor-pointer"
              >
                This Week
              </button>
            )}
          </div>
        )}

        {value.mode === "month" && (
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-[#780B0B]" />
            <input
              type="month"
              value={value.selectedMonth}
              onChange={(e) =>
                onChange({ ...value, selectedMonth: e.target.value })
              }
              aria-label="Filter by month"
              className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
            />
            <span className="text-[11px] font-semibold text-[#780B0B]">
              {formatMonthDisplay(value.selectedMonth)}
            </span>
          </div>
        )}

        {value.mode === "year" && (
          <div className="flex items-center gap-2">
            <CalendarRange className="w-3.5 h-3.5 text-[#780B0B]" />
            <select
              value={value.selectedYear}
              onChange={(e) =>
                onChange({ ...value, selectedYear: e.target.value })
              }
              aria-label="Filter by year"
              className="px-3 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-bold text-[#3D2118]"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          </div>
        )}

        {value.mode === "range" && (
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="date"
              value={value.fromDate}
              onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
              aria-label="From date"
              className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
            />
            <span className="text-xs text-[#8A7468]">to</span>
            <input
              type="date"
              value={value.toDate}
              onChange={(e) => onChange({ ...value, toDate: e.target.value })}
              aria-label="To date"
              className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
            />
          </div>
        )}

        {value.mode !== "all" && (
          <button
            type="button"
            onClick={() => onChange({ ...value, mode: "all" })}
            title="Reset period filter"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DECBAE] bg-white hover:border-[#780B0B] text-[11px] font-semibold text-[#8A7468] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
