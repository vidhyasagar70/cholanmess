"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  ExternalLink,
  Eye,
  FileSpreadsheet,
  Globe,
  LayoutDashboard,
  MapPin,
  Phone,
  Printer,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Truck,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { cn, formatCurrency, formatDate, formatTime } from "@/lib/utils";
import { exportToExcel } from "@/lib/utils/excel";
import {
  getInitialPeriodValues,
  getPeriodFileSuffix,
  getPeriodLabel,
  matchesPeriodFilter,
  type PeriodFilterValues,
} from "@/lib/utils/period-filter";
import { PeriodFilterBar } from "@/components/erp/period-filter-bar";
import { OrderStatusBadge, VegIndicator } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { ReceiptModal } from "@/components/pos/receipt-modal";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  CustomerOrderType,
  Order,
  OrderStatus,
  PaymentMethod,
} from "@/types";
import { toast } from "sonner";

type OnlineSubTab = "dashboard" | "orders" | "stock" | "reports";
type ChannelFilter = "all" | CustomerOrderType;
type StatusTab = "all" | "active" | "completed" | "cancelled";
type StockAvailabilityFilter = "all" | "in_stock" | "out_of_stock";

const STATUS_FLOW: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "ready",
  "served",
  "completed",
];

const PIE_COLORS = ["#780B0B", "#E5B928", "#24834A", "#D58A20"];

interface UnifiedOnlineOrder {
  order: Order;
  channel: CustomerOrderType;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  instructions?: string;
}

function getChannelLabel(ch: CustomerOrderType): string {
  if (ch === "delivery") return "Home Delivery";
  if (ch === "takeaway") return "Takeaway";
  return "Online Dine-in";
}

function inferChannelFromOrder(ord: Order): CustomerOrderType {
  const n = (ord.notes || "").toUpperCase();
  if (n.includes("DELIVERY")) return "delivery";
  if (n.includes("TAKEAWAY") || ord.orderType === "takeaway") return "takeaway";
  if (n.includes("DINE-IN") || ord.orderType === "dine-in") return "dine-in";
  return "delivery";
}

function inferAddressFromNotes(notes?: string): string | undefined {
  if (!notes) return undefined;
  const addrMatch = notes.match(/Addr:\s*([^|]+)/i);
  return addrMatch ? addrMatch[1].trim() : undefined;
}

function inferInstructionFromNotes(notes?: string): string | undefined {
  if (!notes) return undefined;
  const noteMatch = notes.match(/Note:\s*([^|]+)/i);
  return noteMatch ? noteMatch[1].trim() : undefined;
}

