"use client";

import React from "react";
import { Printer } from "lucide-react";
import type { Order, RestaurantSettings } from "@/types";
import { Modal } from "@/components/ui/modal";
import { formatCurrency, formatDateTime } from "@/lib/utils";

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  settings: RestaurantSettings;
}

export function ReceiptModal({ open, onClose, order, settings }: ReceiptModalProps) {
  if (!order) return null;

  const cur = settings.currencySymbol || "₹";

  const handlePrint = () => {
    window.print();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nellai Kari Virundhu — Receipt"
      subtitle={`Bill #${order.billNumber} • Print-ready layout`}
      maxWidth="sm"
    >
      <div className="space-y-4">
        <div className="receipt-print-area bg-white border border-dashed border-[#C9B79C] rounded-xl p-5 text-[#1a1a1a] text-xs shadow-inner font-sans">
          <div className="text-center border-b border-dashed border-gray-300 pb-3">
            <img
              src="/images/logo.jpg"
              alt={settings.hotelName}
              className="w-14 h-14 rounded-xl object-cover border border-[#780B0B]/30 mx-auto mb-2"
            />
            <p className="font-bold text-base text-[#780B0B] font-tamil">
              {settings.receiptHeader || settings.brandNameTamil}
            </p>
            <p className="font-bold text-sm mt-0.5">{settings.hotelName}</p>
            <p className="text-[11px] text-gray-600">{settings.address}</p>
            <p className="text-[11px] text-gray-600">Ph: {settings.phone}</p>
            {settings.gstNumber && (
              <p className="text-[10px] text-gray-500 mt-0.5">
                GSTIN: {settings.gstNumber}
              </p>
            )}
          </div>

          <div className="py-2.5 border-b border-dashed border-gray-300 space-y-1 text-[11px]">
            <div className="flex justify-between">
              <span>
                Bill No: <strong>{order.billNumber}</strong>
              </span>
              <span className="uppercase font-semibold">
                {order.orderType}
                {order.tableNumber ? ` (${order.tableNumber})` : ""}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>{formatDateTime(order.createdAt)}</span>
              <span>Staff: {order.staffName}</span>
            </div>
            {order.customerName && (
              <div className="text-gray-700">
                Customer: {order.customerName}{" "}
                {order.customerPhone ? `(${order.customerPhone})` : ""}
              </div>
            )}
          </div>

          <div className="py-2.5 border-b border-dashed border-gray-300">
            <div className="grid grid-cols-12 font-bold text-[11px] text-gray-700 pb-1.5 border-b border-gray-200">
              <span className="col-span-6">உணவு (Item)</span>
              <span className="col-span-2 text-center">Qty</span>
              <span className="col-span-2 text-right">Rate</span>
              <span className="col-span-2 text-right">Amt</span>
            </div>
            <div className="divide-y divide-gray-100">
              {order.items.map((item) => (
                <div key={item.id} className="grid grid-cols-12 py-1.5 items-start">
                  <div className="col-span-6 pr-1">
                    <p className="font-semibold text-[#111] font-tamil leading-snug">
                      {item.itemNumber ? `#${item.itemNumber} ` : ""}
                      {item.nameTamil}
                    </p>
                    {settings.showEnglishOnReceipt && (
                      <p className="text-[10px] text-gray-500 leading-tight">
                        {item.nameEnglish}
                      </p>
                    )}
                    {item.notes && (
                      <p className="text-[10px] italic text-gray-600">
                        * {item.notes}
                      </p>
                    )}
                  </div>
                  <span className="col-span-2 text-center font-medium">
                    {item.quantity}
                  </span>
                  <span className="col-span-2 text-right text-gray-600">
                    {formatCurrency(item.price, cur)}
                  </span>
                  <span className="col-span-2 text-right font-semibold">
                    {formatCurrency(item.price * item.quantity, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="py-2.5 space-y-1 border-b border-dashed border-gray-300 text-[11px]">
            <div className="flex justify-between">
              <span>Subtotal (கூட்டுத்தொகை)</span>
              <span>{formatCurrency(order.subtotal, cur)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({order.discountPercent}%)</span>
                <span>-{formatCurrency(order.discountAmount, cur)}</span>
              </div>
            )}
            {order.taxAmount > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>GST ({order.taxPercent}%)</span>
                <span>{formatCurrency(order.taxAmount, cur)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-gray-200 text-[#780B0B]">
              <span className="font-tamil">மொத்த தொகை (Total)</span>
              <span>{formatCurrency(order.grandTotal, cur)}</span>
            </div>
          </div>

          <div className="pt-2.5 text-center space-y-1 text-[11px]">
            <p className="font-semibold">
              Payment Mode:{" "}
              <span className="uppercase">
                {order.paymentMethod || "Pending"}
              </span>{" "}
              ({order.paymentStatus.toUpperCase()})
            </p>
            {order.paymentMethod === "split" && order.splitDetails && (
              <p className="text-[10px] text-gray-600">
                Cash: {formatCurrency(order.splitDetails.cash, cur)} • UPI:{" "}
                {formatCurrency(order.splitDetails.upi, cur)} • Card:{" "}
                {formatCurrency(order.splitDetails.card, cur)}
              </p>
            )}
            <p className="text-gray-600 font-tamil pt-1.5">
              {settings.receiptFooter}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 no-print">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#DECBAE] bg-white text-sm font-medium text-[#3D2118] hover:bg-[#F6EBD5]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-sm font-semibold shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[#E5B928]" />
            Print Receipt
          </button>
        </div>
      </div>
    </Modal>
  );
}
