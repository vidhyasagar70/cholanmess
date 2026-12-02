"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownUp,
  Edit3,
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
import type { Ingredient, InventoryUnit } from "@/types";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

const UNITS: InventoryUnit[] = ["kg", "g", "L", "ml", "pcs", "pack"];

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
  const [lowOnly, setLowOnly] = useState(false);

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

  const lowStockItems = useMemo(
    () => ingredients.filter((i) => i.currentStock <= i.minStockLevel),
    [ingredients]
  );

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ingredients.filter((i) => {
      if (lowOnly && i.currentStock > i.minStockLevel) return false;
      if (q) {
        const hit =
          i.name.toLowerCase().includes(q) ||
          i.nameTamil.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [ingredients, lowOnly, search]);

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

  const totalStockValue = useMemo(
    () =>
      ingredients.reduce((sum, i) => sum + i.currentStock * i.purchasePrice, 0),
    [ingredients]
  );

  return (
    <AppShell requiredModule="inventory">
      <div className="space-y-5">
        {/* Low Stock Banner */}
        {lowStockItems.length > 0 && (
          <div className="rounded-2xl bg-[#D58A20]/15 border border-[#D58A20]/40 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertTriangle className="w-5 h-5 text-[#9A5F0D] shrink-0" />
              <div className="text-xs text-[#3D2118]">
                <strong className="font-bold">
                  {lowStockItems.length} ingredient(s) below minimum stock threshold:
                </strong>{" "}
                <span className="font-tamil">
                  {lowStockItems.map((i) => `${i.nameTamil} (${i.currentStock} ${i.unit})`).join(", ")}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setLowOnly((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-white border border-[#D58A20]/40 text-xs font-bold text-[#9A5F0D] cursor-pointer"
            >
              {lowOnly ? "Show All Items" : "Filter Low Stock"}
            </button>
          </div>
        )}

        {/* Controls & Summary */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("stock")}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
                tab === "stock"
                  ? "bg-[#780B0B] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118]"
              )}
            >
              <Package className="w-4 h-4" />
              Ingredients ({ingredients.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("movements")}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
                tab === "movements"
                  ? "bg-[#780B0B] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118]"
              )}
            >
              <History className="w-4 h-4" />
              Stock Movements ({stockMovements.length})
            </button>
            <span className="px-3 py-1.5 rounded-xl bg-white border border-[#EFE3CE] text-xs font-semibold text-[#3D2118]">
              Est. Inventory Value:{" "}
              <strong className="text-[#780B0B]">
                {formatCurrency(totalStockValue, cur)}
              </strong>
            </span>
          </div>

          {canAdd && (
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E5B928]" />
              Add Ingredient
            </button>
          )}
        </div>

        {tab === "stock" ? (
          <div className="space-y-4">
            <div className="relative max-w-md">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ingredient in Tamil or English..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil"
              />
            </div>

            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                      <th className="py-3 px-4">Ingredient</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Current Stock</th>
                      <th className="py-3 px-4">Min Alert</th>
                      <th className="py-3 px-4">Purchase Rate</th>
                      <th className="py-3 px-4">Stock Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3CE] text-xs">
                    {filteredIngredients.map((ing) => {
                      const isLow = ing.currentStock <= ing.minStockLevel;
                      return (
                        <tr key={ing.id} className="hover:bg-white/70">
                          <td className="py-3 px-4">
                            <p className="font-bold text-[#3D2118] font-tamil">
                              {ing.nameTamil}
                            </p>
                            <p className="text-[11px] text-[#8A7468]">{ing.name}</p>
                          </td>
                          <td className="py-3 px-4">{ing.category}</td>
                          <td className="py-3 px-4 font-bold text-sm text-[#3D2118]">
                            {ing.currentStock} {ing.unit}
                          </td>
                          <td className="py-3 px-4 text-[#8A7468]">
                            {ing.minStockLevel} {ing.unit}
                          </td>
                          <td className="py-3 px-4 font-semibold">
                            {formatCurrency(ing.purchasePrice, cur)} / {ing.unit}
                          </td>
                          <td className="py-3 px-4">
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
          </div>
        ) : (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="p-3 bg-white border-b border-[#EFE3CE] text-xs text-[#8A7468]">
              Note: Stock movements reflect manual procurements, kitchen issues, and audit adjustments.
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
                  {stockMovements.map((m) => (
                    <tr key={m.id} className="hover:bg-white/70">
                      <td className="py-3 px-4 text-[#8A7468]">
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
                        {m.type === "in" ? `+${m.quantity}` : m.type === "out" ? `-${m.quantity}` : m.quantity}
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
