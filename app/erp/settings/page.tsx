"use client";

import React, { useState } from "react";
import { Save, Settings as SettingsIcon } from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import type { AppLanguage, OrderType, RestaurantSettings } from "@/types";
import { toast } from "sonner";

export default function SettingsPage() {
  const settings = useErpStore((s) => s.settings);
  const updateSettings = useErpStore((s) => s.updateSettings);
  const { can } = usePermissions();

  const canEdit = can("settings", "edit");
  const [form, setForm] = useState<RestaurantSettings>(settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateSettings(form);
    if (!res.ok) {
      toast.error(res.error || "Permission denied: cannot update settings.");
      return;
    }
    toast.success("Nellai Kari Virundhu ERP settings saved!");
  };

  return (
    <AppShell requiredModule="settings">
      <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
        {/* Restaurant Information */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-[#EFE3CE]">
            <img
              src="/images/logo.jpg"
              alt="Hotel Logo"
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-[#E5B928] shadow-sm bg-[#580707]"
            />
            <div>
              <h2 className="text-base font-bold text-[#3D2118]">
                Restaurant Identity &amp; Contact
              </h2>
              <p className="text-xs text-[#8A7468]">
                Displayed across top navigation, login portal, and printed bills
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Hotel Name</label>
              <input
                type="text"
                value={form.hotelName}
                onChange={(e) => setForm({ ...form, hotelName: e.target.value })}
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Tamil Brand Name</label>
              <input
                type="text"
                value={form.brandNameTamil}
                onChange={(e) => setForm({ ...form, brandNameTamil: e.target.value })}
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1">Restaurant Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Contact Number</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">GSTIN</label>
              <input
                type="text"
                value={form.gstNumber}
                onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>
        </div>

        {/* Tax, Currency & Language */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-[#EFE3CE]">
            <SettingsIcon className="w-4 h-4 text-[#780B0B]" />
            <h2 className="text-base font-bold text-[#3D2118]">
              Tax, Currency &amp; Language Preferences
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Currency Symbol</label>
              <input
                type="text"
                value={form.currencySymbol}
                onChange={(e) =>
                  setForm({ ...form, currencySymbol: e.target.value })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Interface Language</label>
              <select
                value={form.language}
                onChange={(e) =>
                  setForm({ ...form, language: e.target.value as AppLanguage })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                <option value="bilingual">Bilingual (தமிழ் + English)</option>
                <option value="ta">Tamil Priority (தமிழ்)</option>
                <option value="en">English Labels</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">GST Tax Rate (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                step="0.5"
                value={form.taxRate}
                onChange={(e) =>
                  setForm({ ...form, taxRate: Number(e.target.value) || 0 })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={form.taxEnabled}
              onChange={(e) => setForm({ ...form, taxEnabled: e.target.checked })}
              disabled={!canEdit}
              className="accent-[#780B0B]"
            />
            <span>Enable GST tax calculation on POS &amp; Receipts</span>
          </label>
        </div>

        {/* Receipt, Order & Table Settings */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-[#3D2118] pb-3 border-b border-[#EFE3CE]">
            Receipt Design, Order &amp; Floor Settings
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold mb-1">Receipt Header (Tamil)</label>
              <input
                type="text"
                value={form.receiptHeader}
                onChange={(e) =>
                  setForm({ ...form, receiptHeader: e.target.value })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Receipt Footer</label>
              <input
                type="text"
                value={form.receiptFooter}
                onChange={(e) =>
                  setForm({ ...form, receiptFooter: e.target.value })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Default Order Type</label>
              <select
                value={form.defaultOrderType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultOrderType: e.target.value as OrderType,
                  })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                <option value="dine-in">Dine-in</option>
                <option value="takeaway">Takeaway</option>
                <option value="parcel">Parcel</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">
                Default Dining Table Count
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={form.defaultTableCount}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultTableCount: Number(e.target.value) || 12,
                  })
                }
                disabled={!canEdit}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.showEnglishOnReceipt}
                onChange={(e) =>
                  setForm({ ...form, showEnglishOnReceipt: e.target.checked })
                }
                disabled={!canEdit}
                className="accent-[#780B0B]"
              />
              <span>Show English subtitles on printed Tamil receipt</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoSendToKitchen}
                onChange={(e) =>
                  setForm({ ...form, autoSendToKitchen: e.target.checked })
                }
                disabled={!canEdit}
                className="accent-[#780B0B]"
              />
              <span>Auto-send new POS bills to Kitchen Display (KDS)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.compactSidebar}
                onChange={(e) =>
                  setForm({ ...form, compactSidebar: e.target.checked })
                }
                disabled={!canEdit}
                className="accent-[#780B0B]"
              />
              <span>Compact collapsed sidebar by default</span>
            </label>
          </div>
        </div>

        {canEdit && (
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-sm font-bold shadow-md cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#E5B928]" />
              Save All Settings
            </button>
          </div>
        )}
      </form>
    </AppShell>
  );
}
