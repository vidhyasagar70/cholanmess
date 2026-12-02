"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  CheckSquare,
  Edit3,
  Eye,
  KeyRound,
  Plus,
  Search,
  Shield,
  Square,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { ALL_MODULE_IDS, MODULES_META } from "@/lib/permissions";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { cn, formatDate } from "@/lib/utils";
import type { AccountType, ModuleId, StaffMember } from "@/types";
import { toast } from "sonner";

const staffSchema = z.object({
  name: z.string().min(2, "Staff name is required"),
  employeeId: z.string().min(2, "Employee ID is required"),
  mobile: z.string().min(8, "Enter valid mobile number"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(4, "Password must be at least 4 characters"),
  accountType: z.enum(["super_admin", "staff"]),
  joiningDate: z.string().min(1, "Joining date is required"),
  status: z.enum(["active", "inactive"]),
});

type StaffFormValues = z.infer<typeof staffSchema>;

export default function StaffManagementPage() {
  const staff = useErpStore((s) => s.staff);
  const addStaff = useErpStore((s) => s.addStaff);
  const updateStaff = useErpStore((s) => s.updateStaff);
  const deleteStaff = useErpStore((s) => s.deleteStaff);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | AccountType>("all");
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [selectedModules, setSelectedModules] = useState<ModuleId[]>([
    "dashboard",
    "pos",
    "orders",
    "tables",
  ]);
  const [profileMember, setProfileMember] = useState<StaffMember | null>(null);
  const [resetPwdMember, setResetPwdMember] = useState<StaffMember | null>(null);
  const [newPwd, setNewPwd] = useState("password123");
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffSchema),
  });

  const watchedAccountType = watch("accountType");

  const filteredStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return staff.filter((m) => {
      if (typeFilter !== "all" && m.accountType !== typeFilter) return false;
      if (q) {
        const hit =
          m.name.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q) ||
          m.employeeId.toLowerCase().includes(q) ||
          m.mobile.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [staff, typeFilter, search]);

  const openAddModal = () => {
    setEditingMember(null);
    setSelectedModules(["pos", "orders"]);
    reset({
      name: "",
      employeeId: `NKV-${String(staff.length + 1).padStart(3, "0")}`,
      mobile: "9842100099",
      email: "",
      password: "password123",
      accountType: "staff",
      joiningDate: new Date().toISOString().split("T")[0],
      status: "active",
    });
    setFormOpen(true);
  };

  const openEditModal = (m: StaffMember) => {
    setEditingMember(m);
    setSelectedModules([...m.allowedModules]);
    reset({
      name: m.name,
      employeeId: m.employeeId,
      mobile: m.mobile,
      email: m.email,
      password: m.password,
      accountType: m.accountType,
      joiningDate: m.joiningDate,
      status: m.status,
    });
    setFormOpen(true);
  };

  const toggleModule = (modId: ModuleId) => {
    setSelectedModules((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const onSubmit = (values: StaffFormValues) => {
    if (values.accountType === "staff" && selectedModules.length === 0) {
      toast.error("Select at least one menu module for this staff account.");
      return;
    }

    const finalModules =
      values.accountType === "super_admin" ? ALL_MODULE_IDS : selectedModules;

    if (editingMember) {
      const res = updateStaff(editingMember.id, {
        ...values,
        allowedModules: finalModules,
      });
      if (!res.ok) return toast.error(res.error || "Unable to update account");
      toast.success(`Updated account for ${values.name}`);
    } else {
      const res = addStaff({
        ...values,
        allowedModules: finalModules,
      });
      if (!res.ok) return toast.error(res.error || "Unable to create staff account");
      toast.success(`Created staff account: ${values.email}`);
    }
    setFormOpen(false);
  };

  return (
    <AppShell requiredModule="staff">
      <div className="space-y-5">
        {/* Header & Search */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-3 flex-1">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search staff by name, email, employee ID, or mobile..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | AccountType)
              }
              className="px-3.5 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold"
            >
              <option value="all">All Accounts ({staff.length})</option>
              <option value="super_admin">Super Admin</option>
              <option value="staff">Staff Accounts</option>
            </select>
          </div>

          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 text-[#E5B928]" />
            Create Staff Account
          </button>
        </div>

        {/* Info Banner */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] px-4 py-3 text-xs text-[#3D2118] flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Menu-Based Access Control:</strong> Assign one or more menus to
            any staff account. Staff members receive full access inside their assigned
            menus, while Super Admin always has unrestricted access.
          </span>
        </div>

        {/* Staff Accounts Table */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                  <th className="py-3.5 px-4">Staff Account</th>
                  <th className="py-3.5 px-4">Email Login</th>
                  <th className="py-3.5 px-4">Account Type</th>
                  <th className="py-3.5 px-4">Assigned Menus</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE3CE] text-xs">
                {filteredStaff.map((member) => {
                  const isAdmin = member.accountType === "super_admin";
                  return (
                    <tr key={member.id} className="hover:bg-white/70">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-[#3D2118]">{member.name}</p>
                        <p className="text-[11px] text-[#8A7468]">
                          {member.employeeId} • {member.mobile}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#780B0B]">
                        {member.email}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white",
                            isAdmin ? "bg-[#780B0B]" : "bg-[#3D2118]"
                          )}
                        >
                          {isAdmin && <Shield className="w-3 h-3 text-[#E5B928]" />}
                          {isAdmin ? "Super Admin" : "Staff Account"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-md">
                        {isAdmin ? (
                          <span className="text-[11px] font-semibold text-[#24834A]">
                            All Modules (Unrestricted)
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {member.allowedModules.map((modId) => {
                              const meta = MODULES_META.find((m) => m.id === modId);
                              return (
                                <span
                                  key={modId}
                                  className="px-2 py-0.5 rounded-md bg-white border border-[#DECBAE] text-[10px] font-semibold text-[#3D2118]"
                                >
                                  {meta?.label || modId}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            const nextStatus =
                              member.status === "active" ? "inactive" : "active";
                            const res = updateStaff(member.id, { status: nextStatus });
                            if (!res.ok) toast.error(res.error || "Unable to update status");
                            else toast.info(`${member.name} marked ${nextStatus}`);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer",
                            member.status === "active"
                              ? "bg-[#24834A]/15 text-[#24834A]"
                              : "bg-[#D43B36]/15 text-[#D43B36]"
                          )}
                        >
                          {member.status === "active" ? (
                            <UserCheck className="w-3 h-3" />
                          ) : (
                            <UserX className="w-3 h-3" />
                          )}
                          {member.status}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setProfileMember(member)}
                            title="View Staff Details"
                            className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(member)}
                            title="Edit Staff & Menu Access"
                            className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetPwdMember(member);
                              setNewPwd("password123");
                            }}
                            title="Reset Password"
                            className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#D58A20] text-[#D58A20] cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(member)}
                            title="Delete Account"
                            className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] hover:bg-[#D43B36]/20 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create / Edit Staff Account & Menu Access Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingMember
            ? `Edit Account • ${editingMember.name}`
            : "Create Staff Account"
        }
        subtitle="Enter staff login details and check the menus they are allowed to access"
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Staff Name *</label>
              <input
                type="text"
                {...register("name")}
                placeholder="e.g. Cashier 02"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
              {errors.name && (
                <p className="text-[11px] text-[#D43B36] mt-0.5">{errors.name.message}</p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address *</label>
              <input
                type="email"
                {...register("email")}
                placeholder="e.g. cashier02@demo.com"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
              {errors.email && (
                <p className="text-[11px] text-[#D43B36] mt-0.5">
                  {errors.email.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Password *</label>
              <input
                type="text"
                {...register("password")}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
              {errors.password && (
                <p className="text-[11px] text-[#D43B36] mt-0.5">
                  {errors.password.message}
                </p>
              )}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Employee ID</label>
              <input
                type="text"
                {...register("employeeId")}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <input
                type="text"
                {...register("mobile")}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Account Type</label>
              <select
                {...register("accountType")}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-semibold"
              >
                <option value="staff">Staff Account (Assigned Menus)</option>
                <option value="super_admin">Super Admin (Full Access)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Joining Date</label>
              <input
                type="date"
                {...register("joiningDate")}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select
                {...register("status")}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* Menu Access Checkboxes */}
          <div className="rounded-2xl bg-white border border-[#E5D5BA] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[#3D2118]">
                  Assigned Menu Access (One Permission per Module)
                </h4>
                <p className="text-[11px] text-[#8A7468]">
                  {watchedAccountType === "super_admin"
                    ? "Super Admin has unrestricted access to all modules."
                    : "Staff gets full working access inside every checked module."}
                </p>
              </div>
              {watchedAccountType !== "super_admin" && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedModules(ALL_MODULE_IDS)}
                    className="px-2.5 py-1 rounded-lg bg-[#F6EBD5] text-[11px] font-semibold text-[#3D2118] cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedModules(["dashboard", "pos", "orders", "tables"])
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#24834A]/15 text-[11px] font-semibold text-[#24834A] cursor-pointer"
                  >
                    Cashier Preset
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedModules(["kitchen"])}
                    className="px-2.5 py-1 rounded-lg bg-[#D58A20]/15 text-[11px] font-semibold text-[#9A5F0D] cursor-pointer"
                  >
                    Kitchen Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedModules([])}
                    className="px-2.5 py-1 rounded-lg bg-gray-100 text-[11px] font-semibold text-gray-600 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {MODULES_META.map((mod) => {
                const isChecked =
                  watchedAccountType === "super_admin" ||
                  selectedModules.includes(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    disabled={watchedAccountType === "super_admin"}
                    onClick={() => toggleModule(mod.id)}
                    className={cn(
                      "flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-all",
                      isChecked
                        ? "bg-[#780B0B]/10 border-[#780B0B] text-[#3D2118]"
                        : "bg-[#FFF9EF] border-[#EFE3CE] text-[#8A7468]",
                      watchedAccountType === "super_admin"
                        ? "opacity-75 cursor-not-allowed"
                        : "cursor-pointer hover:border-[#780B0B]"
                    )}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-4 h-4 text-[#780B0B] shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-[#8A7468] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{mod.label}</p>
                      <p className="text-[10px] font-tamil truncate">{mod.labelTamil}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE3CE]">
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
              {editingMember ? "Save Account Changes" : "Create Staff Account"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Staff Profile Modal */}
      <Modal
        open={Boolean(profileMember)}
        onClose={() => setProfileMember(null)}
        title={profileMember?.name || "Staff Profile"}
        subtitle={profileMember?.email || ""}
        maxWidth="md"
      >
        {profileMember && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-white border border-[#EFE3CE]">
              <div>
                <span className="text-[#8A7468]">Account Type</span>
                <p className="font-bold text-[#780B0B] mt-0.5">
                  {profileMember.accountType === "super_admin"
                    ? "Super Admin (Unrestricted)"
                    : "Staff Account"}
                </p>
              </div>
              <div>
                <span className="text-[#8A7468]">Employee ID</span>
                <p className="font-bold mt-0.5">{profileMember.employeeId}</p>
              </div>
              <div>
                <span className="text-[#8A7468]">Joining Date</span>
                <p className="font-bold mt-0.5">
                  {formatDate(profileMember.joiningDate)}
                </p>
              </div>
              <div>
                <span className="text-[#8A7468]">Demo Password</span>
                <p className="font-mono font-bold mt-0.5">{profileMember.password}</p>
              </div>
            </div>

            <div>
              <p className="font-bold text-[#3D2118] mb-2">Assigned Menu Access</p>
              <div className="grid grid-cols-2 gap-2">
                {MODULES_META.map((mod) => {
                  const hasAccess =
                    profileMember.accountType === "super_admin" ||
                    profileMember.allowedModules.includes(mod.id);
                  return (
                    <div
                      key={mod.id}
                      className="p-2.5 rounded-xl bg-white border border-[#EFE3CE] flex items-center justify-between"
                    >
                      <span className="font-semibold">{mod.label}</span>
                      <span
                        className={cn(
                          "text-[10px] font-bold uppercase",
                          hasAccess ? "text-[#24834A]" : "text-[#8A7468]"
                        )}
                      >
                        {hasAccess ? "Allowed" : "No Access"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Reset Password Modal */}
      <Modal
        open={Boolean(resetPwdMember)}
        onClose={() => setResetPwdMember(null)}
        title={`Reset Password • ${resetPwdMember?.name || ""}`}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <input
            type="text"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
            placeholder="New password"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setResetPwdMember(null)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!resetPwdMember || newPwd.length < 4) {
                  toast.error("Password must be at least 4 characters.");
                  return;
                }
                const res = updateStaff(resetPwdMember.id, { password: newPwd });
                if (!res.ok) toast.error(res.error || "Unable to reset password");
                else {
                  toast.success(`Password updated for ${resetPwdMember.email}`);
                  setResetPwdMember(null);
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              Update Password
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const res = deleteStaff(deleteTarget.id);
          if (res.ok) toast.success(`Removed ${deleteTarget.name}`);
          else toast.error(res.error || "Unable to delete staff account");
        }}
        title="Delete Staff Account?"
        message={`Remove ${deleteTarget?.name} (${deleteTarget?.email})?`}
        confirmLabel="Delete Account"
      />
    </AppShell>
  );
}
