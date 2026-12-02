import type { Expense, MenuCategory, MenuItem, Order } from "@/types";
import { isSameDay } from "@/lib/utils";

export function calculateOrderTotals(
  items: { price: number; quantity: number }[],
  discountPercent: number,
  taxPercent: number,
  taxEnabled: boolean
) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const safeDiscountPct = Math.max(0, Math.min(100, discountPercent || 0));
  const discountAmount = Math.round((subtotal * safeDiscountPct) / 100);
  const taxable = Math.max(0, subtotal - discountAmount);
  const effectiveTaxPct = taxEnabled ? Math.max(0, taxPercent || 0) : 0;
  const taxAmount = Math.round((taxable * effectiveTaxPct) / 100);
  const grandTotal = taxable + taxAmount;

  return {
    subtotal,
    discountPercent: safeDiscountPct,
    discountAmount,
    taxPercent: effectiveTaxPct,
    taxAmount,
    grandTotal,
  };
}

export function getDashboardMetrics(orders: Order[], expenses: Expense[]) {
  const nowIso = new Date().toISOString();
  const todayOrders = orders.filter((o) => isSameDay(o.createdAt, nowIso));

  const completedToday = todayOrders.filter((o) => o.status === "completed");
  const pendingToday = todayOrders.filter(
    (o) => !["completed", "cancelled"].includes(o.status)
  );
  const cancelledToday = todayOrders.filter((o) => o.status === "cancelled");

  const paidToday = todayOrders.filter(
    (o) => o.paymentStatus === "paid" && o.status !== "cancelled"
  );

  const todaysSales = paidToday.reduce((sum, o) => sum + o.grandTotal, 0);
  const avgOrderValue =
    paidToday.length > 0 ? Math.round(todaysSales / paidToday.length) : 0;

  let cashCollection = 0;
  let upiCollection = 0;
  let cardCollection = 0;

  for (const order of paidToday) {
    if (order.paymentMethod === "cash") cashCollection += order.grandTotal;
    else if (order.paymentMethod === "upi") upiCollection += order.grandTotal;
    else if (order.paymentMethod === "card") cardCollection += order.grandTotal;
    else if (order.paymentMethod === "split" && order.splitDetails) {
      cashCollection += order.splitDetails.cash || 0;
      upiCollection += order.splitDetails.upi || 0;
      cardCollection += order.splitDetails.card || 0;
    }
  }

  const todayStr = nowIso.split("T")[0];
  const todaysExpenses = expenses
    .filter((e) => e.date === todayStr)
    .reduce((sum, e) => sum + e.amount, 0);

  return {
    todaysSales,
    totalOrders: todayOrders.length,
    pendingOrders: pendingToday.length,
    completedOrders: completedToday.length,
    cancelledOrders: cancelledToday.length,
    avgOrderValue,
    cashCollection,
    upiCollection,
    cardCollection,
    todaysExpenses,
    estimatedNetToday: todaysSales - todaysExpenses,
  };
}

export function getDailySalesSeries(orders: Order[], days = 7) {
  const result: Array<{
    dateLabel: string;
    dateKey: string;
    revenue: number;
    orders: number;
  }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = d.toISOString().split("T")[0];
    const dateLabel =
      i === 0
        ? "Today"
        : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

    const dayOrders = orders.filter(
      (o) =>
        isSameDay(o.createdAt, d.toISOString()) &&
        o.paymentStatus === "paid" &&
        o.status !== "cancelled"
    );

    result.push({
      dateLabel,
      dateKey,
      revenue: dayOrders.reduce((s, o) => s + o.grandTotal, 0),
      orders: dayOrders.length,
    });
  }

  return result;
}

export function getPopularItems(orders: Order[], limit = 6) {
  const map = new Map<
    string,
    { menuItemId: string; nameTamil: string; nameEnglish: string; qty: number; revenue: number }
  >();

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items) {
      const existing = map.get(item.menuItemId);
      if (existing) {
        existing.qty += item.quantity;
        existing.revenue += item.price * item.quantity;
      } else {
        map.set(item.menuItemId, {
          menuItemId: item.menuItemId,
          nameTamil: item.nameTamil,
          nameEnglish: item.nameEnglish,
          qty: item.quantity,
          revenue: item.price * item.quantity,
        });
      }
    }
  }

  return Array.from(map.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export function getCategorySalesBreakdown(
  orders: Order[],
  menuItems: MenuItem[],
  categories: MenuCategory[]
) {
  const itemCatMap = new Map<string, string>();
  for (const m of menuItems) itemCatMap.set(m.id, m.categoryId);

  const catTotals = new Map<string, { name: string; revenue: number; count: number }>();
  for (const c of categories) {
    catTotals.set(c.id, { name: c.nameTamil, revenue: 0, count: 0 });
  }

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items) {
      const catId = itemCatMap.get(item.menuItemId);
      if (!catId) continue;
      const entry = catTotals.get(catId);
      if (entry) {
        entry.revenue += item.price * item.quantity;
        entry.count += item.quantity;
      }
    }
  }

  return Array.from(catTotals.values()).filter((c) => c.revenue > 0);
}
