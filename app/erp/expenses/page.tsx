"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  ClipboardList,
  CreditCard,
  Edit3,
  FileSpreadsheet,
  Plus,
  Search,
  Smartphone,
  Trash2,
  Wallet,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { useAuth } from "@/hooks/use-auth";
import { cn, formatCurrency, formatDate } from "@/lib/utils";
import { exportToExcel } from "@/lib/utils/excel";
import {
  getInitialPeriodValues,
  getPeriodFileSuffix,
  getPeriodLabel,
  matchesPeriodFilter,
  type PeriodFilterValues,
} from "@/lib/utils/period-filter";
import { PeriodFilterBar } from "@/components/erp/period-filter-bar";
import type { Expense, ExpenseCategory, ExpensePaymentMode } from "@/types";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Meat & Seafood",
  "Groceries & Spices",
  "Vegetables & Dairy",
  "Gas & Fuel",
  "Staff Salary",
  "Electricity & Water",
  "Packaging",
  "Maintenance",
  "Other",
];

const PAY_MODES: ExpensePaymentMode[] = ["cash", "upi", "bank", "card"];
type ModeFilter = "all" | ExpensePaymentMode | "bank_card";

export default function ExpensesPage() {
  const expenses = useErpStore((s) => s.expenses);
  const settings = useErpStore((s) => s.settings);
  const addExpense = useErpStore((s) => s.addExpense);
  const updateExpense = useErpStore((s) => s.updateExpense);
  const deleteExpense = useErpStore((s) => s.deleteExpense);
  const { user } = useAuth();
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";
  const canAdd = can("expenses", "add");
  const canEdit = can("expenses", "edit");
  const canDelete = can("expenses", "delete");

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [periodFilter, setPeriodFilter] = useState<PeriodFilterValues>({
    mode: "all",
    todayKey: "",
    selectedDate: "",
    weekAnchorDate: "",
    selectedMonth: "",
    selectedYear: "",
    fromDate: "",
    toDate: "",
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<Expense | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Meat & Seafood");
  const [amount, setAmount] = useState(500);
  const [todayStr, setTodayStr] = useState("");
  const [date, setDate] = useState("");
  const [paymentMode, setPaymentMode] = useState<ExpensePaymentMode>("cash");
  const [description, setDescription] = useState("");

  React.useEffect(() => {
    const id = setTimeout(() => {
      const init = getInitialPeriodValues(new Date());
      setTodayStr(init.todayKey);
      setDate((prev) => prev || init.todayKey);
      setPeriodFilter((prev) => ({
        ...init,
        mode: prev.mode,
      }));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    if (periodFilter.selectedYear) years.add(periodFilter.selectedYear);
    for (const e of expenses) {
      if (e.date && /^\d{4}/.test(e.date)) {
        years.add(e.date.slice(0, 4));
      }
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [expenses, periodFilter.selectedYear]);

  // Step 1: Period + Search filtered expenses (basis for category & mode totals)
  const periodAndSearchExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (!matchesPeriodFilter(e.date, periodFilter)) return false;
      if (q) {
        const hit =
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.addedBy.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [expenses, periodFilter, search]);

  // Step 2: Category-filtered expenses (basis for payment mode summary cards)
  const catFilteredExpenses = useMemo(() => {
    if (catFilter === "all") return periodAndSearchExpenses;
    return periodAndSearchExpenses.filter((e) => e.category === catFilter);
  }, [periodAndSearchExpenses, catFilter]);

  const modeSummary = useMemo(() => {
    const map = {
      cash: { count: 0, amount: 0 },
      upi: { count: 0, amount: 0 },
      bank: { count: 0, amount: 0 },
      card: { count: 0, amount: 0 },
    };
    for (const e of catFilteredExpenses) {
      map[e.paymentMode].count += 1;
      map[e.paymentMode].amount += e.amount;
    }
    const totalAmount =
      map.cash.amount + map.upi.amount + map.bank.amount + map.card.amount;
    const bankCardCount = map.bank.count + map.card.count;
    const bankCardAmount = map.bank.amount + map.card.amount;

    return {
      ...map,
      bankCardCount,
      bankCardAmount,
      totalCount: catFilteredExpenses.length,
      totalAmount,
    };
  }, [catFilteredExpenses]);

  const categoryTotals = useMemo(() => {
    const totalsMap = new Map<string, { count: number; amount: number }>();
    for (const c of EXPENSE_CATEGORIES) {
      totalsMap.set(c, { count: 0, amount: 0 });
    }
    for (const e of periodAndSearchExpenses) {
      const curr = totalsMap.get(e.category) || { count: 0, amount: 0 };
      totalsMap.set(e.category, {
        count: curr.count + 1,
        amount: curr.amount + e.amount,
      });
    }
    return Array.from(totalsMap.entries())
      .map(([cat, data]) => ({ category: cat, ...data }))
      .filter((x) => x.count > 0);
  }, [periodAndSearchExpenses]);

  // Step 3: Payment Mode filter for final table rows
  const filtered = useMemo(() => {
    return catFilteredExpenses
      .filter((e) => {
        if (modeFilter === "all") return true;
        if (modeFilter === "bank_card") {
          return e.paymentMode === "bank" || e.paymentMode === "card";
        }
        return e.paymentMode === modeFilter;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [catFilteredExpenses, modeFilter]);

  const periodLabel = useMemo(
    () => getPeriodLabel(periodFilter),
    [periodFilter]
  );

  const shareText = (amt: number) =>
    modeSummary.totalAmount > 0
      ? `${Math.round((amt / modeSummary.totalAmount) * 100)}% of total`
      : "0% of total";

  const handleExportExcel = () => {
    if (catFilteredExpenses.length === 0) {
      toast.warning("No expenses found for the current filter to export.");
      return;
    }

    const headers = [
      "Expense Title",
      "Category",
      "Date",
      "Payment Mode",
      "Added By",
      "Amount (INR)",
      "Description",
    ];

    const mapRows = (list: Expense[]) =>
      list.map((e) => [
        e.title,
        e.category,
        formatDate(e.date),
        e.paymentMode.toUpperCase(),
        e.addedBy,
        e.amount,
        e.description || "",
      ]);

    const summaryRows: Array<Array<string | number>> = [
      ["Restaurant", "Nellai Kari Virundhu (நெல்லை கறிவிருந்து)"],
      ["Period Filter", periodLabel],
      ["Category Filter", catFilter === "all" ? "All Categories" : catFilter],
      ["Mode Filter", modeFilter.toUpperCase()],
      ["", ""],
      ["Payment Mode Breakdown", "Entries Count", "Total Amount (INR)", "Share %"],
      [
        "Cash",
        modeSummary.cash.count,
        modeSummary.cash.amount,
        shareText(modeSummary.cash.amount),
      ],
      [
        "UPI",
        modeSummary.upi.count,
        modeSummary.upi.amount,
        shareText(modeSummary.upi.amount),
      ],
      [
        "Bank & Card",
        modeSummary.bankCardCount,
        modeSummary.bankCardAmount,
        shareText(modeSummary.bankCardAmount),
      ],
      ["Total Expenses", modeSummary.totalCount, modeSummary.totalAmount, "100%"],
    ];

    const byMode = (m: ExpensePaymentMode | "bank_card") =>
      catFilteredExpenses.filter((e) =>
        m === "bank_card"
          ? e.paymentMode === "bank" || e.paymentMode === "card"
          : e.paymentMode === m
      );

    exportToExcel(
      `nellai-kari-virundhu-expenses-${getPeriodFileSuffix(periodFilter)}.xlsx`,
      [
        {
          name: "Summary",
          headers: ["Field", "Value", "Amount / Metric", "Notes"],
          rows: summaryRows,
        },
        {
          name: "Filtered Expenses",
          headers,
          rows: mapRows(filtered),
        },
        {
          name: "Category Totals",
          headers: ["Category", "Entries", "Total Amount (INR)"],
          rows: categoryTotals.map((c) => [c.category, c.count, c.amount]),
        },
        {
          name: "Cash Expenses",
          headers,
          rows: mapRows(byMode("cash")),
        },
        {
          name: "UPI & Bank",
          headers,
          rows: mapRows([...byMode("upi"), ...byMode("bank_card")]),
        },
      ]
    );
    toast.success("Exported Expenses Excel (.xlsx) workbook!");
  };

  const openAdd = () => {
    setEditingExp(null);
    setTitle("");
    setCategory("Meat & Seafood");
    setAmount(1000);
    setDate(todayStr);
    setPaymentMode("cash");
    setDescription("");
    setModalOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditingExp(exp);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(exp.amount);
    setDate(exp.date);
    setPaymentMode(exp.paymentMode);
    setDescription(exp.description);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || Number(amount) <= 0) {
      toast.error("Provide an expense name and positive amount.");
      return;
    }
    const payload = {
      title: title.trim(),
      category,
      amount: Number(amount),
      date,
      paymentMode,
      description: description.trim(),
      addedBy: user?.name || "Staff",
    };

    if (editingExp) {
      const res = updateExpense(editingExp.id, payload);
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success("Expense updated");
    } else {
      const res = addExpense(payload);
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success("Expense recorded");
    }
    setModalOpen(false);
  };

  return (
    <AppShell requiredModule="expenses">
      <div className="space-y-4">
        {/* Top Controls: Payment Mode Tabs, Period Filters, Search, Category & Excel Export */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  {
                    id: "all",
                    label: "All Expenses",
                    icon: ClipboardList,
                    count: modeSummary.totalCount,
                  },
                  {
                    id: "cash",
                    label: "Cash",
                    icon: Wallet,
                    count: modeSummary.cash.count,
                  },
                  {
                    id: "upi",
                    label: "UPI",
                    icon: Smartphone,
                    count: modeSummary.upi.count,
                  },
                  {
                    id: "bank",
                    label: "Bank",
                    icon: Building2,
                    count: modeSummary.bank.count,
                  },
                  {
                    id: "card",
                    label: "Card",
                    icon: CreditCard,
                    count: modeSummary.card.count,
                  },
                ] as const
              ).map((mTab) => {
                const Icon = mTab.icon;
                const active = modeFilter === mTab.id;
                return (
                  <button
                    key={mTab.id}
                    type="button"
                    onClick={() => setModeFilter(mTab.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                      active
                        ? "bg-[#780B0B] text-white shadow-sm ring-2 ring-[#E5B928]/60"
                        : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-3.5 h-3.5",
                        active ? "text-[#E5B928]" : "text-[#780B0B]"
                      )}
                    />
                    <span>{mTab.label}</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold",
                        active
                          ? "bg-[#E5B928] text-[#3D2118]"
                          : "bg-[#F6EBD5] text-[#780B0B]"
                      )}
                    >
                      {mTab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#24834A] hover:bg-[#1D6A3B] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#E5B928]" />
                Export Excel (.xlsx)
              </button>

              {canAdd && (
                <button
                  type="button"
                  onClick={openAdd}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4 text-[#E5B928]" />
                  Add Expense
                </button>
              )}
            </div>
          </div>

          <PeriodFilterBar
            value={periodFilter}
            availableYears={availableYears}
            onChange={setPeriodFilter}
          />

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search expense title, category, note, or staff..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs focus:outline-none focus:border-[#780B0B]"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              aria-label="Filter by expense category"
              className="px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
            >
              <option value="all">All Categories</option>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 4 Clickable Summary Amount Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => setModeFilter("all")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              modeFilter === "all"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-[#FFF9EF] text-[#3D2118] border-[#E5D5BA] hover:border-[#780B0B]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  modeFilter === "all" ? "text-[#E5B928]" : "text-[#8A7468]"
                )}
              >
                Total Expense Amount
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  modeFilter === "all"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#780B0B]/10 text-[#780B0B]"
                )}
              >
                <ClipboardList className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(modeSummary.totalAmount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                modeFilter === "all" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{modeSummary.totalCount} entries</span>
              <span className="truncate max-w-[140px]">{periodLabel}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setModeFilter("cash")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              modeFilter === "cash"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#780B0B]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  modeFilter === "cash" ? "text-[#E5B928]" : "text-[#D43B36]"
                )}
              >
                Cash Expenses
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  modeFilter === "cash"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#D43B36]/10 text-[#D43B36]"
                )}
              >
                <Wallet className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(modeSummary.cash.amount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                modeFilter === "cash" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{modeSummary.cash.count} entries</span>
              <span>{shareText(modeSummary.cash.amount)}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setModeFilter("upi")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              modeFilter === "upi"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#24834A]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  modeFilter === "upi" ? "text-[#E5B928]" : "text-[#24834A]"
                )}
              >
                UPI Expenses
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  modeFilter === "upi"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#24834A]/15 text-[#24834A]"
                )}
              >
                <Smartphone className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(modeSummary.upi.amount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                modeFilter === "upi" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{modeSummary.upi.count} entries</span>
              <span>{shareText(modeSummary.upi.amount)}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setModeFilter("bank_card")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              modeFilter === "bank_card"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#D58A20]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  modeFilter === "bank_card" ? "text-[#E5B928]" : "text-[#9A5F0D]"
                )}
              >
                Bank &amp; Card
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  modeFilter === "bank_card"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#D58A20]/15 text-[#9A5F0D]"
                )}
              >
                <Building2 className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(modeSummary.bankCardAmount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                modeFilter === "bank_card" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{modeSummary.bankCardCount} entries</span>
              <span>{shareText(modeSummary.bankCardAmount)}</span>
            </div>
          </button>
        </div>

        {/* Category Totals Strip */}
        {categoryTotals.length > 0 && (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-3 shadow-xs flex items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setCatFilter("all")}
              className={cn(
                "px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer",
                catFilter === "all"
                  ? "bg-[#3D2118] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118]"
              )}
            >
              All ({periodAndSearchExpenses.length})
            </button>
            {categoryTotals.map((ct) => (
              <button
                key={ct.category}
                type="button"
                onClick={() =>
                  setCatFilter(catFilter === ct.category ? "all" : ct.category)
                }
                className={cn(
                  "px-3 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors",
                  catFilter === ct.category
                    ? "bg-[#780B0B] text-white"
                    : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                )}
              >
                {ct.category}:{" "}
                <span
                  className={
                    catFilter === ct.category ? "text-[#E5B928]" : "text-[#780B0B]"
                  }
                >
                  {formatCurrency(ct.amount, cur)}
                </span>{" "}
                ({ct.count})
              </button>
            ))}
          </div>
        )}

        {/* Table */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No expenses found"
            description="Adjust your search, category, payment mode, or date/period filter."
          />
        ) : (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 bg-white border-b border-[#EFE3CE] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#3D2118]">
                <span>Showing {filtered.length} expense entries</span>
                <span className="px-2 py-0.5 rounded-full bg-[#F6EBD5] text-[#780B0B] text-[10px]">
                  {periodLabel}
                </span>
              </div>
              <span className="font-bold text-[#D43B36]">
                View Total:{" "}
                {formatCurrency(
                  filtered.reduce((s, e) => s + e.amount, 0),
                  cur
                )}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                    <th className="py-3 px-4">Expense</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Added By</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3CE] text-xs">
                  {filtered.map((exp) => (
                    <tr key={exp.id} className="hover:bg-white/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#3D2118]">{exp.title}</p>
                        {exp.description && (
                          <p className="text-[11px] text-[#8A7468]">{exp.description}</p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F6EBD5] text-[#3D2118] font-semibold">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#8A7468] whitespace-nowrap">
                        {formatDate(exp.date)}
                      </td>
                      <td className="py-3 px-4 uppercase font-semibold">
                        {exp.paymentMode}
                      </td>
                      <td className="py-3 px-4 text-[#8A7468]">{exp.addedBy}</td>
                      <td className="py-3 px-4 font-bold text-[#D43B36] text-sm whitespace-nowrap">
                        {formatCurrency(exp.amount, cur)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(exp)}
                              className="p-1.5 rounded-lg bg-white border border-[#DECBAE] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(exp)}
                              className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExp ? "Edit Expense" : "Record New Expense"}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Expense Name *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fresh Goat Meat Purchase"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Amount ({cur}) *</label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as ExpensePaymentMode)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm uppercase"
              >
                {PAY_MODES.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteExpense(deleteTarget.id);
          if (res.ok) toast.success("Expense deleted");
          else toast.error(res.error || "Permission denied");
        }}
        title="Delete Expense?"
        message={`Delete "${deleteTarget?.title}" (${formatCurrency(deleteTarget?.amount || 0, cur)})?`}
        confirmLabel="Delete Expense"
      />
    </AppShell>
  );
}
