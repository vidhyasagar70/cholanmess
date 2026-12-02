"use client";

import React from "react";
import {
  CheckCircle2,
  ChefHat,
  Minus,
  PauseCircle,
  Plus,
  Printer,
  ShoppingCart,
  StickyNote,
  Trash2,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import type {
  Order,
  OrderItem,
  OrderType,
  RestaurantSettings,
  RestaurantTable,
} from "@/types";
import { VegIndicator } from "@/components/ui/status-badge";
import { cn, formatCurrency } from "@/lib/utils";

interface PosBillPanelProps {
  settings: RestaurantSettings;
  billNumberLabel: string;
  editingOrderObj?: Order;
  orderType: OrderType;
  onChangeOrderType: (ot: OrderType) => void;
  tableId: string;
  onChangeTableId: (id: string) => void;
  tables: RestaurantTable[];
  customerName: string;
  onChangeCustomerName: (v: string) => void;
  customerPhone: string;
  onChangeCustomerPhone: (v: string) => void;
  cartItems: OrderItem[];
  selectedBillItemId: string | null;
  onSelectBillItem: (id: string) => void;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onOpenItemNote: (item: OrderItem) => void;
  orderNotes: string;
  onChangeOrderNotes: (v: string) => void;
  discountPercent: number;
  onChangeDiscountPercent: (v: number) => void;
  totals: {
    subtotal: number;
    discountPercent: number;
    discountAmount: number;
    taxPercent: number;
    taxAmount: number;
    grandTotal: number;
  };
  heldCount: number;
  onOpenHeldModal: () => void;
  onClearBill: () => void;
  onHoldBill: () => void;
  onSaveOrder: () => void;
  onOpenPayment: () => void;
  onPrintExisting: () => void;
}

export function PosBillPanel({
  settings,
  billNumberLabel,
  editingOrderObj,
  orderType,
  onChangeOrderType,
  tableId,
  onChangeTableId,
  tables,
  customerName,
  onChangeCustomerName,
  customerPhone,
  onChangeCustomerPhone,
  cartItems,
  selectedBillItemId,
  onSelectBillItem,
  onUpdateQty,
  onRemoveItem,
  onOpenItemNote,
  orderNotes,
  onChangeOrderNotes,
  discountPercent,
  onChangeDiscountPercent,
  totals,
  heldCount,
  onOpenHeldModal,
  onClearBill,
  onHoldBill,
  onSaveOrder,
  onOpenPayment,
  onPrintExisting,
}: PosBillPanelProps) {
  const cur = settings.currencySymbol || "₹";
  const totalQty = cartItems.reduce((s, i) => s + i.quantity, 0);

  return (
    <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-md overflow-hidden flex flex-col h-full min-h-0">
      {/* Bill Header */}
      <div className="bg-[#780B0B] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <ShoppingCart className="w-5 h-5 text-[#E5B928] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold truncate">
                Bill {billNumberLabel}
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#E5B928] text-[#3D2118] text-[10px] font-extrabold">
                {totalQty} qty
              </span>
            </div>
            <p className="text-[11px] text-[#F6EBD5]/80 truncate">
              {settings.hotelName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenHeldModal}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#580707] hover:bg-[#460505] text-[11px] font-semibold text-[#E5B928] cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span>Held ({heldCount})</span>
          </button>
          <button
            type="button"
            onClick={onClearBill}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-semibold text-white cursor-pointer"
            title="Clear Current Bill"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Order Type & Table */}
      <div className="p-3 border-b border-[#EFE3CE] space-y-2 shrink-0 bg-white/60">
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "dine-in", label: "Dine-in" },
              { id: "takeaway", label: "Takeaway" },
              { id: "parcel", label: "Parcel" },
            ] as const
          ).map((ot) => (
            <button
              key={ot.id}
              type="button"
              onClick={() => onChangeOrderType(ot.id)}
              className={cn(
                "py-1.5 px-2 rounded-lg text-xs font-bold border transition-all cursor-pointer",
                orderType === ot.id
                  ? "bg-[#780B0B] text-white border-[#780B0B]"
                  : "bg-white text-[#3D2118] border-[#DECBAE] hover:border-[#780B0B]"
              )}
            >
              {ot.label}
            </button>
          ))}
        </div>

        {orderType === "dine-in" && (
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#780B0B] shrink-0" />
            <select
              value={tableId}
              onChange={(e) => onChangeTableId(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118] focus:outline-none focus:border-[#780B0B]"
            >
              <option value="">-- Select Dining Table --</option>
              {tables.map((tbl) => (
                <option key={tbl.id} value={tbl.id}>
                  {tbl.tableNumber} • {tbl.name} ({tbl.capacity} seats) [{tbl.status}]
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <input
            type="text"
            value={customerName}
            onChange={(e) => onChangeCustomerName(e.target.value)}
            placeholder="Customer name"
            className="px-2.5 py-1 rounded-lg bg-white border border-[#DECBAE] text-[11px] focus:outline-none focus:border-[#780B0B]"
          />
          <input
            type="text"
            value={customerPhone}
            onChange={(e) => onChangeCustomerPhone(e.target.value)}
            placeholder="Mobile (optional)"
            className="px-2.5 py-1 rounded-lg bg-white border border-[#DECBAE] text-[11px] focus:outline-none focus:border-[#780B0B]"
          />
        </div>
      </div>

      {/* Scrollable Bill Items List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[120px]">
        {cartItems.length === 0 ? (
          <div className="h-full min-h-[150px] flex flex-col items-center justify-center text-center rounded-xl border border-dashed border-[#D8C5A8] bg-white/60 p-4">
            <p className="text-xs font-bold text-[#8A7468]">
              Click any dish card or enter code + Enter
            </p>
            <p className="text-[11px] text-[#8A7468] mt-1 font-tamil">
              உணவு அட்டை அல்லது உணவு எண்ணை உள்ளிடவும்
            </p>
          </div>
        ) : (
          cartItems.map((ci) => {
            const isSelected = selectedBillItemId === ci.id;
            return (
              <div
                key={ci.id}
                onClick={() => onSelectBillItem(ci.id)}
                className={cn(
                  "p-2.5 rounded-xl bg-white border transition-all cursor-pointer",
                  isSelected
                    ? "border-[#780B0B] ring-2 ring-[#780B0B]/20"
                    : "border-[#EFE3CE] hover:border-[#DECBAE]"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator type={ci.vegType} />
                      <span className="px-1.5 py-0.5 rounded bg-[#E5B928]/35 text-[10px] font-extrabold text-[#3D2118]">
                        {ci.itemNumber}
                      </span>
                      <p className="text-xs font-bold text-[#3D2118] font-tamil truncate">
                        {ci.nameTamil}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#8A7468] mt-1">
                      <span>
                        {formatCurrency(ci.price, cur)} × {ci.quantity}
                      </span>
                      <span className="font-bold text-[#780B0B] text-xs">
                        {formatCurrency(ci.price * ci.quantity, cur)}
                      </span>
                    </div>
                    {ci.notes && (
                      <p className="text-[10px] text-[#D58A20] font-medium mt-0.5">
                        Note: {ci.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div
                  className="flex items-center justify-between gap-2 mt-2 pt-1.5 border-t border-[#F6EBD5]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onOpenItemNote(ci)}
                      title="Add special instruction"
                      className="p-1 rounded-md text-[#8A7468] hover:text-[#780B0B] hover:bg-[#F6EBD5] cursor-pointer"
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(ci.id)}
                      title="Remove item"
                      className="p-1 rounded-md text-[#D43B36] hover:bg-[#D43B36]/10 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(ci.id, -1)}
                      aria-label={`Decrease ${ci.nameEnglish}`}
                      className="w-7 h-7 sm:w-6 sm:h-6 rounded-md bg-[#F6EBD5] hover:bg-[#E5D5BA] text-[#3D2118] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-extrabold">
                      {ci.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(ci.id, 1)}
                      aria-label={`Increase ${ci.nameEnglish}`}
                      className="w-7 h-7 sm:w-6 sm:h-6 rounded-md bg-[#780B0B] hover:bg-[#580707] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Totals & Actions */}
      <div className="p-3 bg-white border-t border-[#EFE3CE] space-y-2.5 shrink-0">
        <div className="grid grid-cols-12 gap-1.5">
          <input
            type="text"
            value={orderNotes}
            onChange={(e) => onChangeOrderNotes(e.target.value)}
            placeholder="Kitchen instructions..."
            className="col-span-8 px-2.5 py-1.5 rounded-lg bg-[#FFF9EF] border border-[#DECBAE] text-[11px] focus:outline-none focus:border-[#780B0B]"
          />
          <div className="col-span-4 flex items-center gap-1 px-2 py-1 rounded-lg bg-[#FFF9EF] border border-[#DECBAE]">
            <span className="text-[10px] font-semibold text-[#8A7468]">Disc%</span>
            <input
              type="number"
              min={0}
              max={100}
              value={discountPercent}
              onChange={(e) =>
                onChangeDiscountPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
              }
              className="w-full text-right text-xs font-bold text-[#3D2118] bg-transparent focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#8A7468]">
            <span>Subtotal</span>
            <span className="font-semibold text-[#3D2118]">
              {formatCurrency(totals.subtotal, cur)}
            </span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-[#24834A]">
              <span>Discount ({totals.discountPercent}%)</span>
              <span>-{formatCurrency(totals.discountAmount, cur)}</span>
            </div>
          )}
          <div className="flex justify-between text-[#8A7468]">
            <span>
              Tax ({settings.taxEnabled ? `GST ${totals.taxPercent}%` : "Off"})
            </span>
            <span className="font-semibold text-[#3D2118]">
              {formatCurrency(totals.taxAmount, cur)}
            </span>
          </div>
          <div className="flex justify-between items-center pt-1.5 border-t border-[#EFE3CE] font-bold text-[#780B0B]">
            <span className="text-sm font-tamil">மொத்தம் (Grand Total)</span>
            <span className="text-xl">{formatCurrency(totals.grandTotal, cur)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onHoldBill}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#FFF9EF] border border-[#DECBAE] hover:bg-[#F6EBD5] text-xs font-bold text-[#3D2118] cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5 text-[#D58A20]" />
            Hold (F9)
          </button>
          <button
            type="button"
            onClick={onSaveOrder}
            className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs font-bold cursor-pointer"
          >
            <ChefHat className="w-3.5 h-3.5" />
            {editingOrderObj ? "Update KOT" : "Save / KOT"}
          </button>
          <button
            type="button"
            onClick={onOpenPayment}
            className="col-span-2 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#E5B928]" />
            Complete Payment &amp; Print Receipt (F8)
          </button>
        </div>

        {editingOrderObj && (
          <button
            type="button"
            onClick={onPrintExisting}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-[#780B0B]/30 text-[11px] font-semibold text-[#780B0B] hover:bg-[#780B0B]/5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Receipt ({editingOrderObj.billNumber})
          </button>
        )}
      </div>
    </div>
  );
}
