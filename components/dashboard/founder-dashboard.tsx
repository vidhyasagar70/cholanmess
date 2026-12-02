"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Award,
  Crown,
  IndianRupee,
  PackageCheck,
  Receipt,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useErpStore } from "@/lib/storage/use-erp-store";
import {
  getDailySalesSeries,
  getDashboardMetrics,
  getPopularItems,
} from "@/lib/calculations";
import { formatCurrency } from "@/lib/utils";

const PAYMENT_COLORS = ["#24834A", "#0284C7", "#780B0B", "#E5B928"];

export function FounderDashboard() {
  const orders = useErpStore((s) => s.orders);
  const expenses = useErpStore((s) => s.expenses);
  const tables = useErpStore((s) => s.tables);
  const ingredients = useErpStore((s) => s.ingredients);
  const staff = useErpStore((s) => s.staff);
  const settings = useErpStore((s) => s.settings);

  const cur = settings.currencySymbol || "₹";
  const todayMetrics = useMemo(
    () => getDashboardMetrics(orders, expenses),
    [orders, expenses]
  );

  const paidOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === "paid" && o.status !== "cancelled"),
    [orders]
  );

  const totalSales = useMemo(
    () => paidOrders.reduce((s, o) => s + o.grandTotal, 0),
    [paidOrders]
  );
  const totalExpenses = useMemo(
    () => expenses.reduce((s, e) => s + e.amount, 0),
    [expenses]
  );
  const estimatedNetSales = totalSales - totalExpenses;

  const paymentBreakdown = useMemo(() => {
    let cash = 0;
    let upi = 0;
    let card = 0;
    let split = 0;
    for (const o of paidOrders) {
      if (o.paymentMethod === "cash") cash += o.grandTotal;
      else if (o.paymentMethod === "upi") upi += o.grandTotal;
      else if (o.paymentMethod === "card") card += o.grandTotal;
      else if (o.paymentMethod === "split") {
        if (o.splitDetails) {
          cash += o.splitDetails.cash || 0;
          upi += o.splitDetails.upi || 0;
          card += o.splitDetails.card || 0;
        } else {
          split += o.grandTotal;
        }
      }
    }
    return [
      { name: "Cash", value: cash },
      { name: "UPI", value: upi },
      { name: "Card", value: card },
      { name: "Split", value: split },
    ].filter((x) => x.value > 0);
  }, [paidOrders]);

  const dailySeries = useMemo(() => getDailySalesSeries(orders, 7), [orders]);
  const bestSelling = useMemo(() => getPopularItems(orders, 6), [orders]);

  const staffPerf = useMemo(() => {
    const map = new Map<string, { name: string; orders: number; sales: number }>();
    for (const o of paidOrders) {
      const existing = map.get(o.staffName) || {
        name: o.staffName,
        orders: 0,
        sales: 0,
      };
      existing.orders += 1;
      existing.sales += o.grandTotal;
      map.set(o.staffName, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.sales - a.sales);
  }, [paidOrders]);

  const activeKitchenCount = orders.filter((o) =>
    ["new", "confirmed", "preparing", "ready"].includes(o.status)
  ).length;
  const lowStockCount = ingredients.filter(
    (i) => i.currentStock <= i.minStockLevel
  ).length;

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="rounded-2xl bg-[#780B0B] text-white p-6 shadow-md border border-[#E5B928]/40 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#E5B928] text-[#3D2118] flex items-center justify-center shrink-0 shadow">
            <Crown className="w-7 h-7" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B928]">
              Executive Business Suite • {settings.location}
            </span>
            <h2 className="text-xl sm:text-2xl font-bold mt-0.5">
              {settings.hotelName} — Financial &amp; Operational Health
            </h2>
            <p className="text-xs text-[#F6EBD5]/85 font-tamil">
              {settings.brandNameTamil} • Live revenue, expense ratio &amp; staff overview
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-[#580707] px-4 py-3 rounded-xl border border-white/10">
          <div>
            <p className="text-[11px] text-[#F6EBD5]/75">Estimated Net Balance</p>
            <p
              className={`text-xl font-bold ${
                estimatedNetSales >= 0 ? "text-[#E5B928]" : "text-[#D43B36]"
              }`}
            >
              {formatCurrency(estimatedNetSales, cur)}
            </p>
          </div>
        </div>
      </div>

      {/* Executive KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          {
            label: "Today's Revenue",
            value: formatCurrency(todayMetrics.todaysSales, cur),
            icon: IndianRupee,
            color: "text-[#780B0B] bg-[#780B0B]/10",
          },
          {
            label: "Total Sales (Tracked)",
            value: formatCurrency(totalSales, cur),
            icon: TrendingUp,
            color: "text-[#24834A] bg-[#24834A]/10",
          },
          {
            label: "Total Orders",
            value: String(orders.length),
            icon: Receipt,
            color: "text-[#D58A20] bg-[#D58A20]/15",
          },
          {
            label: "Total Expenses",
            value: formatCurrency(totalExpenses, cur),
            icon: Wallet,
            color: "text-[#D43B36] bg-[#D43B36]/10",
          },
          {
            label: "Estimated Net Sales",
            value: formatCurrency(estimatedNetSales, cur),
            icon: Award,
            color: "text-[#B4820C] bg-[#E5B928]/25",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#8A7468]">{kpi.label}</span>
                <span className={`p-2 rounded-xl ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <p className="text-xl font-bold text-[#3D2118] mt-2">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Trends & Payment Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-[#3D2118]">
                Daily Revenue &amp; Order Volume Trend
              </h3>
              <p className="text-xs text-[#8A7468]">7-day financial performance</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BA" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "#8A7468" }} />
                <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} />
                <Tooltip
                  formatter={(value, name) => [
                    name === "revenue" ? formatCurrency(Number(value), cur) : value,
                    name === "revenue" ? "Revenue" : "Orders",
                  ]}
                  contentStyle={{
                    borderRadius: 12,
                    borderColor: "#E5D5BA",
                    backgroundColor: "#FFF9EF",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#780B0B"
                  strokeWidth={3}
                  dot={{ fill: "#E5B928", r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm flex flex-col">
          <h3 className="text-sm font-bold text-[#3D2118]">Payment Breakdown</h3>
          <p className="text-xs text-[#8A7468] mb-2">Cash, UPI &amp; Card share</p>
          <div className="h-48 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={42}
                  outerRadius={70}
                  paddingAngle={4}
                >
                  {paymentBreakdown.map((entry, idx) => (
                    <Cell
                      key={entry.name}
                      fill={PAYMENT_COLORS[idx % PAYMENT_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val) => formatCurrency(Number(val), cur)}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-1.5 mt-2">
            {paymentBreakdown.map((p, idx) => (
              <div key={p.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-medium text-[#3D2118]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: PAYMENT_COLORS[idx % PAYMENT_COLORS.length],
                    }}
                  />
                  {p.name}
                </span>
                <span className="font-bold text-[#3D2118]">
                  {formatCurrency(p.value, cur)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Best-selling items, Staff performance, Operational overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <h3 className="text-sm font-bold text-[#3D2118] mb-3">
            Best-Selling Signature Items
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bestSelling} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BA" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#8A7468" }} />
                <YAxis
                  type="category"
                  dataKey="nameTamil"
                  width={120}
                  tick={{ fontSize: 11, fill: "#3D2118" }}
                />
                <Tooltip
                  formatter={(val) => [formatCurrency(Number(val), cur), "Sales"]}
                />
                <Bar dataKey="revenue" fill="#780B0B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Users className="w-4 h-4 text-[#780B0B]" />
            <h3 className="text-sm font-bold text-[#3D2118]">Staff Performance</h3>
          </div>
          <div className="space-y-2.5">
            {staffPerf.map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between p-3 rounded-xl bg-white border border-[#EFE3CE]"
              >
                <div>
                  <p className="text-xs font-bold text-[#3D2118]">{s.name}</p>
                  <p className="text-[11px] text-[#8A7468]">{s.orders} bills settled</p>
                </div>
                <span className="text-sm font-bold text-[#24834A]">
                  {formatCurrency(s.sales, cur)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-4 h-4 text-[#780B0B]" />
            <h3 className="text-sm font-bold text-[#3D2118]">Operational Snapshot</h3>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-[#EFE3CE]">
            <p className="text-xs text-[#8A7468]">Floor Occupancy</p>
            <p className="text-lg font-bold text-[#3D2118]">
              {tables.filter((t) => t.status === "occupied").length} / {tables.length}{" "}
              Tables
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-[#EFE3CE]">
            <p className="text-xs text-[#8A7468]">Active Kitchen Queue</p>
            <p className="text-lg font-bold text-[#D58A20]">
              {activeKitchenCount} Orders
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-[#EFE3CE]">
            <p className="text-xs text-[#8A7468]">Active Team Members</p>
            <p className="text-lg font-bold text-[#24834A]">
              {staff.filter((m) => m.status === "active").length} / {staff.length} Staff
            </p>
          </div>
          <div className="p-3.5 rounded-xl bg-white border border-[#EFE3CE]">
            <p className="text-xs text-[#8A7468]">Low Stock Alerts</p>
            <p className="text-lg font-bold text-[#D43B36]">{lowStockCount} Items</p>
          </div>
        </div>
      </div>
    </div>
  );
}
