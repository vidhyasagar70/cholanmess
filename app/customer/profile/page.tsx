"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, Save, ShoppingBag, User } from "lucide-react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { formatDate } from "@/lib/utils";
import { toast } from "sonner";

export default function CustomerProfilePage() {
  const { customer, updateCustomerProfile } = useCustomerAuth();
  const demoCustomerOrders = useErpStore((s) => s.demoCustomerOrders);
  const [name, setName] = useState(customer?.name || "");
  const [mobile, setMobile] = useState(customer?.mobile || "");

  const orderCount = useMemo(
    () =>
      customer
        ? demoCustomerOrders.filter((o) => o.customerId === customer.id).length
        : 0,
    [demoCustomerOrders, customer]
  );

  const initials = (customer?.name || "NK")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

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
      <div className="max-w-xl mx-auto px-4 py-6 sm:py-10 pb-24 md:pb-12 space-y-5">
        <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-md overflow-hidden">
          <div className="bg-gradient-to-r from-[#580707] via-[#780B0B] to-[#580707] text-white p-6 flex items-center justify-between gap-4 border-b-2 border-[#E5B928]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-[#E5B928] text-[#3D2118] flex items-center justify-center font-black text-lg shadow-sm shrink-0">
                {initials || <User className="w-6 h-6" />}
              </div>
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-extrabold truncate">
                  {customer?.name || "My Customer Profile"}
                </h1>
                <p className="text-xs text-[#F6EBD5]/85">
                  Member since {customer ? formatDate(customer.createdAt) : "--"}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-white/15 border border-[#E5B928]/40 text-[#E5B928] text-xs font-bold shrink-0">
              {orderCount} Orders
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/customer/orders"
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-[#DECBAE] hover:border-[#780B0B] text-xs font-bold text-[#3D2118]"
              >
                <ClipboardList className="w-4 h-4 text-[#780B0B]" />
                <span>My Orders ({orderCount})</span>
              </Link>
              <Link
                href="/customer/menu"
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-[#DECBAE] hover:border-[#780B0B] text-xs font-bold text-[#3D2118]"
              >
                <ShoppingBag className="w-4 h-4 text-[#780B0B]" />
                <span>Order Food</span>
              </Link>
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
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-bold cursor-pointer shadow-xs"
            >
              <Save className="w-4 h-4 text-[#E5B928]" />
              Save Profile
            </button>
          </form>
          </div>
        </div>
      </div>
    </CustomerShell>
  );
}
