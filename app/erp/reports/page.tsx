"use client";

import React, { useMemo, useState } from "react";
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
import { Download, TrendingDown, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { getCategorySalesBreakdown, getDailySalesSeries } from "@/lib/calculations";
import { cn, exportToCsv, formatCurrency, isSameDay } from "@/lib/utils";
import { toast } from "sonner";

type PeriodTab = "daily" | "weekly" | "monthly" | "yearly";
const PIE_COLORS = ["#780B0B", "#E5B928", "#24834A", "#D58A20", "#3D2118"];

export default function ReportsPage() {
  const orders = useErpStore((s) => s.orders);
  const expenses = useErpStore((s) => s.expenses);
  const menuItems = useErpStore((s) => s.menuItems);
  const categories = useErpStore((s) => s.categories);
  const settings = useErpStore((s) => s.settings);

  const cur = settings.currencySymbol || "₹";
  const [period, setPeriod] = useState<PeriodTab>("weekly");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [nowMs, setNowMs] = useState(0);

  React.useEffect(() => {
    const id = setTimeout(() => setNowMs(Date.now()), 0);
    return () => clearTimeout(id);
  }, []);

  const filteredPaidOrders = useMemo(() => {
    if (!nowMs && !fromDate && !toDate) return [];
    const now = new Date(nowMs || 0);
    return orders.filter((o) => {
      if (o.paymentStatus !== "paid" || o.status === "cancelled") return false;
      const d = new Date(o.createdAt);
      const dayStr = d.toISOString().split("T")[0];
      if (fromDate && dayStr < fromDate) return false;
      if (toDate && dayStr > toDate) return false;

      if (!fromDate && !toDate) {
        if (period === "daily") return isSameDay(o.createdAt, now.toISOString());
        if (period === "weekly") {
          const diff = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
          return diff <= 7;
        }
        if (period === "monthly") {
          return (
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          );
        }
        if (period === "yearly") {
          return d.getFullYear() === now.getFullYear();
        }
      }
      return true;
    });
  }, [orders, period, fromDate, toDate, nowMs]);

  const filteredExpenses = useMemo(() => {
    if (!nowMs && !fromDate && !toDate) return [];
    const now = new Date(nowMs || 0);
    return expenses.filter((e) => {
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      if (!fromDate && !toDate) {
        const d = new Date(e.date);
        if (period === "daily") return e.date === now.toISOString().split("T")[0];
        if (period === "weekly") {
          const diff = (now.getTime() - d.getTime()) / (1000 * 3600 * 24);
          return diff <= 7;
        }
        if (period === "monthly") {
          return (
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          );
        }
        if (period === "yearly") return d.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [expenses, period, fromDate, toDate, nowMs]);

  const totalSales = useMemo(
    () => filteredPaidOrders.reduce((s, o) => s + o.grandTotal, 0),
    [filteredPaidOrders]
  );

  const mockFoodCost = useMemo(
    () =>
      filteredPaidOrders.reduce(
        (s, o) =>
          s + o.items.reduce((isum, i) => isum + (i.costPrice || 0) * i.quantity, 0),
        0
      ),
    [filteredPaidOrders]
  );

  const totalExpenses = useMemo(
    () => filteredExpenses.reduce((s, e) => s + e.amount, 0),
    [filteredExpenses]
  );

  const estimatedProfit = totalSales - mockFoodCost - totalExpenses;

  // Item-wise aggregation
  const itemSales = useMemo(() => {
    const map = new Map<
      string,
      { id: string; nameTamil: string; nameEnglish: string; qty: number; revenue: number }
    >();
    for (const m of menuItems) {
      map.set(m.id, {
        id: m.id,
        nameTamil: m.nameTamil,
        nameEnglish: m.nameEnglish,
        qty: 0,
        revenue: 0,
      });
    }
    for (const o of filteredPaidOrders) {
      for (const item of o.items) {
        const existing = map.get(item.menuItemId);
        if (existing) {
          existing.qty += item.quantity;
          existing.revenue += item.price * item.quantity;
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [filteredPaidOrders, menuItems]);

  const topProducts = itemSales.filter((i) => i.qty > 0).slice(0, 6);
  const lowPerformingProducts = [...itemSales]
    .sort((a, b) => a.qty - b.qty)
    .slice(0, 6);

  const categorySales = useMemo(
    () => getCategorySalesBreakdown(filteredPaidOrders, menuItems, categories),
    [filteredPaidOrders, menuItems, categories]
  );

  const staffSales = useMemo(() => {
    const map = new Map<string, { name: string; orders: number; total: number }>();
    for (const o of filteredPaidOrders) {
      const entry = map.get(o.staffName) || {
        name: o.staffName,
        orders: 0,
        total: 0,
      };
      entry.orders += 1;
      entry.total += o.grandTotal;
      map.set(o.staffName, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.total - a.total);
  }, [filteredPaidOrders]);

  const paymentSales = useMemo(() => {
    const map: Record<string, number> = { Cash: 0, UPI: 0, Card: 0 };
    for (const o of filteredPaidOrders) {
      if (o.paymentMethod === "cash") map.Cash += o.grandTotal;
      else if (o.paymentMethod === "upi") map.UPI += o.grandTotal;
      else if (o.paymentMethod === "card") map.Card += o.grandTotal;
      else if (o.paymentMethod === "split" && o.splitDetails) {
        map.Cash += o.splitDetails.cash || 0;
        map.UPI += o.splitDetails.upi || 0;
        map.Card += o.splitDetails.card || 0;
      }
    }
    return Object.entries(map)
      .map(([name, value]) => ({ name, value }))
      .filter((x) => x.value > 0);
  }, [filteredPaidOrders]);

  const trendSeries = useMemo(
    () => (nowMs ? getDailySalesSeries(orders, period === "daily" ? 1 : 7) : []),
    [orders, period, nowMs]
  );

  const handleExportCsv = () => {
    exportToCsv(
      `nellai-kari-virundhu-sales-report-${period}.csv`,
      ["Tamil Name", "English Name", "Qty Sold", "Revenue (INR)"],
      itemSales.map((i) => [i.nameTamil, i.nameEnglish, i.qty, i.revenue])
    );
    toast.success("Exported report CSV (with Tamil UTF-8 support)!");
  };

  return (
    <AppShell requiredModule="reports">
      <div className="space-y-6">
        {/* Controls */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(["daily", "weekly", "monthly", "yearly"] as PeriodTab[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPeriod(p);
                  setFromDate("");
                  setToDate("");
                }}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer",
                  period === p && !fromDate && !toDate
                    ? "bg-[#780B0B] text-white"
                    : "bg-white border border-[#DECBAE] text-[#3D2118]"
                )}
              >
                {p} Sales
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DECBAE] text-xs"
            />
            <span className="text-xs text-[#8A7468]">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DECBAE] text-xs"
            />
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#24834A] hover:bg-[#1c6b3b] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export CSV
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4">
            <p className="text-xs text-[#8A7468]">Gross Sales ({filteredPaidOrders.length} bills)</p>
            <p className="text-2xl font-bold text-[#780B0B] mt-1">
              {formatCurrency(totalSales, cur)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4">
            <p className="text-xs text-[#8A7468]">Mock Dish Cost</p>
            <p className="text-2xl font-bold text-[#D58A20] mt-1">
              {formatCurrency(mockFoodCost, cur)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4">
            <p className="text-xs text-[#8A7468]">Operating Expenses</p>
            <p className="text-2xl font-bold text-[#D43B36] mt-1">
              {formatCurrency(totalExpenses, cur)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4">
            <p className="text-xs text-[#8A7468]">Est. Profit Summary (Mock Costs)</p>
            <p
              className={`text-2xl font-bold mt-1 ${
                estimatedProfit >= 0 ? "text-[#24834A]" : "text-[#D43B36]"
              }`}
            >
              {formatCurrency(estimatedProfit, cur)}
            </p>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5">
            <h3 className="text-sm font-bold text-[#3D2118] mb-3">
              Sales Trend
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={trendSeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BA" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 11, fill: "#8A7468" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#8A7468" }} />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), cur)} />
                  <Bar dataKey="revenue" fill="#780B0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5">
            <h3 className="text-sm font-bold text-[#3D2118] mb-3">
              Category-wise Sales
            </h3>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categorySales} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5D5BA" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#8A7468" }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={85}
                    tick={{ fontSize: 11, fill: "#3D2118" }}
                  />
                  <Tooltip formatter={(v) => formatCurrency(Number(v), cur)} />
                  <Bar dataKey="revenue" fill="#E5B928" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5">
            <h3 className="text-sm font-bold text-[#3D2118] mb-2">
              Payment-wise Sales
            </h3>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={paymentSales}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={36}
                    outerRadius={62}
                  >
                    {paymentSales.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(Number(v), cur)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1 mt-1 text-xs">
              {paymentSales.map((p, idx) => (
                <div key={p.name} className="flex justify-between">
                  <span className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                      }}
                    />
                    {p.name}
                  </span>
                  <strong>{formatCurrency(p.value, cur)}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top vs Low Products + Staff-wise Sales */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#24834A]">
              <TrendingUp className="w-4 h-4" />
              <h3 className="text-sm font-bold text-[#3D2118]">Top-Selling Products</h3>
            </div>
            <div className="space-y-2">
              {topProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex justify-between items-center p-2.5 rounded-xl bg-white border border-[#EFE3CE] text-xs"
                >
                  <div>
                    <p className="font-bold font-tamil text-[#3D2118]">{p.nameTamil}</p>
                    <p className="text-[11px] text-[#8A7468]">{p.qty} sold</p>
                  </div>
                  <span className="font-bold text-[#24834A]">
                    {formatCurrency(p.revenue, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#D58A20]">
              <TrendingDown className="w-4 h-4" />
              <h3 className="text-sm font-bold text-[#3D2118]">
                Low-Performing Products
              </h3>
            </div>
            <div className="space-y-2">
              {lowPerformingProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex justify-between items-center p-2.5 rounded-xl bg-white border border-[#EFE3CE] text-xs"
                >
                  <div>
                    <p className="font-bold font-tamil text-[#3D2118]">{p.nameTamil}</p>
                    <p className="text-[11px] text-[#8A7468]">{p.nameEnglish}</p>
                  </div>
                  <span className="font-bold text-[#8A7468]">{p.qty} sold</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 space-y-3">
            <h3 className="text-sm font-bold text-[#3D2118]">Staff-wise Sales</h3>
            <div className="space-y-2">
              {staffSales.map((s) => (
                <div
                  key={s.name}
                  className="flex justify-between items-center p-2.5 rounded-xl bg-white border border-[#EFE3CE] text-xs"
                >
                  <div>
                    <p className="font-bold text-[#3D2118]">{s.name}</p>
                    <p className="text-[11px] text-[#8A7468]">{s.orders} bills</p>
                  </div>
                  <span className="font-bold text-[#780B0B]">
                    {formatCurrency(s.total, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
