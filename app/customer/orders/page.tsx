"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ClipboardList, Info, MapPin } from "lucide-react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { OrderStatusBadge } from "@/components/ui/status-badge";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export default function CustomerOrdersPage() {
  const { customer } = useCustomerAuth();
  const demoCustomerOrders = useErpStore((s) => s.demoCustomerOrders);
  const erpOrders = useErpStore((s) => s.orders);
  const settings = useErpStore((s) => s.settings);
  const cur = settings.currencySymbol || "₹";

  const myOrders = useMemo(
    () =>
      customer
        ? demoCustomerOrders.filter((o) => o.customerId === customer.id)
        : [],
    [demoCustomerOrders, customer]
  );

  const totalSpent = useMemo(
    () => myOrders.reduce((s, o) => s + o.totalAmount, 0),
    [myOrders]
  );

  return (
    <CustomerShell requireAuth>
      <div className="max-w-4xl mx-auto px-4 py-6 sm:py-8 space-y-5 pb-24 md:pb-10">
        <div className="rounded-3xl bg-gradient-to-r from-[#580707] via-[#780B0B] to-[#580707] text-white p-5 sm:p-6 shadow-md border border-[#E5B928]/40 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#E5B928]">
              Nellai Kari Virundhu • Order Tracker
            </span>
            <h1 className="text-2xl font-extrabold mt-0.5">My Orders</h1>
            <p className="text-xs text-[#F6EBD5]/85 mt-0.5">
              {myOrders.length} orders • Total {formatCurrency(totalSpent, cur)}
            </p>
          </div>
          <Link
            href="/customer/menu"
            className="px-4 py-2.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs font-extrabold shadow-xs"
          >
            + Order More Food
          </Link>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-[#E5B928]/20 border border-[#D58A20]/40 text-xs text-[#3D2118]">
          <Info className="w-4 h-4 text-[#780B0B] shrink-0 mt-0.5" />
          <span>
            Orders placed from Customer Checkout are stored in local demo state and
            appear in the restaurant&apos;s Kitchen Display &amp; Order Management
            tabs. No real online payment gateway is charged.
          </span>
        </div>

        {myOrders.length === 0 ? (
          <div className="rounded-2xl bg-[#FFF9EF] border border-dashed border-[#DECBAE] p-10 text-center space-y-3">
            <ClipboardList className="w-10 h-10 text-[#780B0B] mx-auto" />
            <p className="text-sm font-bold text-[#3D2118]">
              You haven&apos;t placed an order yet
            </p>
            <Link
              href="/customer/menu"
              className="inline-block px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-bold"
            >
              Explore Menu &amp; Order
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {myOrders.map((ord) => {
              const linkedErp = ord.linkedErpOrderId
                ? erpOrders.find((e) => e.id === ord.linkedErpOrderId)
                : undefined;

              return (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#EFE3CE]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-[#780B0B]">
                        {ord.orderNumber}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#DECBAE] text-[10px] font-bold uppercase text-[#3D2118]">
                        {ord.orderType}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F6EBD5] text-[10px] font-bold uppercase text-[#780B0B]">
                        {ord.paymentOption}
                      </span>
                      <span className="text-xs text-[#8A7468]">
                        {formatDateTime(ord.createdAt)}
                      </span>
                    </div>

                    {linkedErp ? (
                      <OrderStatusBadge status={linkedErp.status} />
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E5B928]/30 text-[#3D2118] text-[11px] font-bold">
                        {ord.status}
                      </span>
                    )}
                  </div>

                  {ord.deliveryAddress && (
                    <p className="text-xs text-[#3D2118] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#780B0B]" />
                      <span>Delivery: {ord.deliveryAddress}</span>
                    </p>
                  )}
                  {ord.instructions && (
                    <p className="text-xs text-[#8A7468] italic">
                      Instructions: {ord.instructions}
                    </p>
                  )}

                  <div className="space-y-1 text-xs">
                    {ord.items.map((i) => (
                      <div
                        key={`${ord.id}_${i.menuItemId}`}
                        className="flex justify-between"
                      >
                        <span className="font-tamil">
                          {i.nameTamil} × {i.quantity}
                        </span>
                        <span className="font-semibold">
                          {formatCurrency(i.price * i.quantity, cur)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-[#EFE3CE] space-y-0.5 text-xs">
                    {ord.taxAmount > 0 && (
                      <div className="flex justify-between text-[#8A7468]">
                        <span>Subtotal + GST</span>
                        <span>
                          {formatCurrency(ord.subtotal, cur)} +{" "}
                          {formatCurrency(ord.taxAmount, cur)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between font-bold text-sm text-[#780B0B]">
                      <span>Total</span>
                      <span>{formatCurrency(ord.totalAmount, cur)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CustomerShell>
  );
}
