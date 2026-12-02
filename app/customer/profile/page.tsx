"use client";

import React, { useState } from "react";
import { Save, User } from "lucide-react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

export default function CustomerProfilePage() {
  const { customer, updateCustomerProfile } = useCustomerAuth();
  const [name, setName] = useState(customer?.name || "");
  const [mobile, setMobile] = useState(customer?.mobile || "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim()) {
      toast.error("Name and mobile number are required.");
      return;
    }
    const res = updateCustomerProfile({ name, mobile });
    if (res.ok) toast.success("Profile updated!");
    else toast.error(res.error || "Unable to update profile");
  };

  return (
    <CustomerShell requireAuth>
      <div className="max-w-xl mx-auto px-4 py-10">
        <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-md p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#EFE3CE]">
            <div className="w-12 h-12 rounded-2xl bg-[#780B0B] text-[#E5B928] flex items-center justify-center">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#3D2118]">My Customer Profile</h1>
              <p className="text-xs text-[#8A7468]">
                Member since {customer ? formatDate(customer.createdAt) : "--"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name</label>
              <input
                type="text"
                value={name || customer?.name || ""}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">
                Email Address (Read-only)
              </label>
              <input
                type="email"
                value={customer?.email || ""}
                disabled
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-100 border border-[#DECBAE] text-sm text-[#8A7468]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Mobile Number</label>
              <input
                type="tel"
                value={mobile || customer?.mobile || ""}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-bold cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#E5B928]" />
              Save Profile
            </button>
          </form>
        </div>
      </div>
    </CustomerShell>
  );
}
