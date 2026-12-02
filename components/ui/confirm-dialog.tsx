"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./modal";

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirm",
  danger = true,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="sm">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl shrink-0 ${
              danger ? "bg-[#D43B36]/10 text-[#D43B36]" : "bg-[#D58A20]/15 text-[#D58A20]"
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm text-[#3D2118] leading-relaxed font-tamil">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#EFE3CE]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium border border-[#DECBAE] bg-white text-[#3D2118] hover:bg-[#F6EBD5] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-4 py-2 rounded-xl text-sm font-semibold text-white transition-colors ${
              danger
                ? "bg-[#D43B36] hover:bg-[#b52c27]"
                : "bg-[#780B0B] hover:bg-[#580707]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
