"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightLeft,
  Edit,
  Plus,
  Receipt,
  Trash2,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { TableStatusBadge, OrderStatusBadge } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn, formatCurrency } from "@/lib/utils";
import type { RestaurantTable, TableStatus } from "@/types";
import { toast } from "sonner";

const SECTIONS = ["All", "Main Hall", "AC Family Room", "Outer Courtyard"] as const;

export default function TablesPage() {
  const tables = useErpStore((s) => s.tables);
  const orders = useErpStore((s) => s.orders);
  const settings = useErpStore((s) => s.settings);
  const addTable = useErpStore((s) => s.addTable);
  const updateTable = useErpStore((s) => s.updateTable);
  const deleteTable = useErpStore((s) => s.deleteTable);
  const updateTableStatus = useErpStore((s) => s.updateTableStatus);
  const transferTableOrder = useErpStore((s) => s.transferTableOrder);
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";
  const canAdd = can("tables", "add");
  const canEdit = can("tables", "edit");
  const canDelete = can("tables", "delete");

  const [sectionFilter, setSectionFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Create/Edit Table Modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<RestaurantTable | null>(null);
  const [tNumber, setTNumber] = useState("");
  const [tName, setTName] = useState("");
  const [tCap, setTCap] = useState(4);
  const [tSection, setTSection] = useState<RestaurantTable["section"]>("Main Hall");

  // Inspect Table Modal
  const [activeTable, setActiveTable] = useState<RestaurantTable | null>(null);
  const [reserveName, setReserveName] = useState("");
  const [transferTargetId, setTransferTargetId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<RestaurantTable | null>(null);

  const counts = useMemo(() => {
    return {
      total: tables.length,
      available: tables.filter((t) => t.status === "available").length,
      occupied: tables.filter((t) => t.status === "occupied").length,
      reserved: tables.filter((t) => t.status === "reserved").length,
      cleaning: tables.filter((t) => t.status === "cleaning").length,
    };
  }, [tables]);

  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      if (sectionFilter !== "All" && t.section !== sectionFilter) return false;
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      return true;
    });
  }, [tables, sectionFilter, statusFilter]);

  const openCreateModal = () => {
    setEditingTable(null);
    setTNumber(`T-${String(tables.length + 1).padStart(2, "0")}`);
    setTName(`Table ${tables.length + 1}`);
    setTCap(4);
    setTSection("Main Hall");
    setFormOpen(true);
  };

  const openEditModal = (tbl: RestaurantTable) => {
    setEditingTable(tbl);
    setTNumber(tbl.tableNumber);
    setTName(tbl.name);
    setTCap(tbl.capacity);
    setTSection(tbl.section);
    setFormOpen(true);
  };

  const handleSaveTable = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tNumber.trim() || !tName.trim()) {
      toast.error("Table number and name are required.");
      return;
    }
    if (editingTable) {
      const res = updateTable(editingTable.id, {
        tableNumber: tNumber.trim(),
        name: tName.trim(),
        capacity: Number(tCap) || 4,
        section: tSection,
      });
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success(`Updated ${tNumber}`);
    } else {
      const res = addTable({
        tableNumber: tNumber.trim(),
        name: tName.trim(),
        capacity: Number(tCap) || 4,
        section: tSection,
        status: "available",
      });
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success(`Created table ${tNumber}`);
    }
    setFormOpen(false);
  };

  const inspectedOrder = activeTable?.currentOrderId
    ? orders.find((o) => o.id === activeTable.currentOrderId)
    : undefined;

  const availableTargets = tables.filter(
    (t) => t.status === "available" && t.id !== activeTable?.id
  );

  return (
    <AppShell requiredModule="tables">
      <div className="space-y-5">
        {/* Summary & Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { key: "all", label: "All Tables", val: counts.total, color: "bg-white text-[#3D2118]" },
            { key: "available", label: "Available", val: counts.available, color: "bg-[#24834A]/10 text-[#24834A]" },
            { key: "occupied", label: "Occupied", val: counts.occupied, color: "bg-[#780B0B]/10 text-[#780B0B]" },
            { key: "reserved", label: "Reserved", val: counts.reserved, color: "bg-[#E5B928]/25 text-[#7D5505]" },
            { key: "cleaning", label: "Cleaning", val: counts.cleaning, color: "bg-[#8A7468]/15 text-[#5D4B41]" },
          ].map((c) => (
            <button
              key={c.key}
              type="button"
              onClick={() => setStatusFilter(c.key)}
              className={cn(
                "rounded-2xl border p-3.5 text-left transition-all cursor-pointer",
                statusFilter === c.key
                  ? "border-[#780B0B] ring-2 ring-[#780B0B]/20"
                  : "border-[#E5D5BA]",
                c.color
              )}
            >
              <p className="text-xs font-medium opacity-80">{c.label}</p>
              <p className="text-2xl font-bold mt-0.5">{c.val}</p>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4">
          <div className="flex flex-wrap items-center gap-2">
            {SECTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={cn(
                  "px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                  sectionFilter === sec
                    ? "bg-[#780B0B] text-white"
                    : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                )}
              >
                {sec}
              </button>
            ))}
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E5B928]" />
              Add Table
            </button>
          )}
        </div>

        {/* Visual Floor Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredTables.map((tbl) => {
            const ord = tbl.currentOrderId
              ? orders.find((o) => o.id === tbl.currentOrderId)
              : undefined;

            const borderAccent =
              tbl.status === "occupied"
                ? "border-[#780B0B]/50 bg-[#780B0B]/[0.03]"
                : tbl.status === "reserved"
                ? "border-[#D58A20]/50 bg-[#E5B928]/10"
                : tbl.status === "cleaning"
                ? "border-[#8A7468]/40 bg-[#8A7468]/5"
                : "border-[#24834A]/40 bg-[#FFF9EF]";

            return (
              <div
                key={tbl.id}
                onClick={() => {
                  setActiveTable(tbl);
                  setReserveName(tbl.reservedFor || "");
                  setTransferTargetId("");
                }}
                className={cn(
                  "rounded-2xl border-2 p-4 shadow-xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3",
                  borderAccent
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold text-[#8A7468]">
                      {tbl.section}
                    </span>
                    <h3 className="text-lg font-bold text-[#3D2118]">
                      {tbl.tableNumber} • {tbl.name}
                    </h3>
                  </div>
                  <TableStatusBadge status={tbl.status} />
                </div>

                <div className="flex items-center gap-2 text-xs text-[#8A7468]">
                  <Users className="w-3.5 h-3.5" />
                  <span>Capacity: {tbl.capacity} guests</span>
                </div>

                {ord ? (
                  <div className="p-2.5 rounded-xl bg-white border border-[#EFE3CE] space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#780B0B]">{ord.billNumber}</span>
                      <OrderStatusBadge status={ord.status} />
                    </div>
                    <p className="text-xs font-bold text-[#3D2118]">
                      {formatCurrency(ord.grandTotal, cur)} • {ord.items.length} items
                    </p>
                  </div>
                ) : tbl.status === "reserved" && tbl.reservedFor ? (
                  <div className="p-2.5 rounded-xl bg-white border border-[#EFE3CE] text-xs text-[#7D5505] font-medium">
                    Reserved: {tbl.reservedFor}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-white/70 border border-dashed border-[#DECBAE] text-xs text-[#8A7468]">
                    {tbl.status === "cleaning"
                      ? "Awaiting cleaning clearance"
                      : "Ready to assign order"}
                  </div>
                )}

                <div
                  className="flex items-center justify-between pt-2 border-t border-[#EFE3CE]"
                  onClick={(e) => e.stopPropagation()}
                >
                  {can("pos") ? (
                    <Link
                      href={`/erp/pos?tableId=${tbl.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780B0B] hover:underline"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      {ord ? "Bill / Add Items" : "Assign Order"}
                    </Link>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-1">
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => openEditModal(tbl)}
                        className="p-1.5 rounded-lg hover:bg-white text-[#8A7468] hover:text-[#3D2118]"
                        title="Edit table"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tbl)}
                        className="p-1.5 rounded-lg hover:bg-[#D43B36]/10 text-[#D43B36]"
                        title="Delete table"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inspect & Manage Table Modal */}
      <Modal
        open={Boolean(activeTable)}
        onClose={() => setActiveTable(null)}
        title={
          activeTable ? `${activeTable.tableNumber} — ${activeTable.name}` : "Table"
        }
        subtitle={
          activeTable
            ? `${activeTable.section} • ${activeTable.capacity} Seats`
            : ""
        }
        maxWidth="md"
      >
        {activeTable && (
          <div className="space-y-5">
            {canEdit && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#3D2118]">Change Table Status</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    ["available", "occupied", "reserved", "cleaning"] as TableStatus[]
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        const res = updateTableStatus(
                          activeTable.id,
                          st,
                          st === "reserved" ? reserveName || "Walk-in Guest" : undefined
                        );
                        if (!res.ok) return toast.error(res.error || "Permission denied");
                        setActiveTable({ ...activeTable, status: st });
                        toast.success(`Table marked ${st}`);
                      }}
                      className={cn(
                        "py-2 px-2.5 rounded-xl border text-xs font-bold capitalize cursor-pointer",
                        activeTable.status === st
                          ? "bg-[#780B0B] text-white border-[#780B0B]"
                          : "bg-white text-[#3D2118] border-[#DECBAE]"
                      )}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={reserveName}
                  onChange={(e) => setReserveName(e.target.value)}
                  placeholder="Reservation guest name (if Reserved)"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs mt-2"
                />
              </div>
            )}

            {inspectedOrder && (
              <div className="p-4 rounded-xl bg-white border border-[#EFE3CE] space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#780B0B]">
                      Active Order: {inspectedOrder.billNumber}
                    </p>
                    <p className="text-xs text-[#8A7468]">
                      Waiter: {inspectedOrder.staffName}
                    </p>
                  </div>
                  <OrderStatusBadge status={inspectedOrder.status} />
                </div>

                <div className="divide-y divide-[#F6EBD5] text-xs">
                  {inspectedOrder.items.map((item) => (
                    <div key={item.id} className="py-1.5 flex justify-between">
                      <span className="font-tamil">
                        {item.nameTamil} × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        {formatCurrency(item.price * item.quantity, cur)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#EFE3CE] text-sm font-bold text-[#3D2118]">
                  <span>Total</span>
                  <span>{formatCurrency(inspectedOrder.grandTotal, cur)}</span>
                </div>

                {/* Transfer Order between Tables */}
                {canEdit && availableTargets.length > 0 && (
                  <div className="pt-3 border-t border-[#EFE3CE] space-y-2">
                    <p className="text-xs font-bold text-[#3D2118] flex items-center gap-1.5">
                      <ArrowRightLeft className="w-3.5 h-3.5 text-[#780B0B]" />
                      Transfer Order to Another Table
                    </p>
                    <div className="flex gap-2">
                      <select
                        value={transferTargetId}
                        onChange={(e) => setTransferTargetId(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl bg-[#FFF9EF] border border-[#DECBAE] text-xs"
                      >
                        <option value="">-- Choose available table --</option>
                        {availableTargets.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.tableNumber} ({t.name} • {t.capacity} seats)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!transferTargetId) return;
                          const res = transferTableOrder(
                            activeTable.id,
                            transferTargetId
                          );
                          if (!res.ok) return toast.error(res.error || "Transfer failed");
                          toast.success("Order transferred to new table!");
                          setActiveTable(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#E5B928] text-[#3D2118] text-xs font-bold cursor-pointer"
                      >
                        Transfer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2">
              {can("pos") && (
                <Link
                  href={`/erp/pos?tableId=${activeTable.id}`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold"
                >
                  <UtensilsCrossed className="w-3.5 h-3.5" />
                  Open in POS Billing
                </Link>
              )}
              <button
                type="button"
                onClick={() => setActiveTable(null)}
                className="px-4 py-2 rounded-xl border border-[#DECBAE] bg-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Table Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingTable ? "Edit Table" : "Add New Dining Table"}
        maxWidth="sm"
      >
        <form onSubmit={handleSaveTable} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Table Number</label>
            <input
              type="text"
              value={tNumber}
              onChange={(e) => setTNumber(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Display Name</label>
            <input
              type="text"
              value={tName}
              onChange={(e) => setTName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Capacity</label>
              <input
                type="number"
                min={1}
                max={24}
                value={tCap}
                onChange={(e) => setTCap(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Section</label>
              <select
                value={tSection}
                onChange={(e) =>
                  setTSection(e.target.value as RestaurantTable["section"])
                }
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                <option value="Main Hall">Main Hall</option>
                <option value="AC Family Room">AC Family Room</option>
                <option value="Outer Courtyard">Outer Courtyard</option>
              </select>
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
              {editingTable ? "Update Table" : "Create Table"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteTable(deleteTarget.id);
          if (res.ok) toast.success(`Deleted ${deleteTarget.tableNumber}`);
          else toast.error(res.error || "Cannot delete table");
        }}
        title="Delete Table?"
        message={`Delete ${deleteTarget?.tableNumber} (${deleteTarget?.name})?`}
        confirmLabel="Delete Table"
      />
    </AppShell>
  );
}
