"use client";

import React, { useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2, Wallet } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { useAuth } from "@/hooks/use-auth";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Expense, ExpenseCategory, ExpensePaymentMode } from "@/types";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "sonner";

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  "Meat & Seafood",
  "Groceries & Spices",
  "Vegetables & Dairy",
  "Gas & Fuel",
  "Staff Salary",
  "Electricity & Water",
  "Packaging",
  "Maintenance",
  "Other",
];

const PAY_MODES: ExpensePaymentMode[] = ["cash", "upi", "bank", "card"];

export default function ExpensesPage() {
  const expenses = useErpStore((s) => s.expenses);
  const settings = useErpStore((s) => s.settings);
  const addExpense = useErpStore((s) => s.addExpense);
  const updateExpense = useErpStore((s) => s.updateExpense);
  const deleteExpense = useErpStore((s) => s.deleteExpense);
  const { user } = useAuth();
  const { can } = usePermissions();

  const cur = settings.currencySymbol || "₹";
  const canAdd = can("expenses", "add");
  const canEdit = can("expenses", "edit");
  const canDelete = can("expenses", "delete");

  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState<Expense | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Meat & Seafood");
  const [amount, setAmount] = useState(500);
  const [todayStr, setTodayStr] = useState("");
  const [date, setDate] = useState("");
  const [paymentMode, setPaymentMode] = useState<ExpensePaymentMode>("cash");
  const [description, setDescription] = useState("");

  React.useEffect(() => {
    const id = setTimeout(() => {
      const t = new Date().toISOString().split("T")[0];
      setTodayStr(t);
      setDate((prev) => prev || t);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (catFilter !== "all" && e.category !== catFilter) return false;
      if (fromDate && e.date < fromDate) return false;
      if (toDate && e.date > toDate) return false;
      if (q) {
        const hit =
          e.title.toLowerCase().includes(q) ||
          e.description.toLowerCase().includes(q) ||
          e.addedBy.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [expenses, catFilter, fromDate, toDate, search]);

  const totalFiltered = useMemo(
    () => filtered.reduce((s, e) => s + e.amount, 0),
    [filtered]
  );

  const todayTotal = useMemo(
    () =>
      todayStr
        ? expenses
            .filter((e) => e.date === todayStr)
            .reduce((s, e) => s + e.amount, 0)
        : 0,
    [expenses, todayStr]
  );

  const openAdd = () => {
    setEditingExp(null);
    setTitle("");
    setCategory("Meat & Seafood");
    setAmount(1000);
    setDate(todayStr);
    setPaymentMode("cash");
    setDescription("");
    setModalOpen(true);
  };

  const openEdit = (exp: Expense) => {
    setEditingExp(exp);
    setTitle(exp.title);
    setCategory(exp.category);
    setAmount(exp.amount);
    setDate(exp.date);
    setPaymentMode(exp.paymentMode);
    setDescription(exp.description);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || Number(amount) <= 0) {
      toast.error("Provide an expense name and positive amount.");
      return;
    }
    const payload = {
      title: title.trim(),
      category,
      amount: Number(amount),
      date,
      paymentMode,
      description: description.trim(),
      addedBy: user?.name || "Staff",
    };

    if (editingExp) {
      const res = updateExpense(editingExp.id, payload);
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success("Expense updated");
    } else {
      const res = addExpense(payload);
      if (!res.ok) return toast.error(res.error || "Permission denied");
      toast.success("Expense recorded");
    }
    setModalOpen(false);
  };

  return (
    <AppShell requiredModule="expenses">
      <div className="space-y-5">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
            <p className="text-xs text-[#8A7468]">Today&apos;s Expenses</p>
            <p className="text-2xl font-bold text-[#D43B36] mt-1">
              {formatCurrency(todayTotal, cur)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm">
            <p className="text-xs text-[#8A7468]">Filtered Total ({filtered.length} entries)</p>
            <p className="text-2xl font-bold text-[#780B0B] mt-1">
              {formatCurrency(totalFiltered, cur)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs text-[#8A7468]">All Recorded Expenses</p>
              <p className="text-2xl font-bold text-[#3D2118] mt-1">
                {formatCurrency(
                  expenses.reduce((s, e) => s + e.amount, 0),
                  cur
                )}
              </p>
            </div>
            {canAdd && (
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E5B928]" />
                Add Expense
              </button>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search expense title, note, or staff..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold"
          >
            <option value="all">All Categories</option>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
              title="From date"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
              title="To date"
            />
          </div>
        </div>

        {/* Table */}
        {filtered.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No expenses found"
            description="Adjust your search/date filter or record a new expense."
          />
        ) : (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                    <th className="py-3 px-4">Expense</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Mode</th>
                    <th className="py-3 px-4">Added By</th>
                    <th className="py-3 px-4">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3CE] text-xs">
                  {filtered.map((exp) => (
                    <tr key={exp.id} className="hover:bg-white/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#3D2118]">{exp.title}</p>
                        {exp.description && (
                          <p className="text-[11px] text-[#8A7468]">{exp.description}</p>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#F6EBD5] text-[#3D2118] font-semibold">
                          {exp.category}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#8A7468]">
                        {formatDate(exp.date)}
                      </td>
                      <td className="py-3 px-4 uppercase font-semibold">
                        {exp.paymentMode}
                      </td>
                      <td className="py-3 px-4 text-[#8A7468]">{exp.addedBy}</td>
                      <td className="py-3 px-4 font-bold text-[#D43B36] text-sm">
                        {formatCurrency(exp.amount, cur)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(exp)}
                              className="p-1.5 rounded-lg bg-white border border-[#DECBAE] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(exp)}
                              className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] cursor-pointer"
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingExp ? "Edit Expense" : "Record New Expense"}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Expense Name *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Fresh Goat Meat Purchase"
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              required
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Amount ({cur}) *</label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
                required
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Payment Mode</label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as ExpensePaymentMode)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm uppercase"
              >
                {PAY_MODES.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              Save Expense
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteExpense(deleteTarget.id);
          if (res.ok) toast.success("Expense deleted");
          else toast.error(res.error || "Permission denied");
        }}
        title="Delete Expense?"
        message={`Delete "${deleteTarget?.title}" (${formatCurrency(deleteTarget?.amount || 0, cur)})?`}
        confirmLabel="Delete Expense"
      />
    </AppShell>
  );
}
