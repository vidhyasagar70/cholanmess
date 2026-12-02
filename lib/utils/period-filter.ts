export type PeriodFilterMode = "all" | "date" | "week" | "month" | "year" | "range";

export interface PeriodFilterValues {
  mode: PeriodFilterMode;
  todayKey: string;
  selectedDate: string;
  weekAnchorDate: string;
  selectedMonth: string;
  selectedYear: string;
  fromDate: string;
  toDate: string;
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toLocalDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function toLocalMonthKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function parseLocalDateKey(dateKey: string): Date | null {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function getWeekBounds(anchorDateKey: string): {
  startKey: string;
  endKey: string;
  label: string;
} {
  const base = parseLocalDateKey(anchorDateKey);
  if (!base) {
    return { startKey: "", endKey: "", label: "Select Week" };
  }
  const day = base.getDay();
  const diffToMon = day === 0 ? -6 : 1 - day;
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMon);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  return {
    startKey: toLocalDateKey(start),
    endKey: toLocalDateKey(end),
    label: `${fmt(start)} – ${fmt(end)} ${end.getFullYear()}`,
  };
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const base = parseLocalDateKey(dateKey);
  if (!base) return dateKey;
  const moved = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return toLocalDateKey(moved);
}

export function formatMonthDisplay(monthKey: string): string {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || "Select Month";
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export function getInitialPeriodValues(now = new Date()): PeriodFilterValues {
  const dKey = toLocalDateKey(now);
  return {
    mode: "all",
    todayKey: dKey,
    selectedDate: dKey,
    weekAnchorDate: dKey,
    selectedMonth: toLocalMonthKey(now),
    selectedYear: String(now.getFullYear()),
    fromDate: dKey,
    toDate: dKey,
  };
}

/**
 * Matches either a YYYY-MM-DD local date string or an ISO timestamp against the selected period filter.
 */
export function matchesPeriodFilter(
  dateOrIso: string,
  filter: PeriodFilterValues
): boolean {
  if (filter.mode === "all") return true;
  if (!dateOrIso) return false;

  const dayKey = /^\d{4}-\d{2}-\d{2}$/.test(dateOrIso)
    ? dateOrIso
    : toLocalDateKey(dateOrIso);
  if (!dayKey) return false;

  if (filter.mode === "date" && filter.selectedDate) {
    return dayKey === filter.selectedDate;
  }
  if (filter.mode === "week") {
    const { startKey, endKey } = getWeekBounds(
      filter.weekAnchorDate || filter.todayKey
    );
    if (startKey && endKey) {
      return dayKey >= startKey && dayKey <= endKey;
    }
  }
  if (filter.mode === "month" && filter.selectedMonth) {
    return dayKey.slice(0, 7) === filter.selectedMonth;
  }
  if (filter.mode === "year" && filter.selectedYear) {
    return dayKey.slice(0, 4) === filter.selectedYear;
  }
  if (filter.mode === "range") {
    if (filter.fromDate && dayKey < filter.fromDate) return false;
    if (filter.toDate && dayKey > filter.toDate) return false;
    return true;
  }
  return true;
}

export function getPeriodLabel(filter: PeriodFilterValues): string {
  if (filter.mode === "date") {
    const d = parseLocalDateKey(filter.selectedDate);
    return d
      ? d.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "Date Wise";
  }
  if (filter.mode === "week") {
    return `Week: ${getWeekBounds(filter.weekAnchorDate || filter.todayKey).label}`;
  }
  if (filter.mode === "month") {
    return `Month: ${formatMonthDisplay(filter.selectedMonth)}`;
  }
  if (filter.mode === "year") {
    return `Year: ${filter.selectedYear}`;
  }
  if (filter.mode === "range") {
    return `${filter.fromDate || "..."} to ${filter.toDate || "..."}`;
  }
  return "All Time";
}

export function getPeriodFileSuffix(filter: PeriodFilterValues): string {
  if (filter.mode === "date") return filter.selectedDate || "date";
  if (filter.mode === "week") {
    return `week-${getWeekBounds(filter.weekAnchorDate || filter.todayKey).startKey}`;
  }
  if (filter.mode === "month") return filter.selectedMonth || "month";
  if (filter.mode === "year") return filter.selectedYear || "year";
  if (filter.mode === "range") return `${filter.fromDate}-to-${filter.toDate}`;
  return "all-time";
}
