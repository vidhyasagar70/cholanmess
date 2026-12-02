"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  CheckCircle2,
  Edit3,
  FileSpreadsheet,
  History,
  Package,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { cn, formatCurrency, formatDateTime } from "@/lib/utils";
import { exportToExcel } from "@/lib/utils/excel";
import {
  getInitialPeriodValues,
  getPeriodFileSuffix,
  getPeriodLabel,
  matchesPeriodFilter,
  type PeriodFilterValues,
} from "@/lib/utils/period-filter";
import { PeriodFilterBar } from "@/components/erp/period-filter-bar";
import type { Ingredient, InventoryUnit } from "@/types";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

const UNITS: InventoryUnit[] = ["kg", "g", "L", "ml", "pcs", "pack"];
type StockStatusFilter = "all" | "healthy" | "low";
type MovementTypeFilter = "all" | "in" | "out" | "adjustment";

export default function InventoryPage() {
  const ingredients = useErpStore((s) => s.ingredients);
  const stockMovements = useErpStore((s) => s.stockMovements);
  const settings = useErpStore((s) => s.settings);
  const addIngredient = useErpStore((s) => s.addIngredient);
  const updateIngredient = useErpStore((s) => s.updateIngredient);
  const deleteIngredient = useErpStore((s) => s.deleteIngredient);
  const adjustStock = useErpStore((s) => s.adjustStock);
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";
  const canAdd = can("inventory", "add");
  const canEdit = can("inventory", "edit");
  const canDelete = can("inventory", "delete");

  const [tab, setTab] = useState<"stock" | "movements">("stock");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>("all");
  const [movementTypeFilter, setMovementTypeFilter] =
    useState<MovementTypeFilter>("all");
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

  useEffect(() => {
    const id = setTimeout(() => {
      const init = getInitialPeriodValues(new Date());
      setPeriodFilter((prev) => ({
        ...init,
        mode: prev.mode,
      }));
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Add/Edit Ingredient Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingIng, setEditingIng] = useState<Ingredient | null>(null);
  const [name, setName] = useState("");
  const [nameTamil, setNameTamil] = useState("");
  const [category, setCategory] = useState("Meat");
  const [currentStock, setCurrentStock] = useState(10);
  const [minStockLevel, setMinStockLevel] = useState(5);
  const [unit, setUnit] = useState<InventoryUnit>("kg");
  const [purchasePrice, setPurchasePrice] = useState(100);

  // Stock Adjustment Modal
  const [adjustTarget, setAdjustTarget] = useState<Ingredient | null>(null);
  const [adjType, setAdjType] = useState<"in" | "out" | "adjustment">("in");
  const [adjQty, setAdjQty] = useState(5);
  const [adjReason, setAdjReason] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    if (periodFilter.selectedYear) years.add(periodFilter.selectedYear);
    for (const i of ingredients) {
      const d = new Date(i.lastUpdated);
      if (!Number.isNaN(d.getTime())) years.add(String(d.getFullYear()));
    }
    for (const m of stockMovements) {
      const d = new Date(m.timestamp);
      if (!Number.isNaN(d.getTime())) years.add(String(d.getFullYear()));
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [ingredients, stockMovements, periodFilter.selectedYear]);

  const lowStockItems = useMemo(
    () => ingredients.filter((i) => i.currentStock <= i.minStockLevel),
    [ingredients]
  );

  // Period + Search filtered Ingredients (basis for Category & Summary cards)
  const periodAndSearchIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (!matchesPeriodFilter(i.lastUpdated, periodFilter)) return false;
      if (q) {
        const hit =
          i.name.toLowerCase().includes(q) ||
          i.nameTamil.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [ingredients, periodFilter, search]);

  const categoryTotals = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    for (const i of periodAndSearchIngredients) {
      const curr = map.get(i.category) || { count: 0, value: 0 };
      map.set(i.category, {
        count: curr.count + 1,
        value: curr.value + i.currentStock * i.purchasePrice,
      });
    }
    return Array.from(map.entries()).map(([cat, data]) => ({
      category: cat,
      ...data,
    }));
  }, [periodAndSearchIngredients]);

  const catFilteredIngredients = useMemo(() => {
    if (catFilter === "all") return periodAndSearchIngredients;
    return periodAndSearchIngredients.filter((i) => i.category === catFilter);
  }, [periodAndSearchIngredients, catFilter]);

  const inventorySummary = useMemo(() => {
    let healthyCount = 0;
    let healthyValue = 0;
    let lowCount = 0;
    let lowValue = 0;

    for (const i of catFilteredIngredients) {
      const val = i.currentStock * i.purchasePrice;
      if (i.currentStock <= i.minStockLevel) {
        lowCount += 1;
        lowValue += val;
      } else {
        healthyCount += 1;
        healthyValue += val;
      }
    }
    return {
      totalCount: catFilteredIngredients.length,
      totalValue: healthyValue + lowValue,
      healthyCount,
      healthyValue,
      lowCount,
      lowValue,
    };
  }, [catFilteredIngredients]);

  const filteredIngredients = useMemo(() => {
    return catFilteredIngredients.filter((i) => {
      const isLow = i.currentStock <= i.minStockLevel;
      if (statusFilter === "low" && !isLow) return false;
      if (statusFilter === "healthy" && isLow) return false;
      return true;
    });
  }, [catFilteredIngredients, statusFilter]);

  // Period + Search filtered Stock Movements
  const periodAndSearchMovements = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stockMovements
      .filter((m) => {
        if (!matchesPeriodFilter(m.timestamp, periodFilter)) return false;
        if (q) {
          const hit =
            m.ingredientName.toLowerCase().includes(q) ||
            m.reason.toLowerCase().includes(q) ||
            m.performedBy.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
  }, [stockMovements, periodFilter, search]);

  const movementSummary = useMemo(() => {
    let inCount = 0;
    let outCount = 0;
    let adjCount = 0;
    for (const m of periodAndSearchMovements) {
      if (m.type === "in") inCount += 1;
      else if (m.type === "out") outCount += 1;
      else adjCount += 1;
    }
    return {
      totalCount: periodAndSearchMovements.length,
      inCount,
      outCount,
      adjCount,
    };
  }, [periodAndSearchMovements]);

  const filteredMovements = useMemo(() => {
    if (movementTypeFilter === "all") return periodAndSearchMovements;
    return periodAndSearchMovements.filter((m) => m.type === movementTypeFilter);
  }, [periodAndSearchMovements, movementTypeFilter]);

  const periodLabel = useMemo(
    () => getPeriodLabel(periodFilter),
    [periodFilter]
  );

  const shareText = (val: number) =>
    inventorySummary.totalValue > 0
      ? `${Math.round((val / inventorySummary.totalValue) * 100)}% of total`
      : "0% of total";

  const handleExportExcel = () => {
    if (filteredIngredients.length === 0 && filteredMovements.length === 0) {
      toast.warning("No inventory items or movements found for current filters.");
      return;
    }

    const ingredientHeaders = [
      "English Name",
      "Tamil Name",
      "Category",
      "Current Stock",
      "Unit",
      "Min Alert",
      "Purchase Rate (INR)",
      "Total Stock Value (INR)",
      "Status",
      "Last Updated",
    ];

    const mapIngRows = (list: Ingredient[]) =>
      list.map((i) => [
        i.name,
        i.nameTamil,
        i.category,
        i.currentStock,
        i.unit,
        i.minStockLevel,
        i.purchasePrice,
        Number((i.currentStock * i.purchasePrice).toFixed(2)),
        i.currentStock <= i.minStockLevel ? "LOW STOCK" : "HEALTHY",
        formatDateTime(i.lastUpdated),
      ]);

    const movementHeaders = [
      "Timestamp",
      "Ingredient",
      "Type",
      "Qty Change",
      "Previous Stock",
      "New Stock",
      "Reason",
      "Performed By",
    ];

    const mapMoveRows = filteredMovements.map((m) => [
      formatDateTime(m.timestamp),
      m.ingredientName,
      m.type.toUpperCase(),
      m.type === "in"
        ? `+${m.quantity}`
        : m.type === "out"
        ? `-${m.quantity}`
        : m.quantity,
      m.previousStock,
      m.newStock,
      m.reason,
      m.performedBy,
    ]);

    const summaryRows: Array<Array<string | number>> = [
      ["Restaurant", "Nellai Kari Virundhu (நெல்லை கறிவிருந்து)"],
      ["Period Filter", periodLabel],
      ["Category Filter", catFilter === "all" ? "All Categories" : catFilter],
      ["Stock Status Filter", statusFilter.toUpperCase()],
      ["", ""],
      ["Inventory Breakdown", "Items Count", "Total Value (INR)", "Share %"],
      [
        "Healthy Stock",
        inventorySummary.healthyCount,
        Number(inventorySummary.healthyValue.toFixed(2)),
        shareText(inventorySummary.healthyValue),
      ],
      [
        "Low Stock Alerts",
        inventorySummary.lowCount,
        Number(inventorySummary.lowValue.toFixed(2)),
        shareText(inventorySummary.lowValue),
      ],
      [
        "Total Inventory Value",
        inventorySummary.totalCount,
        Number(inventorySummary.totalValue.toFixed(2)),
        "100%",
      ],
      ["", ""],
      ["Movements in Period", movementSummary.totalCount, `In: ${movementSummary.inCount}`, `Out: ${movementSummary.outCount}`],
    ];

    exportToExcel(
      `nellai-kari-virundhu-inventory-${getPeriodFileSuffix(periodFilter)}.xlsx`,
      [
        {
          name: "Summary",
          headers: ["Field", "Value", "Amount / Metric", "Notes"],
          rows: summaryRows,
        },
        {
          name: "Ingredients Stock",
          headers: ingredientHeaders,
          rows: mapIngRows(filteredIngredients),
        },
        {
          name: "Low Stock Alerts",
          headers: ingredientHeaders,
          rows: mapIngRows(
            catFilteredIngredients.filter((i) => i.currentStock <= i.minStockLevel)
          ),
        },
        {
          name: "Category Values",
          headers: ["Category", "Items", "Total Value (INR)"],
          rows: categoryTotals.map((c) => [
            c.category,
            c.count,
            Number(c.value.toFixed(2)),
          ]),
        },
        {
          name: "Stock Movements",
          headers: movementHeaders,
          rows: mapMoveRows,
        },
      ]
    );
    toast.success("Exported Inventory Excel (.xlsx) workbook!");
  };

  const openNewModal = () => {
    setEditingIng(null);
    setName("");
    setNameTamil("");
    setCategory("Meat");
    setCurrentStock(10);
    setMinStockLevel(5);
    setUnit("kg");
    setPurchasePrice(100);
    setFormOpen(true);
  };

  const openEditModal = (ing: Ingredient) => {
    setEditingIng(ing);
    setName(ing.name);
    setNameTamil(ing.nameTamil);
    setCategory(ing.category);
    setCurrentStock(ing.currentStock);
    setMinStockLevel(ing.minStockLevel);
    setUnit(ing.unit);
    setPurchasePrice(ing.purchasePrice);
    setFormOpen(true);
  };

  const handleSaveIngredient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return toast.error("Ingredient name is required.");
    const payload = {
      name: name.trim(),
      nameTamil: nameTamil.trim() || name.trim(),
      category: category.trim() || "General",
      currentStock: Number(currentStock) || 0,
      minStockLevel: Number(minStockLevel) || 0,
      unit,
      purchasePrice: Number(purchasePrice) || 0,
    };
    if (editingIng) {
      const res = updateIngredient(editingIng.id, payload);
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success(`Updated ${payload.name}`);
    } else {
      const res = addIngredient(payload);
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success(`Added ${payload.name}`);
    }
    setFormOpen(false);
  };

  const handleAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const res = adjustStock(
      adjustTarget.id,
      adjType,
      Number(adjQty) || 0,
      adjReason.trim() || "Manual inventory adjustment"
    );
    if (!res.ok) return toast.error(res.error || "Permission denied");
    toast.success(`Adjusted stock for ${adjustTarget.name}`);
    setAdjustTarget(null);
  };

  return (
    <AppShell requiredModule="inventory">
      <div className="space-y-4">
        {/* Low Stock Banner */}
        {lowStockItems.length > 0 && (
          <div className="rounded-2xl bg-[#D58A20]/15 border border-[#D58A20]/40 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-[#9A5F0D] shrink-0" />
              <div className="text-xs text-[#3D2118]">
                <strong className="font-bold">
                  {lowStockItems.length} ingredient(s) below minimum stock threshold:
                </strong>{" "}
                <span className="font-tamil">
                  {lowStockItems
                    .map((i) => `${i.nameTamil} (${i.currentStock} ${i.unit})`)
                    .join(", ")}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setTab("stock");
                setStatusFilter((v) => (v === "low" ? "all" : "low"));
              }}
              className="px-3 py-1.5 rounded-xl bg-white border border-[#D58A20]/40 text-xs font-bold text-[#9A5F0D] cursor-pointer"
            >
              {statusFilter === "low" ? "Show All Items" : "Filter Low Stock"}
            </button>
          </div>
        )}

        {/* Controls, Period Filters & Excel Export */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("stock")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all",
                  tab === "stock"
                    ? "bg-[#780B0B] text-white shadow-sm ring-2 ring-[#E5B928]/60"
                    : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                )}
              >
                <Package className="w-4 h-4" />
                Ingredients ({periodAndSearchIngredients.length})
              </button>
              <button
                type="button"
                onClick={() => setTab("movements")}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all",
                  tab === "movements"
                    ? "bg-[#780B0B] text-white shadow-sm ring-2 ring-[#E5B928]/60"
                    : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                )}
              >
                <History className="w-4 h-4" />
                Stock Movements ({movementSummary.totalCount})
              </button>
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
                  onClick={openNewModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#E5B928]" />
                  Add Ingredient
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
                placeholder={
                  tab === "stock"
                    ? "Search ingredient in Tamil, English, or category..."
                    : "Search ingredient, reason, or staff..."
                }
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil focus:outline-none focus:border-[#780B0B]"
              />
            </div>

            {tab === "stock" ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  aria-label="Filter by ingredient category"
                  className="px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                >
                  <option value="all">All Categories</option>
                  {categoryTotals.map((c) => (
                    <option key={c.category} value={c.category}>
                      {c.category} ({c.count})
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 bg-white border border-[#DECBAE] rounded-xl p-1">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "healthy", label: "Healthy" },
                      { id: "low", label: "Low" },
                    ] as const
                  ).map((sf) => (
                    <button
                      key={sf.id}
                      type="button"
                      onClick={() => setStatusFilter(sf.id)}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer",
                        statusFilter === sf.id
                          ? "bg-[#780B0B] text-white"
                          : "text-[#8A7468] hover:text-[#3D2118]"
                      )}
                    >
                      {sf.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1 bg-white border border-[#DECBAE] rounded-xl p-1 shrink-0">
                {(
                  [
                    { id: "all", label: `All (${movementSummary.totalCount})` },
                    { id: "in", label: `In (${movementSummary.inCount})` },
                    { id: "out", label: `Out (${movementSummary.outCount})` },
                    {
                      id: "adjustment",
                      label: `Audit (${movementSummary.adjCount})`,
                    },
                  ] as const
                ).map((mf) => (
                  <button
                    key={mf.id}
                    type="button"
                    onClick={() => setMovementTypeFilter(mf.id)}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer",
                      movementTypeFilter === mf.id
                        ? "bg-[#780B0B] text-white"
                        : "text-[#8A7468] hover:text-[#3D2118]"
                    )}
                  >
                    {mf.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 4 Summary Total Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setTab("stock");
              setStatusFilter("all");
            }}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              tab === "stock" && statusFilter === "all"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-[#FFF9EF] text-[#3D2118] border-[#E5D5BA] hover:border-[#780B0B]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  tab === "stock" && statusFilter === "all"
                    ? "text-[#E5B928]"
                    : "text-[#8A7468]"
                )}
              >
                Total Stock Value
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  tab === "stock" && statusFilter === "all"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#780B0B]/10 text-[#780B0B]"
                )}
              >
                <Package className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(inventorySummary.totalValue, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                tab === "stock" && statusFilter === "all"
                  ? "text-[#F6EBD5]/90"
                  : "text-[#8A7468]"
              )}
            >
              <span>{inventorySummary.totalCount} items</span>
              <span className="truncate max-w-[140px]">{periodLabel}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("stock");
              setStatusFilter("healthy");
            }}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              tab === "stock" && statusFilter === "healthy"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#24834A]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  tab === "stock" && statusFilter === "healthy"
                    ? "text-[#E5B928]"
                    : "text-[#24834A]"
                )}
              >
                Healthy Stock Value
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  tab === "stock" && statusFilter === "healthy"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#24834A]/15 text-[#24834A]"
                )}
              >
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(inventorySummary.healthyValue, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                tab === "stock" && statusFilter === "healthy"
                  ? "text-[#F6EBD5]/90"
                  : "text-[#8A7468]"
              )}
            >
              <span>{inventorySummary.healthyCount} healthy items</span>
              <span>{shareText(inventorySummary.healthyValue)}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setTab("stock");
              setStatusFilter("low");
            }}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              tab === "stock" && statusFilter === "low"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#D43B36]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  tab === "stock" && statusFilter === "low"
                    ? "text-[#E5B928]"
                    : "text-[#D43B36]"
                )}
              >
                Low Stock Value
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  tab === "stock" && statusFilter === "low"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#D43B36]/10 text-[#D43B36]"
                )}
              >
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(inventorySummary.lowValue, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                tab === "stock" && statusFilter === "low"
                  ? "text-[#F6EBD5]/90"
                  : "text-[#8A7468]"
              )}
            >
              <span>{inventorySummary.lowCount} low stock items</span>
              <span>{shareText(inventorySummary.lowValue)}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setTab("movements")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              tab === "movements"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#D58A20]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  tab === "movements" ? "text-[#E5B928]" : "text-[#9A5F0D]"
                )}
              >
                Stock Movements
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  tab === "movements"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#D58A20]/15 text-[#9A5F0D]"
                )}
              >
                <History className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {movementSummary.totalCount} Logs
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                tab === "movements" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>+{movementSummary.inCount} In • -{movementSummary.outCount} Out</span>
              <span>{movementSummary.adjCount} Audit</span>
            </div>
          </button>
        </div>

        {/* Category Value Chips */}
        {tab === "stock" && categoryTotals.length > 0 && (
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
              All Categories ({periodAndSearchIngredients.length})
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
                  {formatCurrency(ct.value, cur)}
                </span>{" "}
                ({ct.count})
              </button>
            ))}
          </div>
        )}

        {tab === "stock" ? (
          filteredIngredients.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No ingredients match this filter"
              description="Adjust your search, category, stock status, or date/period filter."
            />
          ) : (
            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
              <div className="px-4 py-2.5 bg-white border-b border-[#EFE3CE] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#3D2118]">
                  <span>Showing {filteredIngredients.length} ingredients</span>
                  <span className="px-2 py-0.5 rounded-full bg-[#F6EBD5] text-[#780B0B] text-[10px]">
                    {periodLabel}
                  </span>
                </div>
                <span className="font-bold text-[#780B0B]">
                  View Value:{" "}
                  {formatCurrency(
                    filteredIngredients.reduce(
                      (s, i) => s + i.currentStock * i.purchasePrice,
                      0
                    ),
                    cur
                  )}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                      <th className="py-3 px-4">Ingredient</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Current Stock</th>
                      <th className="py-3 px-4">Min Alert</th>
                      <th className="py-3 px-4">Purchase Rate</th>
                      <th className="py-3 px-4">Total Value</th>
                      <th className="py-3 px-4">Stock Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3CE] text-xs">
                    {filteredIngredients.map((ing) => {
                      const isLow = ing.currentStock <= ing.minStockLevel;
                      const stockVal = ing.currentStock * ing.purchasePrice;
                      return (
                        <tr key={ing.id} className="hover:bg-white/70">
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#3D2118] font-tamil">
                              {ing.nameTamil}
                            </p>
                            <p className="text-[11px] text-[#8A7468]">{ing.name}</p>
                          </td>
                          <td className="py-3 px-4">{ing.category}</td>
                          <td className="py-3 px-4 font-bold text-sm text-[#3D2118] whitespace-nowrap">
                            {ing.currentStock} {ing.unit}
                          </td>
                          <td className="py-3 px-4 text-[#8A7468] whitespace-nowrap">
                            {ing.minStockLevel} {ing.unit}
                          </td>
                          <td className="py-3 px-4 font-semibold whitespace-nowrap">
                            {formatCurrency(ing.purchasePrice, cur)} / {ing.unit}
                          </td>
                          <td className="py-3 px-4 font-bold text-[#780B0B] whitespace-nowrap">
                            {formatCurrency(stockVal, cur)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={cn(
                                "px-2.5 py-0.5 rounded-full text-[11px] font-bold",
                                isLow
                                  ? "bg-[#D43B36]/15 text-[#D43B36]"
                                  : "bg-[#24834A]/15 text-[#24834A]"
                              )}
                            >
                              {isLow ? "Low Stock" : "Healthy"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAdjustTarget(ing);
                                      setAdjType("in");
                                      setAdjQty(5);
                                      setAdjReason("");
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E5B928]/25 text-[#3D2118] font-semibold cursor-pointer"
                                    title="Adjust Stock"
                                  >
                                    <ArrowDownUp className="w-3 h-3" />
                                    Adjust
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(ing)}
                                    className="p-1.5 rounded-lg bg-white border border-[#DECBAE] cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(ing)}
                                  className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : filteredMovements.length === 0 ? (
          <EmptyState
            icon={History}
            title="No stock movements match this filter"
            description="Try selecting a different period or movement type filter."
          />
        ) : (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="p-3 bg-white border-b border-[#EFE3CE] flex flex-wrap items-center justify-between gap-2 text-xs text-[#8A7468]">
              <span>
                Showing {filteredMovements.length} stock movements ({periodLabel})
              </span>
              <span className="font-semibold text-[#780B0B]">
                +{movementSummary.inCount} In • -{movementSummary.outCount} Out •{" "}
                {movementSummary.adjCount} Audit
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4">Ingredient</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Qty Change</th>
                    <th className="py-3 px-4">Stock Level</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4">Updated By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3CE] text-xs">
                  {filteredMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-white/70">
                      <td className="py-3 px-4 text-[#8A7468] whitespace-nowrap">
                        {formatDateTime(m.timestamp)}
                      </td>
                      <td className="py-3 px-4 font-bold text-[#3D2118]">
                        {m.ingredientName}
                      </td>
                      <td className="py-3 px-4 uppercase font-bold">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px]",
                            m.type === "in"
                              ? "bg-[#24834A]/15 text-[#24834A]"
                              : m.type === "out"
                              ? "bg-[#D43B36]/15 text-[#D43B36]"
                              : "bg-[#D58A20]/15 text-[#9A5F0D]"
                          )}
                        >
                          {m.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold">
                        {m.type === "in"
                          ? `+${m.quantity}`
                          : m.type === "out"
                          ? `-${m.quantity}`
                          : m.quantity}
                      </td>
                      <td className="py-3 px-4">
                        {m.previousStock} → <strong>{m.newStock}</strong>
                      </td>
                      <td className="py-3 px-4 text-[#8A7468]">{m.reason}</td>
                      <td className="py-3 px-4">{m.performedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add/Edit Ingredient Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingIng ? "Edit Ingredient" : "Add New Ingredient"}
        maxWidth="md"
      >
        <form onSubmit={handleSaveIngredient} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">English Name *</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tamil Name</label>
              <input
                type="text"
                value={nameTamil}
                onChange={(e) => setNameTamil(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Unit</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as InventoryUnit)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                {UNITS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Purchase Rate ({cur})
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Current Stock</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={currentStock}
                onChange={(e) => setCurrentStock(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Min Stock Alert</label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={minStockLevel}
                onChange={(e) => setMinStockLevel(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              Save Ingredient
            </button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        open={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust Stock • ${adjustTarget?.name || ""}`}
        subtitle={`Current: ${adjustTarget?.currentStock || 0} ${adjustTarget?.unit || ""}`}
        maxWidth="sm"
      >
        <form onSubmit={handleAdjustSubmit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "in", label: "Stock In (+)" },
                { id: "out", label: "Usage / Out (-)" },
                { id: "adjustment", label: "Audit (+/-)" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAdjType(t.id)}
                className={cn(
                  "py-2 rounded-xl border text-xs font-bold cursor-pointer",
                  adjType === t.id
                    ? "bg-[#780B0B] text-white border-[#780B0B]"
                    : "bg-white text-[#3D2118] border-[#DECBAE]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Quantity ({adjustTarget?.unit})
            </label>
            <input
              type="number"
              step="0.5"
              value={adjQty}
              onChange={(e) => setAdjQty(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Reason / Note</label>
            <input
              type="text"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="e.g. Morning market purchase, dinner kitchen batch"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              Confirm Adjustment
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteIngredient(deleteTarget.id);
          if (res.ok) toast.success(`Deleted ${deleteTarget.name}`);
          else toast.error(res.error || "Permission denied");
        }}
        title="Delete Ingredient?"
        message={`Remove ${deleteTarget?.name} from inventory?`}
        confirmLabel="Delete"
      />
    </AppShell>
  );
}
