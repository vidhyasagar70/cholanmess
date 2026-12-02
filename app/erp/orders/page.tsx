"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Edit3,
  Eye,
  FileSpreadsheet,
  Package,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { cn, formatCurrency, formatDate, formatTime } from "@/lib/utils";
import { exportToExcel } from "@/lib/utils/excel";
import type { Order, OrderStatus, OrderType, PaymentMethod } from "@/types";
import { OrderStatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReceiptModal } from "@/components/pos/receipt-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

type OrderTab = "all" | "active" | "completed" | "cancelled";
type PeriodFilterMode = "all" | "date" | "week" | "month" | "year" | "range";
type TypeFilterTab = "all" | OrderType;

const STATUS_FLOW: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "ready",
  "served",
  "completed",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toLocalDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function toLocalMonthKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

function parseLocalDateKey(dateKey: string): Date | null {
  if (!dateKey || !/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function getWeekBounds(anchorDateKey: string): {
  startKey: string;
  endKey: string;
  label: string;
} {
  const base = parseLocalDateKey(anchorDateKey);
  if (!base) {
    return { startKey: "", endKey: "", label: "Select Week" };
  }
  // Monday as start of week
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

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const base = parseLocalDateKey(dateKey);
  if (!base) return dateKey;
  const moved = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays);
  return toLocalDateKey(moved);
}

function formatMonthDisplay(monthKey: string): string {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || "Select Month";
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function getOrderTypeLabel(t: OrderType): string {
  if (t === "dine-in") return "Dining (Dine-In)";
  if (t === "parcel") return "Parcel";
  return "Takeaway";
}

export default function OrdersPage() {
  const orders = useErpStore((s) => s.orders);
  const settings = useErpStore((s) => s.settings);
  const updateOrderStatus = useErpStore((s) => s.updateOrderStatus);
  const completeOrderPayment = useErpStore((s) => s.completeOrderPayment);
  const cancelOrder = useErpStore((s) => s.cancelOrder);
  const deleteOrder = useErpStore((s) => s.deleteOrder);
  const createOrUpdateOrder = useErpStore((s) => s.createOrUpdateOrder);
  const menuItems = useErpStore((s) => s.menuItems);
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";
  const canEdit = can("orders", "edit");
  const canDelete = can("orders", "delete");
  const canAdd = can("orders", "add");

  const [tab, setTab] = useState<OrderTab>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilterTab>("all");
  const [search, setSearch] = useState("");

  // Time Period / Date-wise filters (client-initialized safely for Next.js static prerender)
  const [periodMode, setPeriodMode] = useState<PeriodFilterMode>("all");
  const [todayKey, setTodayKey] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [weekAnchorDate, setWeekAnchorDate] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    const id = setTimeout(() => {
      const now = new Date();
      const dKey = toLocalDateKey(now);
      const mKey = toLocalMonthKey(now);
      const yKey = String(now.getFullYear());
      setTodayKey(dKey);
      setSelectedDate(dKey);
      setWeekAnchorDate(dKey);
      setSelectedMonth(mKey);
      setSelectedYear(yKey);
      setFromDate(dKey);
      setToDate(dKey);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [settleOrder, setSettleOrder] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [addItemId, setAddItemId] = useState<string>("");

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    if (selectedYear) years.add(selectedYear);
    for (const o of orders) {
      const d = new Date(o.createdAt);
      if (!Number.isNaN(d.getTime())) {
        years.add(String(d.getFullYear()));
      }
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [orders, selectedYear]);

  const weekBounds = useMemo(
    () => getWeekBounds(weekAnchorDate || todayKey),
    [weekAnchorDate, todayKey]
  );

  // Filter 1: Apply Period / Date-wise filter + Search first
  const periodAndSearchOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const dayKey = toLocalDateKey(o.createdAt);
      if (!dayKey) return false;

      if (periodMode === "date" && selectedDate && dayKey !== selectedDate) {
        return false;
      }
      if (
        periodMode === "week" &&
        weekBounds.startKey &&
        weekBounds.endKey &&
        (dayKey < weekBounds.startKey || dayKey > weekBounds.endKey)
      ) {
        return false;
      }
      if (periodMode === "month" && selectedMonth) {
        if (toLocalMonthKey(o.createdAt) !== selectedMonth) return false;
      }
      if (periodMode === "year" && selectedYear) {
        const yr = String(new Date(o.createdAt).getFullYear());
        if (yr !== selectedYear) return false;
      }
      if (periodMode === "range") {
        if (fromDate && dayKey < fromDate) return false;
        if (toDate && dayKey > toDate) return false;
      }

      if (q) {
        const hit =
          o.billNumber.toLowerCase().includes(q) ||
          (o.tableNumber || "").toLowerCase().includes(q) ||
          o.staffName.toLowerCase().includes(q) ||
          (o.customerName || "").toLowerCase().includes(q) ||
          (o.customerPhone || "").includes(q) ||
          o.items.some(
            (i) =>
              i.nameTamil.toLowerCase().includes(q) ||
              i.nameEnglish.toLowerCase().includes(q)
          );
        if (!hit) return false;
      }

      return true;
    });
  }, [
    orders,
    periodMode,
    selectedDate,
    weekBounds.startKey,
    weekBounds.endKey,
    selectedMonth,
    selectedYear,
    fromDate,
    toDate,
    search,
  ]);

  // Status counts for current Period & Search filter
  const statusCounts = useMemo(() => {
    const all = periodAndSearchOrders.length;
    const active = periodAndSearchOrders.filter(
      (o) => !["completed", "cancelled"].includes(o.status)
    ).length;
    const completed = periodAndSearchOrders.filter(
      (o) => o.status === "completed"
    ).length;
    const cancelled = periodAndSearchOrders.filter(
      (o) => o.status === "cancelled"
    ).length;
    return { all, active, completed, cancelled };
  }, [periodAndSearchOrders]);

  // Filter 2: Apply Order Status tab
  const statusFilteredOrders = useMemo(() => {
    return periodAndSearchOrders.filter((o) => {
      if (tab === "active") return !["completed", "cancelled"].includes(o.status);
      if (tab === "completed") return o.status === "completed";
      if (tab === "cancelled") return o.status === "cancelled";
      return true;
    });
  }, [periodAndSearchOrders, tab]);

  // Separate Order Type counts & separate revenue amounts (exclude cancelled from revenue unless specifically viewing Cancelled tab)
  const channelSummary = useMemo(() => {
    const billableOrders =
      tab === "cancelled"
        ? statusFilteredOrders
        : statusFilteredOrders.filter((o) => o.status !== "cancelled");

    const init = { count: 0, amount: 0 };
    const byType: Record<OrderType, { count: number; amount: number }> = {
      "dine-in": { ...init },
      parcel: { ...init },
      takeaway: { ...init },
    };

    for (const o of billableOrders) {
      byType[o.orderType].count += 1;
      byType[o.orderType].amount += o.grandTotal;
    }

    const totalCount =
      byType["dine-in"].count + byType.parcel.count + byType.takeaway.count;
    const totalAmount =
      byType["dine-in"].amount + byType.parcel.amount + byType.takeaway.amount;

    const allTabCounts = {
      all: statusFilteredOrders.length,
      "dine-in": statusFilteredOrders.filter((o) => o.orderType === "dine-in").length,
      parcel: statusFilteredOrders.filter((o) => o.orderType === "parcel").length,
      takeaway: statusFilteredOrders.filter((o) => o.orderType === "takeaway").length,
    };

    return {
      byType,
      totalCount,
      totalAmount,
      allTabCounts,
    };
  }, [statusFilteredOrders, tab]);

  // Filter 3: Apply selected Order Type tab (All / Dining / Parcel / Takeaway)
  const filteredOrders = useMemo(() => {
    const list =
      typeFilter === "all"
        ? statusFilteredOrders
        : statusFilteredOrders.filter((o) => o.orderType === typeFilter);
    return [...list].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [statusFilteredOrders, typeFilter]);

  const activePeriodLabel = useMemo(() => {
    if (periodMode === "date") {
      const d = parseLocalDateKey(selectedDate);
      return d
        ? d.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
        : "Date Wise";
    }
    if (periodMode === "week") return `Week: ${weekBounds.label}`;
    if (periodMode === "month") return `Month: ${formatMonthDisplay(selectedMonth)}`;
    if (periodMode === "year") return `Year: ${selectedYear}`;
    if (periodMode === "range") {
      return `${fromDate || "..."} to ${toDate || "..."}`;
    }
    return "All Time";
  }, [
    periodMode,
    selectedDate,
    weekBounds.label,
    selectedMonth,
    selectedYear,
    fromDate,
    toDate,
  ]);

  const handleExportExcel = () => {
    if (statusFilteredOrders.length === 0) {
      toast.warning("No orders found in the current filter to export.");
      return;
    }

    const orderHeaders = [
      "Order ID",
      "Date",
      "Time",
      "Order Type",
      "Table",
      "Items (Tamil)",
      "Items (English)",
      "Qty",
      "Subtotal (INR)",
      "Discount %",
      "Discount (INR)",
      "GST Tax (INR)",
      "Grand Total (INR)",
      "Payment Status",
      "Payment Method",
      "Order Status",
      "Staff",
      "Customer",
      "Mobile",
      "Notes",
    ];

    const mapOrderRows = (list: Order[]) =>
      list.map((o) => [
        o.billNumber,
        formatDate(o.createdAt),
        formatTime(o.createdAt),
        getOrderTypeLabel(o.orderType),
        o.tableNumber || "-",
        o.items.map((i) => `${i.nameTamil} x${i.quantity}`).join(", "),
        o.items.map((i) => `${i.nameEnglish} x${i.quantity}`).join(", "),
        o.items.reduce((s, i) => s + i.quantity, 0),
        o.subtotal,
        o.discountPercent,
        o.discountAmount,
        o.taxAmount,
        o.grandTotal,
        o.paymentStatus.toUpperCase(),
        o.paymentMethod ? o.paymentMethod.toUpperCase() : "PENDING",
        o.status.toUpperCase(),
        o.staffName,
        o.customerName || "-",
        o.customerPhone || "-",
        o.notes || "",
      ]);

    const sortedByType = (t: OrderType) =>
      statusFilteredOrders
        .filter((o) => o.orderType === t)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );

    const sharePct = (amt: number) =>
      channelSummary.totalAmount > 0
        ? `${Math.round((amt / channelSummary.totalAmount) * 100)}%`
        : "0%";

    const summaryRows: Array<Array<string | number>> = [
      ["Restaurant", "Nellai Kari Virundhu (நெல்லை கறிவிருந்து)"],
      ["Filter Period", activePeriodLabel],
      ["Status Filter", tab.toUpperCase()],
      [
        "Selected View",
        typeFilter === "all" ? "All Order Types" : getOrderTypeLabel(typeFilter),
      ],
      ["", ""],
      ["Channel Breakdown", "Orders Count", "Total Amount (INR)", "Share %"],
      [
        "Dining (Dine-In)",
        channelSummary.byType["dine-in"].count,
        channelSummary.byType["dine-in"].amount,
        sharePct(channelSummary.byType["dine-in"].amount),
      ],
      [
        "Parcel",
        channelSummary.byType.parcel.count,
        channelSummary.byType.parcel.amount,
        sharePct(channelSummary.byType.parcel.amount),
      ],
      [
        "Takeaway",
        channelSummary.byType.takeaway.count,
        channelSummary.byType.takeaway.amount,
        sharePct(channelSummary.byType.takeaway.amount),
      ],
      [
        "Total (Excl. Cancelled)",
        channelSummary.totalCount,
        channelSummary.totalAmount,
        "100%",
      ],
    ];

    const sheets = [
      {
        name: "Summary",
        headers: ["Field", "Value", "Amount / Metric", "Notes"],
        rows: summaryRows,
      },
      {
        name:
          typeFilter === "all"
            ? "Filtered Orders"
            : `${getOrderTypeLabel(typeFilter).split(" ")[0]} View`,
        headers: orderHeaders,
        rows: mapOrderRows(filteredOrders),
      },
      {
        name: "Dining Orders",
        headers: orderHeaders,
        rows: mapOrderRows(sortedByType("dine-in")),
      },
      {
        name: "Parcel Orders",
        headers: orderHeaders,
        rows: mapOrderRows(sortedByType("parcel")),
      },
      {
        name: "Takeaway Orders",
        headers: orderHeaders,
        rows: mapOrderRows(sortedByType("takeaway")),
      },
    ];

    const fileSuffix =
      periodMode === "date"
        ? selectedDate
        : periodMode === "week"
        ? `week-${weekBounds.startKey}`
        : periodMode === "month"
        ? selectedMonth
        : periodMode === "year"
        ? selectedYear
        : periodMode === "range"
        ? `${fromDate}-to-${toDate}`
        : "all-time";

    exportToExcel(
      `nellai-kari-virundhu-orders-${typeFilter}-${fileSuffix}.xlsx`,
      sheets
    );
    toast.success("Exported Excel (.xlsx) report with Dining, Parcel & Takeaway sheets!");
  };

  const handleStatusChange = (orderId: string, status: OrderStatus) => {
    const res = updateOrderStatus(orderId, status);
    if (!res.ok) {
      toast.error(res.error || "Permission denied");
      return;
    }
    toast.success(`Order updated to ${status}`);
    if (selectedOrder?.id === orderId) {
      setSelectedOrder((prev) => (prev ? { ...prev, status } : null));
    }
  };

  const handleAddItemToSelected = () => {
    if (!selectedOrder || !addItemId) return;
    if (!canEdit) {
      toast.error("Permission denied: cannot edit orders.");
      return;
    }
    const menuItem = menuItems.find((m) => m.id === addItemId);
    if (!menuItem) return;

    const existingIdx = selectedOrder.items.findIndex(
      (i) => i.menuItemId === menuItem.id
    );
    const updatedItems = [...selectedOrder.items];
    if (existingIdx >= 0) {
      updatedItems[existingIdx] = {
        ...updatedItems[existingIdx],
        quantity: updatedItems[existingIdx].quantity + 1,
      };
    } else {
      updatedItems.push({
        id: `oi_${menuItem.id}_${Date.now()}`,
        menuItemId: menuItem.id,
        itemNumber: menuItem.itemNumber,
        nameTamil: menuItem.nameTamil,
        nameEnglish: menuItem.nameEnglish,
        price: menuItem.price,
        costPrice: menuItem.costPrice,
        quantity: 1,
        vegType: menuItem.vegType,
      });
    }

    const res = createOrUpdateOrder({
      id: selectedOrder.id,
      orderType: selectedOrder.orderType,
      tableId: selectedOrder.tableId,
      items: updatedItems,
      discountPercent: selectedOrder.discountPercent,
      status: selectedOrder.status,
      paymentMethod: selectedOrder.paymentMethod,
      paymentStatus: selectedOrder.paymentStatus === "paid" ? "paid" : "pending",
      customerName: selectedOrder.customerName,
      customerPhone: selectedOrder.customerPhone,
      notes: selectedOrder.notes,
      isHeld: selectedOrder.isHeld,
    });
    if (!res.ok || !res.order) {
      toast.error(res.error || "Failed to add item");
      return;
    }
    setSelectedOrder(res.order);
    setAddItemId("");
    toast.success(`Added ${menuItem.nameTamil} to ${selectedOrder.billNumber}`);
  };

  const handleRemoveItemFromSelected = (itemId: string) => {
    if (!selectedOrder) return;
    if (!canEdit) {
      toast.error("Permission denied: cannot edit orders.");
      return;
    }
    if (selectedOrder.items.length <= 1) {
      toast.error("An order must have at least one item. Cancel the order instead.");
      return;
    }
    const updatedItems = selectedOrder.items.filter((i) => i.id !== itemId);
    const res = createOrUpdateOrder({
      id: selectedOrder.id,
      orderType: selectedOrder.orderType,
      tableId: selectedOrder.tableId,
      items: updatedItems,
      discountPercent: selectedOrder.discountPercent,
      status: selectedOrder.status,
      paymentMethod: selectedOrder.paymentMethod,
      paymentStatus: selectedOrder.paymentStatus === "paid" ? "paid" : "pending",
      customerName: selectedOrder.customerName,
      customerPhone: selectedOrder.customerPhone,
      notes: selectedOrder.notes,
      isHeld: selectedOrder.isHeld,
    });
    if (!res.ok || !res.order) {
      toast.error(res.error || "Failed to remove item");
      return;
    }
    setSelectedOrder(res.order);
    toast.success("Item removed from order.");
  };

  const shareText = (amt: number) =>
    channelSummary.totalAmount > 0
      ? `${Math.round((amt / channelSummary.totalAmount) * 100)}% of total`
      : "0% of total";

  return (
    <AppShell requiredModule="orders">
      <div className="space-y-4">
        {/* Top Header Card: Separate Channel Menus + Status Tabs + Date/Period Filters + Excel Export */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-4">
          {/* Row 1: Order Type Separate Menus + Primary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  {
                    id: "all",
                    label: "All Orders",
                    tamil: "அனைத்து ஆர்டர்கள்",
                    icon: ClipboardList,
                    count: channelSummary.allTabCounts.all,
                  },
                  {
                    id: "dine-in",
                    label: "Dining (Dine-In)",
                    tamil: "உணவருந்தல்",
                    icon: UtensilsCrossed,
                    count: channelSummary.allTabCounts["dine-in"],
                  },
                  {
                    id: "parcel",
                    label: "Parcel",
                    tamil: "பார்சல்",
                    icon: Package,
                    count: channelSummary.allTabCounts.parcel,
                  },
                  {
                    id: "takeaway",
                    label: "Takeaway",
                    tamil: "டேக்அவே",
                    icon: ShoppingBag,
                    count: channelSummary.allTabCounts.takeaway,
                  },
                ] as const
              ).map((menuTab) => {
                const Icon = menuTab.icon;
                const active = typeFilter === menuTab.id;
                return (
                  <button
                    key={menuTab.id}
                    type="button"
                    onClick={() => setTypeFilter(menuTab.id)}
                    className={cn(
                      "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                      active
                        ? "bg-[#780B0B] text-white shadow-sm ring-2 ring-[#E5B928]/60"
                        : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "w-4 h-4",
                        active ? "text-[#E5B928]" : "text-[#780B0B]"
                      )}
                    />
                    <span>{menuTab.label}</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold",
                        active
                          ? "bg-[#E5B928] text-[#3D2118]"
                          : "bg-[#F6EBD5] text-[#780B0B]"
                      )}
                    >
                      {menuTab.count}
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

              {canAdd && can("pos") && (
                <Link
                  href="/erp/pos"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold shadow-xs"
                >
                  <Plus className="w-4 h-4 text-[#E5B928]" />
                  Create Order in POS
                </Link>
              )}
            </div>
          </div>

          {/* Row 2: Period / Date-Wise Filter Bar */}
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
                  onClick={() => setPeriodMode(pm.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer",
                    periodMode === pm.id
                      ? "bg-[#780B0B] text-white"
                      : "bg-[#FFF9EF] border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                  )}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            {/* Dynamic Picker for Selected Period Mode */}
            <div className="flex flex-wrap items-center gap-2">
              {periodMode === "date" && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#780B0B]" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    aria-label="Filter by date"
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                  />
                  {todayKey && selectedDate !== todayKey && (
                    <button
                      type="button"
                      onClick={() => setSelectedDate(todayKey)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F6EBD5] text-[#780B0B] text-[11px] font-bold cursor-pointer"
                    >
                      Today
                    </button>
                  )}
                </div>
              )}

              {periodMode === "week" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setWeekAnchorDate(shiftDateKey(weekAnchorDate || todayKey, -7))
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
                      setWeekAnchorDate(shiftDateKey(weekAnchorDate || todayKey, 7))
                    }
                    title="Next Week"
                    className="p-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] hover:border-[#780B0B] text-[#3D2118] cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="date"
                    value={weekAnchorDate}
                    onChange={(e) => setWeekAnchorDate(e.target.value)}
                    title="Jump to week containing date"
                    className="px-2 py-1 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-[11px] font-medium text-[#3D2118]"
                  />
                  {todayKey && (
                    <button
                      type="button"
                      onClick={() => setWeekAnchorDate(todayKey)}
                      className="px-2.5 py-1 rounded-lg bg-[#F6EBD5] text-[#780B0B] text-[11px] font-bold cursor-pointer"
                    >
                      This Week
                    </button>
                  )}
                </div>
              )}

              {periodMode === "month" && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#780B0B]" />
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    aria-label="Filter by month"
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                  />
                  <span className="text-[11px] font-semibold text-[#780B0B]">
                    {formatMonthDisplay(selectedMonth)}
                  </span>
                </div>
              )}

              {periodMode === "year" && (
                <div className="flex items-center gap-2">
                  <CalendarRange className="w-3.5 h-3.5 text-[#780B0B]" />
                  <select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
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

              {periodMode === "range" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    aria-label="From date"
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                  />
                  <span className="text-xs text-[#8A7468]">to</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    aria-label="To date"
                    className="px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                  />
                </div>
              )}

              {periodMode !== "all" && (
                <button
                  type="button"
                  onClick={() => setPeriodMode("all")}
                  title="Reset period filter"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DECBAE] bg-white hover:border-[#780B0B] text-[11px] font-semibold text-[#8A7468] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Row 3: Status Filter Pills + Search Box */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: `All Status (${statusCounts.all})` },
                  { id: "active", label: `Active (${statusCounts.active})` },
                  { id: "completed", label: `Completed (${statusCounts.completed})` },
                  { id: "cancelled", label: `Cancelled (${statusCounts.cancelled})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    tab === t.id
                      ? "bg-[#3D2118] text-[#FFF9EF] shadow-xs"
                      : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Bill #, Table, Customer, Staff, or Tamil/English item..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil focus:outline-none focus:border-[#780B0B]"
              />
            </div>
          </div>
        </div>

        {/* Separate Order Amount Summary Cards (Total, Dining, Parcel, Takeaway) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          {/* Card 1: All Orders Total */}
          <button
            type="button"
            onClick={() => setTypeFilter("all")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              typeFilter === "all"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-[#FFF9EF] text-[#3D2118] border-[#E5D5BA] hover:border-[#780B0B]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={cn(
                  "text-xs font-bold uppercase tracking-wider",
                  typeFilter === "all" ? "text-[#E5B928]" : "text-[#8A7468]"
                )}
              >
                Total Order Amount
              </span>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  typeFilter === "all"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#780B0B]/10 text-[#780B0B]"
                )}
              >
                <ClipboardList className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(channelSummary.totalAmount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                typeFilter === "all" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{channelSummary.totalCount} orders</span>
              <span className="truncate max-w-[140px]">{activePeriodLabel}</span>
            </div>
          </button>

          {/* Card 2: Dining (Dine-In) Amount */}
          <button
            type="button"
            onClick={() => setTypeFilter("dine-in")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              typeFilter === "dine-in"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#780B0B]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span
                  className={cn(
                    "text-xs font-bold uppercase tracking-wider block",
                    typeFilter === "dine-in" ? "text-[#E5B928]" : "text-[#780B0B]"
                  )}
                >
                  Dining Amount
                </span>
                <span
                  className={cn(
                    "text-[10px] font-tamil",
                    typeFilter === "dine-in" ? "text-[#F6EBD5]/80" : "text-[#8A7468]"
                  )}
                >
                  உணவருந்தல் (Dine-In)
                </span>
              </div>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  typeFilter === "dine-in"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#780B0B]/10 text-[#780B0B]"
                )}
              >
                <UtensilsCrossed className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(channelSummary.byType["dine-in"].amount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                typeFilter === "dine-in" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{channelSummary.byType["dine-in"].count} dining orders</span>
              <span>{shareText(channelSummary.byType["dine-in"].amount)}</span>
            </div>
          </button>

          {/* Card 3: Parcel Amount */}
          <button
            type="button"
            onClick={() => setTypeFilter("parcel")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              typeFilter === "parcel"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#D58A20]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span
                  className={cn(
                    "text-xs font-bold uppercase tracking-wider block",
                    typeFilter === "parcel" ? "text-[#E5B928]" : "text-[#9A5F0D]"
                  )}
                >
                  Parcel Amount
                </span>
                <span
                  className={cn(
                    "text-[10px] font-tamil",
                    typeFilter === "parcel" ? "text-[#F6EBD5]/80" : "text-[#8A7468]"
                  )}
                >
                  பார்சல் ஆர்டர்கள்
                </span>
              </div>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  typeFilter === "parcel"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#D58A20]/15 text-[#9A5F0D]"
                )}
              >
                <Package className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(channelSummary.byType.parcel.amount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                typeFilter === "parcel" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{channelSummary.byType.parcel.count} parcel orders</span>
              <span>{shareText(channelSummary.byType.parcel.amount)}</span>
            </div>
          </button>

          {/* Card 4: Takeaway Amount */}
          <button
            type="button"
            onClick={() => setTypeFilter("takeaway")}
            className={cn(
              "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
              typeFilter === "takeaway"
                ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                : "bg-white text-[#3D2118] border-[#E5D5BA] hover:border-[#24834A]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <span
                  className={cn(
                    "text-xs font-bold uppercase tracking-wider block",
                    typeFilter === "takeaway" ? "text-[#E5B928]" : "text-[#24834A]"
                  )}
                >
                  Takeaway Amount
                </span>
                <span
                  className={cn(
                    "text-[10px] font-tamil",
                    typeFilter === "takeaway" ? "text-[#F6EBD5]/80" : "text-[#8A7468]"
                  )}
                >
                  டேக்அவே ஆர்டர்கள்
                </span>
              </div>
              <span
                className={cn(
                  "w-8 h-8 rounded-xl flex items-center justify-center",
                  typeFilter === "takeaway"
                    ? "bg-white/15 text-[#E5B928]"
                    : "bg-[#24834A]/15 text-[#24834A]"
                )}
              >
                <ShoppingBag className="w-4 h-4" />
              </span>
            </div>
            <p className="text-2xl font-extrabold mt-2">
              {formatCurrency(channelSummary.byType.takeaway.amount, cur)}
            </p>
            <div
              className={cn(
                "flex items-center justify-between text-[11px] mt-1.5",
                typeFilter === "takeaway" ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
              )}
            >
              <span>{channelSummary.byType.takeaway.count} takeaway orders</span>
              <span>{shareText(channelSummary.byType.takeaway.amount)}</span>
            </div>
          </button>
        </div>

        {/* Orders Table */}
        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No orders match this filter"
            description="Try switching between Dining, Parcel, Takeaway, Status tabs, or adjusting the Date/Week/Month/Year filter."
          />
        ) : (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="px-4 py-2.5 bg-white border-b border-[#EFE3CE] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-[#3D2118]">
                <span>
                  Showing {filteredOrders.length}{" "}
                  {typeFilter === "all"
                    ? "orders"
                    : `${getOrderTypeLabel(typeFilter)} orders`}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#F6EBD5] text-[#780B0B] text-[10px]">
                  {activePeriodLabel}
                </span>
              </div>
              <span className="font-bold text-[#780B0B]">
                View Total:{" "}
                {formatCurrency(
                  filteredOrders
                    .filter((o) => tab === "cancelled" || o.status !== "cancelled")
                    .reduce((s, o) => s + o.grandTotal, 0),
                  cur
                )}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                    <th className="py-3 px-4">Order ID</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Channel / Table</th>
                    <th className="py-3 px-4">Items (Tamil)</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Staff</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3CE] text-xs">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-white/70 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[#780B0B] whitespace-nowrap">
                        {ord.billNumber}
                        {ord.isHeld && (
                          <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded bg-[#D58A20]/20 text-[#9A5F0D]">
                            HELD
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#8A7468] whitespace-nowrap">
                        <div className="text-[#3D2118] font-medium">
                          {formatDate(ord.createdAt)}
                        </div>
                        <div className="text-[11px]">{formatTime(ord.createdAt)}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold",
                            ord.orderType === "dine-in"
                              ? "bg-[#780B0B]/10 text-[#780B0B]"
                              : ord.orderType === "parcel"
                              ? "bg-[#D58A20]/15 text-[#9A5F0D]"
                              : "bg-[#24834A]/15 text-[#24834A]"
                          )}
                        >
                          {ord.orderType === "dine-in"
                            ? "Dining"
                            : ord.orderType === "parcel"
                            ? "Parcel"
                            : "Takeaway"}
                        </span>
                        {ord.tableNumber && (
                          <span className="block text-[11px] text-[#780B0B] font-bold mt-0.5">
                            {ord.tableNumber}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="font-tamil text-[#3D2118] font-medium truncate">
                          {ord.items
                            .map((i) => `${i.nameTamil} ×${i.quantity}`)
                            .join(", ")}
                        </p>
                        <p className="text-[11px] text-[#8A7468]">
                          {ord.items.reduce((s, i) => s + i.quantity, 0)} items
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-[#3D2118] whitespace-nowrap">
                        {formatCurrency(ord.grandTotal, cur)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[11px] font-bold uppercase",
                            ord.paymentStatus === "paid"
                              ? "bg-[#24834A]/15 text-[#24834A]"
                              : "bg-[#D58A20]/15 text-[#9A5F0D]"
                          )}
                        >
                          {ord.paymentStatus}
                          {ord.paymentMethod ? ` (${ord.paymentMethod})` : ""}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {canEdit && ord.status !== "cancelled" ? (
                          <select
                            value={ord.status}
                            onChange={(e) =>
                              handleStatusChange(ord.id, e.target.value as OrderStatus)
                            }
                            className="px-2 py-1 rounded-lg bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                          >
                            {STATUS_FLOW.map((st) => (
                              <option key={st} value={st}>
                                {st.charAt(0).toUpperCase() + st.slice(1)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <OrderStatusBadge status={ord.status} />
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#8A7468] whitespace-nowrap">
                        {ord.staffName}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            title="View & Edit Order"
                            className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] text-[#3D2118] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {can("pos") && (
                            <Link
                              href={`/erp/pos?orderId=${ord.id}`}
                              title="Open in POS"
                              className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] text-[#780B0B]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </Link>
                          )}
                          {ord.paymentStatus !== "paid" &&
                            ord.status !== "cancelled" &&
                            canEdit && (
                              <button
                                type="button"
                                onClick={() => setSettleOrder(ord)}
                                title="Complete Payment"
                                className="p-1.5 rounded-lg bg-[#24834A]/15 text-[#24834A] hover:bg-[#24834A]/25 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(ord)}
                            title="Print Receipt"
                            className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] text-[#3D2118] cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          {ord.status !== "cancelled" &&
                            ord.status !== "completed" &&
                            canEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  const res = cancelOrder(ord.id, "Cancelled from Orders");
                                  if (res.ok) toast.warning(`Order ${ord.billNumber} cancelled`);
                                  else toast.error(res.error || "Permission denied");
                                }}
                                title="Cancel Order"
                                className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] hover:bg-[#D43B36]/20 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                              </button>
                            )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ord)}
                              title="Delete Order"
                              className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] hover:bg-[#D43B36]/20 cursor-pointer"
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

      {/* View / Edit Order Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.billNumber}` : "Order"}
        subtitle={
          selectedOrder
            ? `${getOrderTypeLabel(selectedOrder.orderType)} ${
                selectedOrder.tableNumber ? `• ${selectedOrder.tableNumber}` : ""
              } • ${selectedOrder.staffName}`
            : ""
        }
        maxWidth="lg"
      >
        {selectedOrder && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#EFE3CE]">
              <div className="flex items-center gap-2">
                <OrderStatusBadge status={selectedOrder.status} />
                <span className="text-xs text-[#8A7468]">
                  {formatDate(selectedOrder.createdAt)} {formatTime(selectedOrder.createdAt)}
                </span>
              </div>
              <span className="text-base font-bold text-[#780B0B]">
                {formatCurrency(selectedOrder.grandTotal, cur)}
              </span>
            </div>

            {canEdit &&
              selectedOrder.status !== "cancelled" &&
              selectedOrder.status !== "completed" && (
                <div className="flex items-center gap-2">
                  <select
                    value={addItemId}
                    onChange={(e) => setAddItemId(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil"
                  >
                    <option value="">-- Add item to this order --</option>
                    {menuItems
                      .filter((m) => m.enabled && m.available)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          #{m.itemNumber} • {m.nameTamil} ({m.nameEnglish}) — {formatCurrency(m.price, cur)}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleAddItemToSelected}
                    className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
                  >
                    + Add Item
                  </button>
                </div>
              )}

            <div className="divide-y divide-[#EFE3CE] rounded-xl bg-white border border-[#EFE3CE]">
              {selectedOrder.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between px-4 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#3D2118] font-tamil">
                      {item.itemNumber ? `#${item.itemNumber} ` : ""}
                      {item.nameTamil} × {item.quantity}
                    </p>
                    <p className="text-[11px] text-[#8A7468]">
                      {item.nameEnglish} • {formatCurrency(item.price, cur)} each
                    </p>
                    {item.notes && (
                      <p className="text-[11px] text-[#D58A20]">Note: {item.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[#3D2118]">
                      {formatCurrency(item.price * item.quantity, cur)}
                    </span>
                    {canEdit &&
                      selectedOrder.status !== "cancelled" &&
                      selectedOrder.status !== "completed" && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItemFromSelected(item.id)}
                          className="p-1 rounded text-[#D43B36] hover:bg-[#D43B36]/10"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReceiptOrder(selectedOrder)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DECBAE] bg-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Settle Payment Modal */}
      <Modal
        open={Boolean(settleOrder)}
        onClose={() => setSettleOrder(null)}
        title={`Settle Payment • ${settleOrder?.billNumber || ""}`}
        maxWidth="sm"
      >
        {settleOrder && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white border border-[#EFE3CE] text-center">
              <p className="text-xs text-[#8A7468]">Amount Due</p>
              <p className="text-2xl font-bold text-[#780B0B]">
                {formatCurrency(settleOrder.grandTotal, cur)}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["cash", "upi", "card"] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPayMethod(pm)}
                  className={cn(
                    "py-2.5 rounded-xl border text-xs font-bold uppercase cursor-pointer",
                    payMethod === pm
                      ? "bg-[#780B0B] text-white border-[#780B0B]"
                      : "bg-white text-[#3D2118] border-[#DECBAE]"
                  )}
                >
                  {pm}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettleOrder(null)}
                className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = completeOrderPayment(settleOrder.id, payMethod);
                  if (!res.ok) {
                    toast.error(res.error || "Permission denied");
                    return;
                  }
                  const updated = {
                    ...settleOrder,
                    paymentMethod: payMethod,
                    paymentStatus: "paid" as const,
                    status: "completed" as const,
                  };
                  setSettleOrder(null);
                  setReceiptOrder(updated);
                  toast.success(`Payment settled for ${settleOrder.billNumber}`);
                }}
                className="px-4 py-2 rounded-xl bg-[#24834A] text-white text-xs font-bold cursor-pointer"
              >
                Mark Paid &amp; Print
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ReceiptModal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        settings={settings}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteOrder(deleteTarget.id);
          if (res.ok) toast.success(`Deleted ${deleteTarget.billNumber}`);
          else toast.error(res.error || "Permission denied");
        }}
        title="Delete Order Record?"
        message={`Permanently delete order ${deleteTarget?.billNumber}? This cannot be undone.`}
        confirmLabel="Delete Order"
      />
    </AppShell>
  );
}
