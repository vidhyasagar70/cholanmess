"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import {
  Area,
  AreaChart,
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
import {
  ArrowUpRight,
  Ban,
  ChefHat,
  CheckCircle2,
  Clock,
  CreditCard,
  IndianRupee,
  PlusCircle,
  Receipt,
  ShoppingBag,
  Smartphone,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import {
  getCategorySalesBreakdown,
  getDailySalesSeries,
  getDashboardMetrics,
  getPopularItems,
} from "@/lib/calculations";
import { formatCurrency, formatTime } from "@/lib/utils";
import { OrderStatusBadge } from "@/components/ui/status-badge";

const STATUS_COLORS: Record<string, string> = {
  completed: "#24834A",
  preparing: "#E5B928",
  ready: "#2F855A",
  new: "#780B0B",
  confirmed: "#D58A20",
  served: "#0284C7",
  cancelled: "#D43B36",
};

export function MainDashboard() {
  const orders = useErpStore((s) => s.orders);
  const expenses = useErpStore((s) => s.expenses);
  const menuItems = useErpStore((s) => s.menuItems);
  const categories = useErpStore((s) => s.categories);
  const tables = useErpStore((s) => s.tables);
  const ingredients = useErpStore((s) => s.ingredients);
  const settings = useErpStore((s) => s.settings);
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";

  const metrics = useMemo(
    () => getDashboardMetrics(orders, expenses),
    [orders, expenses]
  );

  const dailySeries = useMemo(() => getDailySalesSeries(orders, 7), [orders]);

  const categoryBreakdown = useMemo(
    () => getCategorySalesBreakdown(orders, menuItems, categories),
    [orders, menuItems, categories]
  );

  const orderStatusData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      counts.set(o.status, (counts.get(o.status) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([status, value]) => ({
      name: status.charAt(0).toUpperCase() + status.slice(1),
      status,
      value,
      color: STATUS_COLORS[status] || "#8A7468",
    }));
  }, [orders]);

  const popularItems = useMemo(() => getPopularItems(orders, 6), [orders]);

  const recentOrders = useMemo(() => orders.slice(0, 6), [orders]);
  const recentTransactions = useMemo(
    () => orders.filter((o) => o.paymentStatus === "paid").slice(0, 6),
    [orders]
  );

  const occupiedTables = tables.filter((t) => t.status === "occupied").length;
  const lowStockCount = ingredients.filter(
    (i) => i.currentStock <= i.minStockLevel
  ).length;

  const kpiCards = [
    {
      label: "Today's Sales",
      value: formatCurrency(metrics.todaysSales, cur),
      sub: "Paid orders today",
      icon: IndianRupee,
      accent: "bg-[#780B0B] text-white",
    },
    {
      label: "Total Orders",
      value: String(metrics.totalOrders),
      sub: "Created today",
      icon: ShoppingBag,
      accent: "bg-[#E5B928]/25 text-[#780B0B]",
    },
    {
      label: "Pending Orders",
      value: String(metrics.pendingOrders),
      sub: "Active in kitchen/floor",
      icon: Clock,
      accent: "bg-[#D58A20]/15 text-[#D58A20]",
    },
    {
      label: "Completed Orders",
      value: String(metrics.completedOrders),
      sub: "Served & settled today",
      icon: CheckCircle2,
      accent: "bg-[#24834A]/15 text-[#24834A]",
    },
    {
      label: "Cancelled Orders",
      value: String(metrics.cancelledOrders),
      sub: "Cancelled today",
      icon: Ban,
      accent: "bg-[#D43B36]/15 text-[#D43B36]",
    },
    {
      label: "Average Order Value",
      value: formatCurrency(metrics.avgOrderValue, cur),
      sub: "Per settled bill",
      icon: TrendingUp,
      accent: "bg-[#3D2118]/10 text-[#3D2118]",
    },
    {
      label: "Cash Collection",
      value: formatCurrency(metrics.cashCollection, cur),
      sub: "Today's cash drawer",
      icon: Wallet,
      accent: "bg-[#24834A]/15 text-[#24834A]",
    },
    {
      label: "UPI Collection",
      value: formatCurrency(metrics.upiCollection, cur),
      sub: "GPay / PhonePe / QR",
      icon: Smartphone,
      accent: "bg-sky-500/15 text-sky-700",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Brand Welcome & Quick Actions Strip */}
      <div className="rounded-2xl bg-white border border-[#E5D5BA] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 relative min-h-[140px]">
          <img
            src="/images/banner.jpg"
            alt="Nellai Karivirundhu Feast"
            className="w-full h-full object-cover absolute inset-0"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#580707]/90 via-[#780B0B]/75 to-transparent flex flex-col justify-center p-5 text-white">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B928]">
              {settings.location}
            </span>
            <h2 className="text-xl font-bold mt-0.5">{settings.hotelName}</h2>
            <p className="text-sm font-tamil text-[#F6EBD5] mt-0.5">
              {settings.brandNameTamil} — Live Operations
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-4 bg-[#FFF9EF]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#3D2118]">
                Today&apos;s Business Summary
              </h3>
              <p className="text-xs text-[#8A7468]">
                {occupiedTables} / {tables.length} tables occupied • {lowStockCount} low-stock
                alert(s) • Today&apos;s Expenses:{" "}
                <strong className="text-[#D43B36]">
                  {formatCurrency(metrics.todaysExpenses, cur)}
                </strong>
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#24834A]/10 text-[#24834A] text-xs font-bold">
              <span className="w-2 h-2 rounded-full bg-[#24834A] animate-pulse" />
              POS &amp; KDS Synced
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {can("pos") && (
              <Link
                href="/erp/pos"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold shadow-sm transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-[#E5B928]" />
                New POS Bill
              </Link>
            )}
            {can("tables") && (
              <Link
                href="/erp/tables"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] hover:border-[#780B0B] text-xs font-semibold text-[#3D2118] transition-colors"
              >
                <UtensilsCrossed className="w-4 h-4 text-[#780B0B]" />
                Tables ({occupiedTables}/{tables.length})
              </Link>
            )}
            {can("kitchen") && (
              <Link
                href="/erp/kitchen"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] hover:border-[#780B0B] text-xs font-semibold text-[#3D2118] transition-colors"
              >
                <ChefHat className="w-4 h-4 text-[#D58A20]" />
                Kitchen Queue ({metrics.pendingOrders})
              </Link>
            )}
            {can("expenses") && (
              <Link
                href="/erp/expenses"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] hover:border-[#780B0B] text-xs font-semibold text-[#3D2118] transition-colors"
              >
                <Wallet className="w-4 h-4 text-[#24834A]" />
                Add Expense
              </Link>
            )}
            {can("reports") && (
              <Link
                href="/erp/reports"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#E5B928]/25 hover:bg-[#E5B928]/40 text-xs font-semibold text-[#3D2118] transition-colors"
              >
                Reports
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 8 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-[#8A7468]">{card.label}</p>
                <p className="text-2xl font-bold text-[#3D2118] mt-1">{card.value}</p>
                <p className="text-[11px] text-[#8A7468] mt-1">{card.sub}</p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.accent}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 1. Sales Overview Chart */}
        <div className="lg:col-span-5 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#3D2118]">
                Sales Overview (Last 7 Days)
              </h3>
              <p className="text-xs text-[#8A7468]">Daily settled revenue trend</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries}>
                <defs>
                  <linearGradient id="maroonGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#780B0B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#780B0B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BA" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "#8A7468" }} />
                <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value), cur), "Revenue"]}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "#E5D5BA",
                    backgroundColor: "#FFF9EF",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#780B0B"
                  strokeWidth={2.5}
                  fill="url(#maroonGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Category / Daily Revenue Chart */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-[#3D2118]">
              Category Revenue Breakdown
            </h3>
            <p className="text-xs text-[#8A7468] font-tamil">
              வகை வாரியான விற்பனை (Tamil Categories)
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BA" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#8A7468" }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={85}
                  tick={{ fontSize: 11, fill: "#3D2118" }}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value), cur), "Sales"]}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "#E5D5BA",
                    backgroundColor: "#FFF9EF",
                  }}
                />
                <Bar dataKey="revenue" fill="#E5B928" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Order Status Chart */}
        <div className="lg:col-span-3 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm flex flex-col">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-[#3D2118]">Order Status</h3>
            <p className="text-xs text-[#8A7468]">All tracked orders</p>
          </div>
          <div className="h-48 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={orderStatusData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {orderStatusData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {orderStatusData.map((s) => (
              <span
                key={s.status}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#3D2118]"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: s.color }}
                />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Popular Food Items + Recent Orders + Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Popular Items */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#3D2118]">Popular Food Items</h3>
              <p className="text-xs text-[#8A7468] font-tamil">
                பிரபலமான உணவுகள்
              </p>
            </div>
            {can("menu") && (
              <Link href="/erp/menu" className="text-xs font-semibold text-[#780B0B] hover:underline">
                Full Menu
              </Link>
            )}
          </div>
          <div className="space-y-3">
            {popularItems.map((item, idx) => (
              <div
                key={item.menuItemId}
                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-[#EFE3CE]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-[#780B0B]/10 text-[#780B0B] text-xs font-bold flex items-center justify-center shrink-0">
                    #{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#3D2118] font-tamil truncate">
                      {item.nameTamil}
                    </p>
                    <p className="text-[11px] text-[#8A7468] truncate">
                      {item.nameEnglish}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#3D2118]">
                    {formatCurrency(item.revenue, cur)}
                  </p>
                  <p className="text-[11px] text-[#24834A] font-semibold">
                    {item.qty} sold
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#3D2118]">Recent Orders</h3>
              <p className="text-xs text-[#8A7468]">Live dining &amp; parcel activity</p>
            </div>
            {can("orders") && (
              <Link href="/erp/orders" className="text-xs font-semibold text-[#780B0B] hover:underline">
                View All
              </Link>
            )}
          </div>
          <div className="space-y-2.5">
            {recentOrders.map((ord) => (
              <div
                key={ord.id}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#EFE3CE]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#780B0B]">
                      {ord.billNumber}
                    </span>
                    <OrderStatusBadge status={ord.status} />
                  </div>
                  <p className="text-[11px] text-[#8A7468] mt-1 truncate font-tamil">
                    {ord.tableNumber ? `Table ${ord.tableNumber}` : ord.orderType.toUpperCase()} •{" "}
                    {ord.items.length} item(s) • {formatTime(ord.createdAt)}
                  </p>
                </div>
                <p className="text-sm font-bold text-[#3D2118] shrink-0">
                  {formatCurrency(ord.grandTotal, cur)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Transactions */}
        <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#3D2118]">Recent Transactions</h3>
              <p className="text-xs text-[#8A7468]">Settled customer bills</p>
            </div>
            <Receipt className="w-4 h-4 text-[#780B0B]" />
          </div>
          <div className="space-y-2.5">
            {recentTransactions.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-white border border-[#EFE3CE]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#24834A]/10 text-[#24834A] flex items-center justify-center shrink-0">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#3D2118] truncate">
                      {tx.billNumber} •{" "}
                      <span className="uppercase">{tx.paymentMethod || "paid"}</span>
                    </p>
                    <p className="text-[11px] text-[#8A7468] truncate">
                      {tx.staffName} • {formatTime(tx.createdAt)}
                    </p>
                  </div>
                </div>
                <p className="text-sm font-bold text-[#24834A] shrink-0">
                  +{formatCurrency(tx.grandTotal, cur)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