export default function OnlineOrdersPanelPage() {
  const orders = useErpStore((s) => s.orders);
  const demoCustomerOrders = useErpStore((s) => s.demoCustomerOrders);
  const menuItems = useErpStore((s) => s.menuItems);
  const categories = useErpStore((s) => s.categories);
  const settings = useErpStore((s) => s.settings);
  const updateOrderStatus = useErpStore((s) => s.updateOrderStatus);
  const completeOrderPayment = useErpStore((s) => s.completeOrderPayment);
  const cancelOrder = useErpStore((s) => s.cancelOrder);
  const setMenuItemAvailability = useErpStore((s) => s.setMenuItemAvailability);
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";
  const canManageOnline = can("online_orders") || can("orders");
  const canToggleStock = can("online_orders") || can("menu");

  const [subTab, setSubTab] = useState<OnlineSubTab>("dashboard");
  const [search, setSearch] = useState("");
  const [channelFilter, setChannelFilter] = useState<ChannelFilter>("all");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [reportPayFilter, setReportPayFilter] = useState<
    "all" | "paid" | "pending"
  >("all");

  // Stock Management filters
  const [stockSearch, setStockSearch] = useState("");
  const [stockCatFilter, setStockCatFilter] = useState("all");
  const [stockAvailFilter, setStockAvailFilter] =
    useState<StockAvailabilityFilter>("all");

  // Shared Period Filter for Order Details & Reports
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

  // Modals
  const [detailTarget, setDetailTarget] = useState<UnifiedOnlineOrder | null>(
    null
  );
  const [settleTarget, setSettleTarget] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("upi");
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  // Merge live ERP customer_web orders + customer checkout records
  const onlineOrders = useMemo<UnifiedOnlineOrder[]>(() => {
    const demoByErpId = new Map(
      demoCustomerOrders
        .filter((d) => d.linkedErpOrderId)
        .map((d) => [d.linkedErpOrderId as string, d])
    );

    return orders
      .filter((o) => o.staffId === "customer_web")
      .map((ord) => {
        const meta = demoByErpId.get(ord.id);
        return {
          order: ord,
          channel: meta?.orderType || inferChannelFromOrder(ord),
          customerName: meta?.customerName || ord.customerName || "Online Customer",
          customerPhone: meta?.customerPhone || ord.customerPhone || "-",
          deliveryAddress:
            meta?.deliveryAddress || inferAddressFromNotes(ord.notes),
          instructions: meta?.instructions || inferInstructionFromNotes(ord.notes),
        };
      })
      .sort(
        (a, b) =>
          new Date(b.order.createdAt).getTime() -
          new Date(a.order.createdAt).getTime()
      );
  }, [orders, demoCustomerOrders]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    if (periodFilter.selectedYear) years.add(periodFilter.selectedYear);
    for (const u of onlineOrders) {
      const d = new Date(u.order.createdAt);
      if (!Number.isNaN(d.getTime())) years.add(String(d.getFullYear()));
    }
    return Array.from(years).sort((a, b) => Number(b) - Number(a));
  }, [onlineOrders, periodFilter.selectedYear]);

  const periodLabel = useMemo(
    () => getPeriodLabel(periodFilter),
    [periodFilter]
  );

  // Food Stock summary & filtering
  const enabledMenuItems = useMemo(
    () =>
      [...menuItems]
        .filter((m) => m.enabled)
        .sort((a, b) => a.itemNumber - b.itemNumber),
    [menuItems]
  );

  const sortedCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.enabled)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  const stockCounts = useMemo(() => {
    const inStock = enabledMenuItems.filter((m) => m.available).length;
    const outOfStock = enabledMenuItems.length - inStock;
    return {
      total: enabledMenuItems.length,
      inStock,
      outOfStock,
    };
  }, [enabledMenuItems]);

  const filteredStockItems = useMemo(() => {
    const q = stockSearch.trim().toLowerCase();
    return enabledMenuItems.filter((m) => {
      if (stockCatFilter !== "all" && m.categoryId !== stockCatFilter) {
        return false;
      }
      if (stockAvailFilter === "in_stock" && !m.available) return false;
      if (stockAvailFilter === "out_of_stock" && m.available) return false;
      if (q) {
        const hit =
          String(m.itemNumber).includes(q) ||
          m.nameTamil.toLowerCase().includes(q) ||
          m.nameEnglish.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [enabledMenuItems, stockCatFilter, stockAvailFilter, stockSearch]);

  // Dashboard Metrics (Overall live online orders)
  const dashboardStats = useMemo(() => {
    const nonCancelled = onlineOrders.filter(
      (u) => u.order.status !== "cancelled"
    );
    const activeQueue = onlineOrders.filter(
      (u) => !["completed", "cancelled"].includes(u.order.status)
    );
    const byChannel: Record<CustomerOrderType, { count: number; amount: number }> = {
      delivery: { count: 0, amount: 0 },
      takeaway: { count: 0, amount: 0 },
      "dine-in": { count: 0, amount: 0 },
    };
    const payMap = { UPI: 0, Cash: 0, Card: 0 };

    for (const u of nonCancelled) {
      byChannel[u.channel].count += 1;
      byChannel[u.channel].amount += u.order.grandTotal;
      if (u.order.paymentMethod === "upi") payMap.UPI += u.order.grandTotal;
      else if (u.order.paymentMethod === "card") payMap.Card += u.order.grandTotal;
      else payMap.Cash += u.order.grandTotal;
    }

    const totalRevenue =
      byChannel.delivery.amount +
      byChannel.takeaway.amount +
      byChannel["dine-in"].amount;

    const channelChartData = [
      {
        channel: "Delivery",
        amount: byChannel.delivery.amount,
        orders: byChannel.delivery.count,
      },
      {
        channel: "Takeaway",
        amount: byChannel.takeaway.amount,
        orders: byChannel.takeaway.count,
      },
      {
        channel: "Dine-In",
        amount: byChannel["dine-in"].amount,
        orders: byChannel["dine-in"].count,
      },
    ];

    const paymentPieData = Object.entries(payMap)
      .map(([name, value]) => ({ name, value }))
      .filter((x) => x.value > 0);

    const dishMap = new Map<
      string,
      { nameTamil: string; nameEnglish: string; qty: number; revenue: number }
    >();
    for (const u of nonCancelled) {
      for (const item of u.order.items) {
        const curr = dishMap.get(item.menuItemId) || {
          nameTamil: item.nameTamil,
          nameEnglish: item.nameEnglish,
          qty: 0,
          revenue: 0,
        };
        dishMap.set(item.menuItemId, {
          ...curr,
          qty: curr.qty + item.quantity,
          revenue: curr.revenue + item.price * item.quantity,
        });
      }
    }
    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);

    return {
      totalCount: nonCancelled.length,
      totalRevenue,
      activeQueue,
      byChannel,
      channelChartData,
      paymentPieData,
      topDishes,
    };
  }, [onlineOrders]);

  // Period + Search filtered online orders (used by Order Details & Reports tabs)
  const periodSearchOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return onlineOrders.filter((u) => {
      if (!matchesPeriodFilter(u.order.createdAt, periodFilter)) return false;
      if (q) {
        const hit =
          u.order.billNumber.toLowerCase().includes(q) ||
          u.customerName.toLowerCase().includes(q) ||
          u.customerPhone.toLowerCase().includes(q) ||
          (u.deliveryAddress || "").toLowerCase().includes(q) ||
          u.order.items.some(
            (i) =>
              i.nameTamil.toLowerCase().includes(q) ||
              i.nameEnglish.toLowerCase().includes(q)
          );
        if (!hit) return false;
      }
      return true;
    });
  }, [onlineOrders, periodFilter, search]);

  const statusFilteredOnline = useMemo(() => {
    return periodSearchOrders.filter((u) => {
      if (statusTab === "active") {
        return !["completed", "cancelled"].includes(u.order.status);
      }
      if (statusTab === "completed") return u.order.status === "completed";
      if (statusTab === "cancelled") return u.order.status === "cancelled";
      return true;
    });
  }, [periodSearchOrders, statusTab]);

  const channelSummary = useMemo(() => {
    const billable =
      statusTab === "cancelled"
        ? statusFilteredOnline
        : statusFilteredOnline.filter((u) => u.order.status !== "cancelled");

    const byChannel: Record<CustomerOrderType, { count: number; amount: number }> = {
      delivery: { count: 0, amount: 0 },
      takeaway: { count: 0, amount: 0 },
      "dine-in": { count: 0, amount: 0 },
    };

    for (const u of billable) {
      byChannel[u.channel].count += 1;
      byChannel[u.channel].amount += u.order.grandTotal;
    }

    const totalCount =
      byChannel.delivery.count +
      byChannel.takeaway.count +
      byChannel["dine-in"].count;
    const totalAmount =
      byChannel.delivery.amount +
      byChannel.takeaway.amount +
      byChannel["dine-in"].amount;

    const countsAll = {
      all: statusFilteredOnline.length,
      delivery: statusFilteredOnline.filter((u) => u.channel === "delivery").length,
      takeaway: statusFilteredOnline.filter((u) => u.channel === "takeaway").length,
      "dine-in": statusFilteredOnline.filter((u) => u.channel === "dine-in").length,
    };

    return {
      byChannel,
      totalCount,
      totalAmount,
      countsAll,
    };
  }, [statusFilteredOnline, statusTab]);

  const filteredOnlineOrders = useMemo(() => {
    if (channelFilter === "all") return statusFilteredOnline;
    return statusFilteredOnline.filter((u) => u.channel === channelFilter);
  }, [statusFilteredOnline, channelFilter]);

  // Reports Tab Aggregates
  const reportData = useMemo(() => {
    const base = filteredOnlineOrders.filter((u) => {
      if (u.order.status === "cancelled") return false;
      if (reportPayFilter === "paid") return u.order.paymentStatus === "paid";
      if (reportPayFilter === "pending") return u.order.paymentStatus !== "paid";
      return true;
    });

    const grossSales = base.reduce((s, u) => s + u.order.grandTotal, 0);
    const paidRevenue = base
      .filter((u) => u.order.paymentStatus === "paid")
      .reduce((s, u) => s + u.order.grandTotal, 0);
    const pendingAmount = base
      .filter((u) => u.order.paymentStatus !== "paid")
      .reduce((s, u) => s + u.order.grandTotal, 0);
    const avgOrder = base.length > 0 ? Math.round(grossSales / base.length) : 0;

    const itemMap = new Map<
      string,
      {
        itemNumber: number;
        nameTamil: string;
        nameEnglish: string;
        qty: number;
        ordersCount: number;
        revenue: number;
      }
    >();

    for (const u of base) {
      const seenInOrder = new Set<string>();
      for (const item of u.order.items) {
        const curr = itemMap.get(item.menuItemId) || {
          itemNumber: item.itemNumber,
          nameTamil: item.nameTamil,
          nameEnglish: item.nameEnglish,
          qty: 0,
          ordersCount: 0,
          revenue: 0,
        };
        const incOrder = seenInOrder.has(item.menuItemId) ? 0 : 1;
        seenInOrder.add(item.menuItemId);
        itemMap.set(item.menuItemId, {
          ...curr,
          qty: curr.qty + item.quantity,
          ordersCount: curr.ordersCount + incOrder,
          revenue: curr.revenue + item.price * item.quantity,
        });
      }
    }

    const itemSales = Array.from(itemMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    );

    return {
      orders: base,
      grossSales,
      paidRevenue,
      pendingAmount,
      avgOrder,
      itemSales,
    };
  }, [filteredOnlineOrders, reportPayFilter]);

  const handleToggleStock = (itemId: string, nextAvailable: boolean, nameTamil: string) => {
    const res = setMenuItemAvailability(itemId, nextAvailable);
    if (!res.ok) {
      toast.error(res.error || "Permission denied");
      return;
    }
    if (nextAvailable) {
      toast.success(`${nameTamil} marked IN STOCK on Customer Website`);
    } else {
      toast.warning(`${nameTamil} marked OUT OF STOCK — hidden from Customer Cart`);
    }
  };

  const handleStatusChange = (orderId: string, status: OrderStatus) => {
    const res = updateOrderStatus(orderId, status);
    if (!res.ok) {
      toast.error(res.error || "Permission denied");
      return;
    }
    toast.success(`Online order updated to ${status}`);
    if (detailTarget?.order.id === orderId) {
      setDetailTarget((prev) =>
        prev ? { ...prev, order: { ...prev.order, status } } : null
      );
    }
  };

  const handleExportOnlineOrdersExcel = (mode: "orders" | "reports") => {
    const targetList =
      mode === "reports" ? reportData.orders : filteredOnlineOrders;
    if (targetList.length === 0) {
      toast.warning("No online orders match the current filter to export.");
      return;
    }

    const headers = [
      "Order ID",
      "Date",
      "Time",
      "Online Channel",
      "Customer Name",
      "Mobile",
      "Delivery Address",
      "Instructions",
      "Items (Tamil)",
      "Qty",
      "Subtotal (INR)",
      "GST Tax (INR)",
      "Grand Total (INR)",
      "Payment Status",
      "Payment Method",
      "Order Status",
    ];

    const mapRows = (list: UnifiedOnlineOrder[]) =>
      list.map((u) => [
        u.order.billNumber,
        formatDate(u.order.createdAt),
        formatTime(u.order.createdAt),
        getChannelLabel(u.channel),
        u.customerName,
        u.customerPhone,
        u.deliveryAddress || "-",
        u.instructions || "",
        u.order.items.map((i) => `${i.nameTamil} x${i.quantity}`).join(", "),
        u.order.items.reduce((s, i) => s + i.quantity, 0),
        u.order.subtotal,
        u.order.taxAmount,
        u.order.grandTotal,
        u.order.paymentStatus.toUpperCase(),
        u.order.paymentMethod ? u.order.paymentMethod.toUpperCase() : "PENDING",
        u.order.status.toUpperCase(),
      ]);

    const sharePct = (amt: number) =>
      channelSummary.totalAmount > 0
        ? `${Math.round((amt / channelSummary.totalAmount) * 100)}%`
        : "0%";

    const sheets = [
      {
        name: "Summary",
        headers: ["Metric / Channel", "Value / Orders", "Amount (INR)", "Share %"],
        rows: [
          ["Restaurant", "Nellai Kari Virundhu (நெல்லை கறிவிருந்து)", "", ""],
          ["Period Filter", periodLabel, "", ""],
          ["Channel Filter", channelFilter.toUpperCase(), "", ""],
          ["", "", "", ""],
          [
            "Home Delivery",
            channelSummary.byChannel.delivery.count,
            channelSummary.byChannel.delivery.amount,
            sharePct(channelSummary.byChannel.delivery.amount),
          ],
          [
            "Takeaway",
            channelSummary.byChannel.takeaway.count,
            channelSummary.byChannel.takeaway.amount,
            sharePct(channelSummary.byChannel.takeaway.amount),
          ],
          [
            "Online Dine-in",
            channelSummary.byChannel["dine-in"].count,
            channelSummary.byChannel["dine-in"].amount,
            sharePct(channelSummary.byChannel["dine-in"].amount),
          ],
          [
            "Total Online Orders",
            channelSummary.totalCount,
            channelSummary.totalAmount,
            "100%",
          ],
        ],
      },
      {
        name: "Online Orders",
        headers,
        rows: mapRows(targetList),
      },
      {
        name: "Item Wise Sales",
        headers: [
          "Item #",
          "Tamil Name",
          "English Name",
          "Qty Sold",
          "Orders Count",
          "Revenue (INR)",
        ],
        rows: reportData.itemSales.map((it) => [
          it.itemNumber,
          it.nameTamil,
          it.nameEnglish,
          it.qty,
          it.ordersCount,
          it.revenue,
        ]),
      },
      {
        name: "Out of Stock Items",
        headers: ["Item #", "Tamil Name", "English Name", "Price (INR)", "Status"],
        rows: enabledMenuItems
          .filter((m) => !m.available)
          .map((m) => [
            m.itemNumber,
            m.nameTamil,
            m.nameEnglish,
            m.price,
            "OUT OF STOCK",
          ]),
      },
    ];

    exportToExcel(
      `nellai-kari-virundhu-online-${mode}-${getPeriodFileSuffix(periodFilter)}.xlsx`,
      sheets
    );
    toast.success("Exported Online Orders Excel (.xlsx) workbook!");
  };

  const handleExportStockExcel = () => {
    if (filteredStockItems.length === 0) {
      toast.warning("No menu items match the current stock filter.");
      return;
    }
    const catMap = new Map(categories.map((c) => [c.id, c.nameTamil]));
    exportToExcel("nellai-kari-virundhu-online-menu-stock.xlsx", [
      {
        name: "Menu Stock Status",
        headers: [
          "Item #",
          "Tamil Name",
          "English Name",
          "Category",
          "Price (INR)",
          "Customer Availability",
        ],
        rows: filteredStockItems.map((m) => [
          m.itemNumber,
          m.nameTamil,
          m.nameEnglish,
          catMap.get(m.categoryId) || "",
          m.price,
          m.available ? "IN STOCK" : "OUT OF STOCK",
        ]),
      },
    ]);
    toast.success("Exported Online Menu Stock Excel (.xlsx)!");
  };

  const shareText = (amt: number, total: number) =>
    total > 0 ? `${Math.round((amt / total) * 100)}% of total` : "0% of total";

  return (
    <AppShell
      requiredModule="online_orders"
      pageTitle="Online Orders Panel"
      pageSubtitle="Customer Web Orders, Live Stock Availability & Reports"
    >
      <div className="space-y-4">
        {/* Top Sub-Panel Navigation Bar */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                {
                  id: "dashboard",
                  label: "Dashboard",
                  icon: LayoutDashboard,
                },
                {
                  id: "orders",
                  label: `Order Details (${onlineOrders.length})`,
                  icon: ClipboardList,
                },
                {
                  id: "stock",
                  label: `Food Stock (${stockCounts.outOfStock} Out)`,
                  icon: SlidersHorizontal,
                },
                {
                  id: "reports",
                  label: "Reports & Excel",
                  icon: BarChart3,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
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
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <Link
            href="/customer/menu"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] hover:border-[#780B0B] text-xs font-bold text-[#780B0B]"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Open Customer Menu</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        {/* ==================== SUB-TAB 1: DASHBOARD ==================== */}
        {subTab === "dashboard" && (
          <div className="space-y-5">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="rounded-2xl bg-gradient-to-br from-[#780B0B] to-[#580707] text-white p-4 shadow-md border border-[#E5B928]/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#E5B928]">
                    Total Online Revenue
                  </span>
                  <Globe className="w-5 h-5 text-[#E5B928]" />
                </div>
                <p className="text-2xl font-extrabold mt-2">
                  {formatCurrency(dashboardStats.totalRevenue, cur)}
                </p>
                <p className="text-[11px] text-[#F6EBD5]/85 mt-1">
                  {dashboardStats.totalCount} total web orders
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#780B0B]">
                    Home Delivery
                  </span>
                  <Truck className="w-5 h-5 text-[#780B0B]" />
                </div>
                <p className="text-2xl font-extrabold text-[#3D2118] mt-2">
                  {formatCurrency(dashboardStats.byChannel.delivery.amount, cur)}
                </p>
                <p className="text-[11px] text-[#8A7468] mt-1">
                  {dashboardStats.byChannel.delivery.count} orders •{" "}
                  {shareText(
                    dashboardStats.byChannel.delivery.amount,
                    dashboardStats.totalRevenue
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#24834A]">
                    Pickup &amp; Online Dine-In
                  </span>
                  <Store className="w-5 h-5 text-[#24834A]" />
                </div>
                <p className="text-2xl font-extrabold text-[#3D2118] mt-2">
                  {formatCurrency(
                    dashboardStats.byChannel.takeaway.amount +
                      dashboardStats.byChannel["dine-in"].amount,
                    cur
                  )}
                </p>
                <p className="text-[11px] text-[#8A7468] mt-1">
                  {dashboardStats.byChannel.takeaway.count} takeaway •{" "}
                  {dashboardStats.byChannel["dine-in"].count} dine-in
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSubTab("stock")}
                className="text-left rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] hover:border-[#D43B36] p-4 shadow-sm cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#D43B36]">
                    Pending &amp; Stock Alerts
                  </span>
                  <Ban className="w-5 h-5 text-[#D43B36]" />
                </div>
                <p className="text-2xl font-extrabold text-[#3D2118] mt-2">
                  {dashboardStats.activeQueue.length} Active Orders
                </p>
                <p className="text-[11px] font-semibold text-[#D43B36] mt-1">
                  {stockCounts.outOfStock} dish(es) Out of Stock → Manage
                </p>
              </button>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#3D2118]">
                  Online Revenue by Channel
                </h2>
                <p className="text-xs text-[#8A7468] mb-3">
                  Home Delivery vs Takeaway Pickup vs Online Dine-in
                </p>
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dashboardStats.channelChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#EFE3CE" />
                      <XAxis dataKey="channel" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(val) =>
                          formatCurrency(Number(val) || 0, cur)
                        }
                      />
                      <Bar
                        dataKey="amount"
                        name="Revenue"
                        fill="#780B0B"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#3D2118]">
                    Online Payment Mix
                  </h2>
                  <p className="text-xs text-[#8A7468] mb-2">
                    UPI vs Cash on Delivery / Pickup vs Card
                  </p>
                </div>
                {dashboardStats.paymentPieData.length === 0 ? (
                  <p className="text-xs text-[#8A7468] py-12 text-center">
                    No online payments recorded yet.
                  </p>
                ) : (
                  <>
                    <div className="h-44">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={dashboardStats.paymentPieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={38}
                            outerRadius={66}
                            paddingAngle={3}
                          >
                            {dashboardStats.paymentPieData.map((_, idx) => (
                              <Cell
                                key={idx}
                                fill={PIE_COLORS[idx % PIE_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val) =>
                              formatCurrency(Number(val) || 0, cur)
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-2 text-xs">
                      {dashboardStats.paymentPieData.map((p, idx) => (
                        <div
                          key={p.name}
                          className="p-2 rounded-xl bg-white border border-[#EFE3CE]"
                        >
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full mr-1.5"
                            style={{
                              backgroundColor:
                                PIE_COLORS[idx % PIE_COLORS.length],
                            }}
                          />
                          <span className="font-semibold">{p.name}</span>
                          <p className="font-bold text-[#3D2118] mt-0.5">
                            {formatCurrency(p.value, cur)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Live Incoming Online Orders + Top Dishes */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[#3D2118]">
                      Active Online Order Queue ({dashboardStats.activeQueue.length})
                    </h2>
                    <p className="text-xs text-[#8A7468]">
                      Incoming orders from the Customer Website
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubTab("orders")}
                    className="text-xs font-bold text-[#780B0B] hover:underline cursor-pointer"
                  >
                    View All Order Details →
                  </button>
                </div>

                {dashboardStats.activeQueue.length === 0 ? (
                  <p className="text-xs text-[#8A7468] py-8 text-center bg-white rounded-xl border border-dashed border-[#DECBAE]">
                    No pending online orders right now. Orders placed on Customer Menu appear here live!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {dashboardStats.activeQueue.map((u) => (
                      <div
                        key={u.order.id}
                        className="p-3.5 rounded-xl bg-white border border-[#EFE3CE] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-[#780B0B]">
                              {u.order.billNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#F6EBD5] text-[#780B0B] text-[10px] font-bold uppercase">
                              {getChannelLabel(u.channel)}
                            </span>
                            <OrderStatusBadge status={u.order.status} />
                          </div>
                          <span className="font-extrabold text-sm text-[#3D2118]">
                            {formatCurrency(u.order.grandTotal, cur)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#8A7468]">
                          <strong className="text-[#3D2118]">
                            {u.customerName}
                          </strong>
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {u.customerPhone}
                          </span>
                          {u.deliveryAddress && (
                            <span className="inline-flex items-center gap-1 text-[#780B0B]">
                              <MapPin className="w-3 h-3" />
                              {u.deliveryAddress}
                            </span>
                          )}
                        </div>

                        <p className="text-xs font-tamil text-[#3D2118]">
                          {u.order.items
                            .map((i) => `${i.nameTamil} ×${i.quantity}`)
                            .join(", ")}
                        </p>

                        {canManageOnline && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {u.order.status === "new" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(u.order.id, "confirmed")
                                }
                                className="px-3 py-1 rounded-lg bg-[#780B0B] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Accept Order
                              </button>
                            )}
                            {(u.order.status === "new" ||
                              u.order.status === "confirmed") && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(u.order.id, "preparing")
                                }
                                className="px-3 py-1 rounded-lg bg-[#D58A20] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Start Preparing
                              </button>
                            )}
                            {u.order.status === "preparing" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(u.order.id, "ready")
                                }
                                className="px-3 py-1 rounded-lg bg-[#24834A] text-white text-[11px] font-bold cursor-pointer"
                              >
                                Mark Ready
                              </button>
                            )}
                            {u.order.paymentStatus !== "paid" ? (
                              <button
                                type="button"
                                onClick={() => setSettleTarget(u.order)}
                                className="px-3 py-1 rounded-lg bg-[#24834A]/15 text-[#24834A] text-[11px] font-bold cursor-pointer"
                              >
                                Complete &amp; Collect
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(u.order.id, "completed")
                                }
                                className="px-3 py-1 rounded-lg bg-[#24834A]/15 text-[#24834A] text-[11px] font-bold cursor-pointer"
                              >
                                Mark Delivered / Done
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setDetailTarget(u)}
                              className="px-2.5 py-1 rounded-lg border border-[#DECBAE] text-[11px] font-semibold text-[#3D2118] cursor-pointer"
                            >
                              Details
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm space-y-3">
                <h2 className="text-sm font-bold text-[#3D2118]">
                  Top Online Dishes
                </h2>
                {dashboardStats.topDishes.length === 0 ? (
                  <p className="text-xs text-[#8A7468] py-8 text-center">
                    No dish sales data yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFE3CE]">
                    {dashboardStats.topDishes.map((d, idx) => (
                      <div
                        key={idx}
                        className="py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-[#3D2118] font-tamil truncate">
                            {idx + 1}. {d.nameTamil}
                          </p>
                          <p className="text-[11px] text-[#8A7468] truncate">
                            {d.nameEnglish} • {d.qty} sold
                          </p>
                        </div>
                        <span className="font-extrabold text-[#780B0B] shrink-0">
                          {formatCurrency(d.revenue, cur)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 2: ORDER DETAILS ==================== */}
        {subTab === "orders" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      {
                        id: "all",
                        label: "All Online",
                        icon: Globe,
                        count: channelSummary.countsAll.all,
                      },
                      {
                        id: "delivery",
                        label: "Home Delivery",
                        icon: Truck,
                        count: channelSummary.countsAll.delivery,
                      },
                      {
                        id: "takeaway",
                        label: "Takeaway",
                        icon: ShoppingBag,
                        count: channelSummary.countsAll.takeaway,
                      },
                      {
                        id: "dine-in",
                        label: "Online Dine-in",
                        icon: UtensilsCrossed,
                        count: channelSummary.countsAll["dine-in"],
                      },
                    ] as const
                  ).map((ct) => {
                    const Icon = ct.icon;
                    const active = channelFilter === ct.id;
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => setChannelFilter(ct.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all",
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
                        <span>{ct.label}</span>
                        <span
                          className={cn(
                            "px-1.5 py-0.5 rounded-full text-[10px] font-extrabold",
                            active
                              ? "bg-[#E5B928] text-[#3D2118]"
                              : "bg-[#F6EBD5] text-[#780B0B]"
                          )}
                        >
                          {ct.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleExportOnlineOrdersExcel("orders")}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#24834A] hover:bg-[#1D6A3B] text-white text-xs font-bold shadow-xs cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-[#E5B928]" />
                  Export Excel (.xlsx)
                </button>
              </div>

              <PeriodFilterBar
                value={periodFilter}
                availableYears={availableYears}
                onChange={setPeriodFilter}
              />

              <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: `All (${periodSearchOrders.length})` },
                      {
                        id: "active",
                        label: `Active (${
                          periodSearchOrders.filter(
                            (u) => !["completed", "cancelled"].includes(u.order.status)
                          ).length
                        })`,
                      },
                      {
                        id: "completed",
                        label: `Completed (${
                          periodSearchOrders.filter(
                            (u) => u.order.status === "completed"
                          ).length
                        })`,
                      },
                      {
                        id: "cancelled",
                        label: `Cancelled (${
                          periodSearchOrders.filter(
                            (u) => u.order.status === "cancelled"
                          ).length
                        })`,
                      },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setStatusTab(st.id)}
                      className={cn(
                        "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer",
                        statusTab === st.id
                          ? "bg-[#3D2118] text-[#FFF9EF]"
                          : "bg-white border border-[#DECBAE] text-[#3D2118]"
                      )}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Order #, Customer Name, Mobile, Address, or Dish..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil focus:outline-none focus:border-[#780B0B]"
                  />
                </div>
              </div>
            </div>

            {/* 4 Online Channel Amount Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              {(
                [
                  {
                    id: "all" as const,
                    title: "Total Online Amount",
                    sub: `${channelSummary.totalCount} orders`,
                    amt: channelSummary.totalAmount,
                    icon: Globe,
                  },
                  {
                    id: "delivery" as const,
                    title: "Delivery Amount",
                    sub: `${channelSummary.byChannel.delivery.count} delivery`,
                    amt: channelSummary.byChannel.delivery.amount,
                    icon: Truck,
                  },
                  {
                    id: "takeaway" as const,
                    title: "Takeaway Amount",
                    sub: `${channelSummary.byChannel.takeaway.count} takeaway`,
                    amt: channelSummary.byChannel.takeaway.amount,
                    icon: ShoppingBag,
                  },
                  {
                    id: "dine-in" as const,
                    title: "Online Dine-in Amount",
                    sub: `${channelSummary.byChannel["dine-in"].count} dine-in`,
                    amt: channelSummary.byChannel["dine-in"].amount,
                    icon: UtensilsCrossed,
                  },
                ]
              ).map((card) => {
                const Icon = card.icon;
                const active = channelFilter === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setChannelFilter(card.id)}
                    className={cn(
                      "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
                      active
                        ? "bg-[#780B0B] text-white border-[#780B0B] ring-2 ring-[#E5B928]/70"
                        : "bg-[#FFF9EF] text-[#3D2118] border-[#E5D5BA] hover:border-[#780B0B]"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs font-bold uppercase tracking-wider",
                          active ? "text-[#E5B928]" : "text-[#780B0B]"
                        )}
                      >
                        {card.title}
                      </span>
                      <Icon
                        className={cn(
                          "w-4 h-4",
                          active ? "text-[#E5B928]" : "text-[#780B0B]"
                        )}
                      />
                    </div>
                    <p className="text-2xl font-extrabold mt-2">
                      {formatCurrency(card.amt, cur)}
                    </p>
                    <div
                      className={cn(
                        "flex items-center justify-between text-[11px] mt-1.5",
                        active ? "text-[#F6EBD5]/90" : "text-[#8A7468]"
                      )}
                    >
                      <span>{card.sub}</span>
                      <span>{shareText(card.amt, channelSummary.totalAmount)}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {filteredOnlineOrders.length === 0 ? (
              <EmptyState
                icon={Globe}
                title="No online orders match this filter"
                description="Place a test order from the Customer Website or adjust your period/channel filters."
              />
            ) : (
              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                        <th className="py-3 px-4">Order ID</th>
                        <th className="py-3 px-4">Date &amp; Time</th>
                        <th className="py-3 px-4">Channel</th>
                        <th className="py-3 px-4">Customer &amp; Address</th>
                        <th className="py-3 px-4">Dishes (Tamil)</th>
                        <th className="py-3 px-4">Total</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE3CE] text-xs">
                      {filteredOnlineOrders.map((u) => {
                        const ord = u.order;
                        return (
                          <tr key={ord.id} className="hover:bg-white/70">
                            <td className="py-3.5 px-4 font-bold text-[#780B0B] whitespace-nowrap">
                              {ord.billNumber}
                            </td>
                            <td className="py-3.5 px-4 text-[#8A7468] whitespace-nowrap">
                              <div className="text-[#3D2118] font-medium">
                                {formatDate(ord.createdAt)}
                              </div>
                              <div className="text-[11px]">
                                {formatTime(ord.createdAt)}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full text-[11px] font-bold",
                                  u.channel === "delivery"
                                    ? "bg-[#780B0B]/10 text-[#780B0B]"
                                    : u.channel === "takeaway"
                                    ? "bg-[#24834A]/15 text-[#24834A]"
                                    : "bg-[#D58A20]/15 text-[#9A5F0D]"
                                )}
                              >
                                {getChannelLabel(u.channel)}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 max-w-[210px]">
                              <p className="font-bold text-[#3D2118] truncate">
                                {u.customerName}
                              </p>
                              <p className="text-[11px] text-[#8A7468]">
                                {u.customerPhone}
                              </p>
                              {u.deliveryAddress && (
                                <p className="text-[10px] text-[#780B0B] truncate">
                                  {u.deliveryAddress}
                                </p>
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
                            <td className="py-3.5 px-4 font-extrabold text-[#3D2118] whitespace-nowrap">
                              {formatCurrency(ord.grandTotal, cur)}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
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
                              {canManageOnline && ord.status !== "cancelled" ? (
                                <select
                                  value={ord.status}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      ord.id,
                                      e.target.value as OrderStatus
                                    )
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
                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => setDetailTarget(u)}
                                  title="View Online Order Details"
                                  className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] text-[#3D2118] cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {ord.paymentStatus !== "paid" &&
                                  ord.status !== "cancelled" &&
                                  canManageOnline && (
                                    <button
                                      type="button"
                                      onClick={() => setSettleTarget(ord)}
                                      title="Collect Payment"
                                      className="p-1.5 rounded-lg bg-[#24834A]/15 text-[#24834A] cursor-pointer"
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
                                  canManageOnline && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = cancelOrder(
                                          ord.id,
                                          "Cancelled from Online Orders Panel"
                                        );
                                        if (res.ok)
                                          toast.warning(
                                            `Cancelled online order ${ord.billNumber}`
                                          );
                                        else toast.error(res.error || "Permission denied");
                                      }}
                                      title="Cancel Online Order"
                                      className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] cursor-pointer"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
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
            )}
          </div>
        )}

        {/* ==================== SUB-TAB 3: FOOD STOCK / OUT OF STOCK ==================== */}
        {subTab === "stock" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <button
                type="button"
                onClick={() => setStockAvailFilter("all")}
                className={cn(
                  "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
                  stockAvailFilter === "all"
                    ? "bg-[#780B0B] text-white border-[#780B0B]"
                    : "bg-[#FFF9EF] text-[#3D2118] border-[#E5D5BA]"
                )}
              >
                <p
                  className={cn(
                    "text-xs font-bold uppercase",
                    stockAvailFilter === "all" ? "text-[#E5B928]" : "text-[#8A7468]"
                  )}
                >
                  Total Online Dishes
                </p>
                <p className="text-2xl font-extrabold mt-1">{stockCounts.total}</p>
              </button>

              <button
                type="button"
                onClick={() => setStockAvailFilter("in_stock")}
                className={cn(
                  "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
                  stockAvailFilter === "in_stock"
                    ? "bg-[#24834A] text-white border-[#24834A]"
                    : "bg-white text-[#3D2118] border-[#E5D5BA]"
                )}
              >
                <p
                  className={cn(
                    "text-xs font-bold uppercase",
                    stockAvailFilter === "in_stock"
                      ? "text-white/90"
                      : "text-[#24834A]"
                  )}
                >
                  In Stock (Orderable Online)
                </p>
                <p className="text-2xl font-extrabold mt-1">
                  {stockCounts.inStock}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStockAvailFilter("out_of_stock")}
                className={cn(
                  "text-left rounded-2xl p-4 border transition-all cursor-pointer shadow-sm",
                  stockAvailFilter === "out_of_stock"
                    ? "bg-[#D43B36] text-white border-[#D43B36]"
                    : "bg-white text-[#3D2118] border-[#E5D5BA]"
                )}
              >
                <p
                  className={cn(
                    "text-xs font-bold uppercase",
                    stockAvailFilter === "out_of_stock"
                      ? "text-white/90"
                      : "text-[#D43B36]"
                  )}
                >
                  Out of Stock (Blocked on Site)
                </p>
                <p className="text-2xl font-extrabold mt-1">
                  {stockCounts.outOfStock}
                </p>
              </button>
            </div>

            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={stockSearch}
                    onChange={(e) => setStockSearch(e.target.value)}
                    placeholder="Search dish in Tamil, English, or code to toggle stock..."
                    className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil"
                  />
                </div>
                <select
                  value={stockCatFilter}
                  onChange={(e) => setStockCatFilter(e.target.value)}
                  aria-label="Filter stock by category"
                  className="px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                >
                  <option value="all">All Categories</option>
                  {sortedCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nameTamil} ({c.nameEnglish})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportStockExcel}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#24834A] hover:bg-[#1D6A3B] text-white text-xs font-bold cursor-pointer shrink-0"
              >
                <FileSpreadsheet className="w-4 h-4 text-[#E5B928]" />
                Export Stock Excel (.xlsx)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {filteredStockItems.map((item) => {
                const cat = sortedCategories.find((c) => c.id === item.categoryId);
                return (
                  <div
                    key={item.id}
                    className={cn(
                      "rounded-2xl border p-3.5 shadow-xs flex flex-col justify-between gap-3 transition-all",
                      item.available
                        ? "bg-[#FFF9EF] border-[#E5D5BA]"
                        : "bg-[#D43B36]/5 border-[#D43B36]/40"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={item.image}
                          alt={item.nameEnglish}
                          className="w-12 h-11 rounded-xl object-cover border border-[#EFE3CE] bg-white shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <VegIndicator type={item.vegType} />
                            <span className="text-[10px] font-bold text-[#780B0B] font-tamil truncate">
                              {cat?.nameTamil}
                            </span>
                          </div>
                          <p className="text-sm font-bold text-[#3D2118] font-tamil truncate mt-0.5">
                            {item.nameTamil}
                          </p>
                          <p className="text-[11px] text-[#8A7468] truncate">
                            {item.nameEnglish}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold text-[#780B0B] shrink-0">
                        {formatCurrency(item.price, cur)}
                      </span>
                    </div>

                    <div className="pt-2.5 border-t border-[#EFE3CE] flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-extrabold",
                          item.available
                            ? "bg-[#24834A]/15 text-[#24834A]"
                            : "bg-[#D43B36]/15 text-[#D43B36]"
                        )}
                      >
                        {item.available ? "In Stock Online" : "Out of Stock"}
                      </span>

                      <button
                        type="button"
                        disabled={!canToggleStock}
                        onClick={() =>
                          handleToggleStock(
                            item.id,
                            !item.available,
                            item.nameTamil
                          )
                        }
                        className={cn(
                          "px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50",
                          item.available
                            ? "bg-[#D43B36] hover:bg-[#b52f2b] text-white"
                            : "bg-[#24834A] hover:bg-[#1D6A3B] text-white"
                        )}
                      >
                        {item.available ? "Mark Out of Stock" : "Mark In Stock"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== SUB-TAB 4: REPORTS & EXCEL EXPORT ==================== */}
        {subTab === "reports" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: "all", label: "All Channels" },
                      { id: "delivery", label: "Delivery" },
                      { id: "takeaway", label: "Takeaway" },
                      { id: "dine-in", label: "Online Dine-in" },
                    ] as const
                  ).map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChannelFilter(ch.id)}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer",
                        channelFilter === ch.id
                          ? "bg-[#780B0B] text-white"
                          : "bg-white border border-[#DECBAE] text-[#3D2118]"
                      )}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={reportPayFilter}
                    onChange={(e) =>
                      setReportPayFilter(
                        e.target.value as "all" | "paid" | "pending"
                      )
                    }
                    aria-label="Filter report by payment status"
                    className="px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
                  >
                    <option value="all">All Payment Statuses</option>
                    <option value="paid">Paid Orders Only</option>
                    <option value="pending">Pending Collection Only</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => handleExportOnlineOrdersExcel("reports")}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#24834A] hover:bg-[#1D6A3B] text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#E5B928]" />
                    Export Excel Report (.xlsx)
                  </button>
                </div>
              </div>

              <PeriodFilterBar
                value={periodFilter}
                availableYears={availableYears}
                onChange={setPeriodFilter}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#8A7468]">
                  Gross Online Sales
                </p>
                <p className="text-2xl font-extrabold text-[#780B0B] mt-1">
                  {formatCurrency(reportData.grossSales, cur)}
                </p>
                <p className="text-[11px] text-[#8A7468] mt-1">
                  {reportData.orders.length} orders ({periodLabel})
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#24834A]">
                  Collected Online Revenue
                </p>
                <p className="text-2xl font-extrabold text-[#24834A] mt-1">
                  {formatCurrency(reportData.paidRevenue, cur)}
                </p>
                <p className="text-[11px] text-[#8A7468] mt-1">
                  UPI / Card / Settled Cash
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#D58A20]">
                  Pending COD / Collection
                </p>
                <p className="text-2xl font-extrabold text-[#9A5F0D] mt-1">
                  {formatCurrency(reportData.pendingAmount, cur)}
                </p>
                <p className="text-[11px] text-[#8A7468] mt-1">
                  Pay on delivery or pickup
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
                <p className="text-xs font-bold uppercase text-[#8A7468]">
                  Avg Online Order Value
                </p>
                <p className="text-2xl font-extrabold text-[#3D2118] mt-1">
                  {formatCurrency(reportData.avgOrder, cur)}
                </p>
                <p className="text-[11px] text-[#8A7468] mt-1">
                  Per online checkout
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-white border-b border-[#EFE3CE] flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#3D2118]">
                  Item-Wise Online Sales Breakdown
                </h2>
                <span className="text-xs text-[#8A7468]">{periodLabel}</span>
              </div>
              {reportData.itemSales.length === 0 ? (
                <p className="p-8 text-center text-xs text-[#8A7468]">
                  No item sales found for this report filter.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                        <th className="py-3 px-4">Item #</th>
                        <th className="py-3 px-4">Dish Name (Tamil)</th>
                        <th className="py-3 px-4">English Name</th>
                        <th className="py-3 px-4">Qty Sold</th>
                        <th className="py-3 px-4">Orders</th>
                        <th className="py-3 px-4 text-right">Online Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE3CE] text-xs">
                      {reportData.itemSales.map((it) => (
                        <tr key={it.itemNumber} className="hover:bg-white/70">
                          <td className="py-3 px-4 font-bold text-[#780B0B]">
                            #{it.itemNumber}
                          </td>
                          <td className="py-3 px-4 font-bold font-tamil text-[#3D2118]">
                            {it.nameTamil}
                          </td>
                          <td className="py-3 px-4 text-[#8A7468]">
                            {it.nameEnglish}
                          </td>
                          <td className="py-3 px-4 font-bold">{it.qty}</td>
                          <td className="py-3 px-4 text-[#8A7468]">
                            {it.ordersCount}
                          </td>
                          <td className="py-3 px-4 text-right font-extrabold text-[#780B0B]">
                            {formatCurrency(it.revenue, cur)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Online Order Detail Modal */}
      <Modal
        open={Boolean(detailTarget)}
        onClose={() => setDetailTarget(null)}
        title={
          detailTarget
            ? `Online Order ${detailTarget.order.billNumber}`
            : "Online Order"
        }
        subtitle={
          detailTarget
            ? `${getChannelLabel(detailTarget.channel)} • ${formatDate(
                detailTarget.order.createdAt
              )} ${formatTime(detailTarget.order.createdAt)}`
            : ""
        }
        maxWidth="lg"
      >
        {detailTarget && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-white border border-[#EFE3CE] space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={detailTarget.order.status} />
                  <span className="font-bold text-[#3D2118]">
                    {detailTarget.customerName} ({detailTarget.customerPhone})
                  </span>
                </div>
                <span className="text-base font-extrabold text-[#780B0B]">
                  {formatCurrency(detailTarget.order.grandTotal, cur)}
                </span>
              </div>
              {detailTarget.deliveryAddress && (
                <p className="text-[#780B0B] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Delivery Address: {detailTarget.deliveryAddress}</span>
                </p>
              )}
              {detailTarget.instructions && (
                <p className="text-[#9A5F0D] flex items-start gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>Instructions: {detailTarget.instructions}</span>
                </p>
              )}
            </div>

            <div className="divide-y divide-[#EFE3CE] rounded-xl bg-white border border-[#EFE3CE]">
              {detailTarget.order.items.map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-bold text-[#3D2118] font-tamil">
                      {item.nameTamil} × {item.quantity}
                    </p>
                    <p className="text-[11px] text-[#8A7468]">
                      {item.nameEnglish} • {formatCurrency(item.price, cur)} each
                    </p>
                  </div>
                  <span className="font-bold text-[#3D2118]">
                    {formatCurrency(item.price * item.quantity, cur)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {canManageOnline && detailTarget.order.status !== "cancelled" && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#8A7468]">
                    Update Status:
                  </span>
                  <select
                    value={detailTarget.order.status}
                    onChange={(e) =>
                      handleStatusChange(
                        detailTarget.order.id,
                        e.target.value as OrderStatus
                      )
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DECBAE] text-xs font-bold"
                  >
                    {STATUS_FLOW.map((st) => (
                      <option key={st} value={st}>
                        {st.charAt(0).toUpperCase() + st.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setReceiptOrder(detailTarget.order)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DECBAE] bg-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setDetailTarget(null)}
                  className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Settle Payment Modal */}
      <Modal
        open={Boolean(settleTarget)}
        onClose={() => setSettleTarget(null)}
        title={`Collect Online Order Payment • ${settleTarget?.billNumber || ""}`}
        maxWidth="sm"
      >
        {settleTarget && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-white border border-[#EFE3CE] text-center">
              <p className="text-xs text-[#8A7468]">Amount Payable</p>
              <p className="text-2xl font-bold text-[#780B0B]">
                {formatCurrency(settleTarget.grandTotal, cur)}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(["cash", "upi", "card"] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPayMethod(pm)}
                  className={cn(
                    "py-2.5 rounded-xl border text-xs font-bold uppercase cursor-pointer flex items-center justify-center gap-1",
                    payMethod === pm
                      ? "bg-[#780B0B] text-white border-[#780B0B]"
                      : "bg-white text-[#3D2118] border-[#DECBAE]"
                  )}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  {pm}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSettleTarget(null)}
                className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = completeOrderPayment(settleTarget.id, payMethod);
                  if (!res.ok) {
                    toast.error(res.error || "Permission denied");
                    return;
                  }
                  setSettleTarget(null);
                  setReceiptOrder({
                    ...settleTarget,
                    paymentMethod: payMethod,
                    paymentStatus: "paid",
                    status: "completed",
                  });
                  toast.success(
                    `Payment collected for ${settleTarget.billNumber}`
                  );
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
    </AppShell>
  );
}
