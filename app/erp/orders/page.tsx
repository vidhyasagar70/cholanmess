"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  Plus,
  Printer,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { cn, formatCurrency, formatDate, formatTime } from "@/lib/utils";
import type { Order, OrderStatus, PaymentMethod } from "@/types";
import { OrderStatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReceiptModal } from "@/components/pos/receipt-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

type OrderTab = "active" | "completed" | "cancelled";

const STATUS_FLOW: OrderStatus[] = [
  "new",
  "confirmed",
  "preparing",
  "ready",
  "served",
  "completed",
];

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

  const [tab, setTab] = useState<OrderTab>("active");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [settleOrder, setSettleOrder] = useState<Order | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [addItemId, setAddItemId] = useState<string>("");

  const counts = useMemo(() => {
    const active = orders.filter(
      (o) => !["completed", "cancelled"].includes(o.status)
    ).length;
    const completed = orders.filter((o) => o.status === "completed").length;
    const cancelled = orders.filter((o) => o.status === "cancelled").length;
    return { active, completed, cancelled };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (tab === "active" && ["completed", "cancelled"].includes(o.status))
        return false;
      if (tab === "completed" && o.status !== "completed") return false;
      if (tab === "cancelled" && o.status !== "cancelled") return false;
      if (typeFilter !== "all" && o.orderType !== typeFilter) return false;
      if (q) {
        const hit =
          o.billNumber.toLowerCase().includes(q) ||
          (o.tableNumber || "").toLowerCase().includes(q) ||
          o.staffName.toLowerCase().includes(q) ||
          o.items.some(
            (i) =>
              i.nameTamil.toLowerCase().includes(q) ||
              i.nameEnglish.toLowerCase().includes(q)
          );
        if (!hit) return false;
      }
      return true;
    });
  }, [orders, tab, typeFilter, search]);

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

  return (
    <AppShell requiredModule="orders">
      <div className="space-y-5">
        {/* Top Controls & Tabs */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: "active", label: `Active Orders (${counts.active})` },
                  { id: "completed", label: `Completed (${counts.completed})` },
                  { id: "cancelled", label: `Cancelled (${counts.cancelled})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                    tab === t.id
                      ? "bg-[#780B0B] text-white shadow-xs"
                      : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {canAdd && can("pos") && (
              <Link
                href="/erp/pos"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold shadow-xs"
              >
                <Plus className="w-4 h-4 text-[#E5B928]" />
                Create Order in POS
              </Link>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Bill #, Table, Staff, or Tamil/English item..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil focus:outline-none focus:border-[#780B0B]"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118]"
            >
              <option value="all">All Order Types</option>
              <option value="dine-in">Dine-in</option>
              <option value="takeaway">Takeaway</option>
              <option value="parcel">Parcel</option>
            </select>
          </div>
        </div>

        {/* Orders Table */}
        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No orders match this filter"
            description="Orders created in POS or assigned to tables will appear here immediately."
          />
        ) : (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Date &amp; Time</th>
                    <th className="py-3.5 px-4">Type / Table</th>
                    <th className="py-3.5 px-4">Items (Tamil)</th>
                    <th className="py-3.5 px-4">Total</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Staff</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3CE] text-xs">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-white/70 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[#780B0B]">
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
                      <td className="py-3.5 px-4">
                        <span className="capitalize font-semibold text-[#3D2118]">
                          {ord.orderType}
                        </span>
                        {ord.tableNumber && (
                          <span className="block text-[11px] text-[#780B0B] font-bold">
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
                      <td className="py-3.5 px-4 font-bold text-[#3D2118]">
                        {formatCurrency(ord.grandTotal, cur)}
                      </td>
                      <td className="py-3.5 px-4">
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
                      <td className="py-3.5 px-4">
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
            ? `${selectedOrder.orderType.toUpperCase()} ${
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
