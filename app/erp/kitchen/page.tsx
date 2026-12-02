"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Maximize2,
  Minimize2,
  Utensils,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { usePermissions } from "@/hooks/use-permissions";
import { cn, formatTime, getMinutesElapsed } from "@/lib/utils";
import { OrderStatusBadge, VegIndicator } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import type { OrderStatus } from "@/types";
import { toast } from "sonner";

export default function KitchenDisplayPage() {
  const orders = useErpStore((s) => s.orders);
  const updateOrderStatus = useErpStore((s) => s.updateOrderStatus);
  const { can } = usePermissions();

  const canKitchenEdit = can("kitchen", "edit");
  const [filter, setFilter] = useState<"all" | "new" | "preparing" | "ready">("all");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const init = setTimeout(() => setNowMs(Date.now()), 0);
    const id = setInterval(() => setNowMs(Date.now()), 15000);
    return () => {
      clearTimeout(init);
      clearInterval(id);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((v) => !v);
    }
  };

  const kdsOrders = useMemo(() => {
    return orders
      .filter(
        (o) =>
          !o.isHeld &&
          ["new", "confirmed", "preparing", "ready"].includes(o.status)
      )
      .filter((o) => {
        if (filter === "new") return o.status === "new" || o.status === "confirmed";
        if (filter === "preparing") return o.status === "preparing";
        if (filter === "ready") return o.status === "ready";
        return true;
      })
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
  }, [orders, filter]);

  const handleAction = (orderId: string, nextStatus: OrderStatus, label: string) => {
    const res = updateOrderStatus(orderId, nextStatus);
    if (!res.ok) {
      toast.error(res.error || "Permission denied: cannot update kitchen status.");
      return;
    }
    toast.success(label);
  };

  return (
    <AppShell requiredModule="kitchen" fullWidth>
      <div className="space-y-5">
        {/* KDS Control Strip */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "all", label: `All Queue (${kdsOrders.length})` },
                { id: "new", label: "New / Confirmed" },
                { id: "preparing", label: "Preparing" },
                { id: "ready", label: "Ready to Serve" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                  filter === t.id
                    ? "bg-[#780B0B] text-white"
                    : "bg-white border border-[#DECBAE] text-[#3D2118]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#3D2118] text-[#E5B928] text-xs font-bold cursor-pointer hover:bg-[#2c1711]"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="w-4 h-4" />
                Exit Full Screen
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4" />
                Full Screen KDS
              </>
            )}
          </button>
        </div>

        {/* KDS Cards Grid */}
        {kdsOrders.length === 0 ? (
          <EmptyState
            icon={ChefHat}
            title="Kitchen Queue is Clear"
            description="New dine-in, takeaway, and parcel orders from POS will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {kdsOrders.map((ord) => {
              const elapsed = getMinutesElapsed(ord.createdAt, nowMs);
              const headerColor =
                ord.status === "ready"
                  ? "bg-[#24834A]"
                  : ord.status === "preparing"
                  ? "bg-[#D58A20]"
                  : "bg-[#780B0B]";

              return (
                <div
                  key={ord.id}
                  className="rounded-2xl bg-[#FFF9EF] border-2 border-[#E5D5BA] shadow-md overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Card Header */}
                    <div
                      className={cn(
                        "px-5 py-3.5 text-white flex items-center justify-between gap-2",
                        headerColor
                      )}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-extrabold tracking-tight">
                            {ord.billNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-black/25 text-[11px] font-bold uppercase">
                            {ord.orderType}
                            {ord.tableNumber ? ` • ${ord.tableNumber}` : ""}
                          </span>
                        </div>
                        <p className="text-xs text-white/85 mt-0.5">
                          Ordered at {formatTime(ord.createdAt)} • {ord.staffName}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/25 text-xs font-bold">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{elapsed}m</span>
                        </div>
                      </div>
                    </div>

                    {/* Status & Notes */}
                    <div className="px-5 pt-3 flex items-center justify-between">
                      <OrderStatusBadge status={ord.status} />
                      <span className="text-xs font-semibold text-[#8A7468]">
                        {ord.items.reduce((s, i) => s + i.quantity, 0)} items
                      </span>
                    </div>

                    {ord.notes && (
                      <div className="mx-5 mt-3 p-2.5 rounded-xl bg-[#E5B928]/25 border border-[#D58A20]/40 text-xs font-bold text-[#3D2118]">
                        Special Note: {ord.notes}
                      </div>
                    )}

                    {/* Large Tamil Item List */}
                    <div className="p-5 divide-y divide-[#EFE3CE]">
                      {ord.items.map((item) => (
                        <div
                          key={item.id}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                        >
                          <div className="flex items-start gap-2.5">
                            <div className="mt-1">
                              <VegIndicator type={item.vegType} />
                            </div>
                            <div>
                              <p className="text-lg font-bold text-[#3D2118] font-tamil leading-snug">
                                {item.nameTamil}
                              </p>
                              <p className="text-xs text-[#8A7468]">
                                {item.nameEnglish}
                              </p>
                              {item.notes && (
                                <p className="text-xs font-semibold text-[#780B0B] mt-0.5">
                                  ↳ {item.notes}
                                </p>
                              )}
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-xl bg-[#780B0B] text-white text-base font-extrabold shrink-0">
                            ×{item.quantity}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Kitchen Action Buttons */}
                  {canKitchenEdit && (
                    <div className="p-4 bg-white border-t border-[#EFE3CE] grid grid-cols-2 gap-2">
                      {ord.status === "new" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAction(
                              ord.id,
                              "confirmed",
                              `${ord.billNumber} accepted by Kitchen`
                            )
                          }
                          className="col-span-2 py-3 rounded-xl bg-[#D58A20] hover:bg-[#bc7819] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Utensils className="w-4 h-4" />
                          Accept Order
                        </button>
                      )}

                      {(ord.status === "new" || ord.status === "confirmed") && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAction(
                              ord.id,
                              "preparing",
                              `Started preparing ${ord.billNumber}`
                            )
                          }
                          className="col-span-2 py-3 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Flame className="w-4 h-4 text-[#E5B928]" />
                          Start Preparation
                        </button>
                      )}

                      {ord.status === "preparing" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAction(
                              ord.id,
                              "ready",
                              `${ord.billNumber} is READY to serve!`
                            )
                          }
                          className="col-span-2 py-3 rounded-xl bg-[#24834A] hover:bg-[#1c6b3b] text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Mark Ready
                        </button>
                      )}

                      {ord.status === "ready" && (
                        <button
                          type="button"
                          onClick={() =>
                            handleAction(
                              ord.id,
                              ord.paymentStatus === "paid" ? "completed" : "served",
                              `${ord.billNumber} handed over for service`
                            )
                          }
                          className="col-span-2 py-3 rounded-xl bg-[#3D2118] hover:bg-[#2a150f] text-[#E5B928] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Complete Kitchen Order
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
