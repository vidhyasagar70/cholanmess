"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ChefHat,
  ChevronUp,
  CornerDownLeft,
  CreditCard,
  Delete,
  Hash,
  Keyboard,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Split,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { calculateOrderTotals } from "@/lib/calculations";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  MenuItem,
  Order,
  OrderItem,
  OrderType,
  PaymentMethod,
  VegType,
} from "@/types";
import { VegIndicator } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ReceiptModal } from "@/components/pos/receipt-modal";
import { PosCategorySidebar } from "@/components/pos/pos-category-sidebar";
import { PosBillPanel } from "@/components/pos/pos-bill-panel";
import { toast } from "sonner";

const NUMPAD_CODE_TO_DIGIT: Record<string, string> = {
  Numpad0: "0",
  Numpad1: "1",
  Numpad2: "2",
  Numpad3: "3",
  Numpad4: "4",
  Numpad5: "5",
  Numpad6: "6",
  Numpad7: "7",
  Numpad8: "8",
  Numpad9: "9",
};

function parseCodeExpression(raw: string): { qty: number; code: number | null } {
  const cleaned = raw.trim().replace(/[×xX]/g, "*");
  if (!cleaned) return { qty: 1, code: null };
  if (cleaned.includes("*")) {
    const [qtyPart, codePart] = cleaned.split("*");
    const q = Math.max(1, parseInt(qtyPart, 10) || 1);
    const c = codePart && /^\d+$/.test(codePart.trim()) ? Number(codePart.trim()) : null;
    return { qty: q, code: c };
  }
  const c = /^\d+$/.test(cleaned) ? Number(cleaned) : null;
  return { qty: 1, code: c };
}

function PosInner() {
  const searchParams = useSearchParams();
  const categories = useErpStore((s) => s.categories);
  const menuItems = useErpStore((s) => s.menuItems);
  const tables = useErpStore((s) => s.tables);
  const orders = useErpStore((s) => s.orders);
  const settings = useErpStore((s) => s.settings);
  const nextBillSeq = useErpStore((s) => s.nextBillSeq);
  const createOrUpdateOrder = useErpStore((s) => s.createOrUpdateOrder);
  const completeOrderPayment = useErpStore((s) => s.completeOrderPayment);
  const cancelOrder = useErpStore((s) => s.cancelOrder);
  const reorderCategories = useErpStore((s) => s.reorderCategories);

  const cur = settings.currencySymbol || "₹";

  const sortedCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.enabled)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  // Filters & Category Navigation
  const [selectedCatId, setSelectedCatId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [vegFilter, setVegFilter] = useState<"all" | VegType>("all");

  // Smart Numeric Entry State
  const codeInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [itemCodeInput, setItemCodeInput] = useState("");
  const [numericError, setNumericError] = useState<string | null>(null);
  const [showNumPadDrawer, setShowNumPadDrawer] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);

  // Draft Bill State
  const [editingOrderId, setEditingOrderId] = useState<string | undefined>(undefined);
  const [orderType, setOrderType] = useState<OrderType>(
    settings.defaultOrderType || "dine-in"
  );
  const [tableId, setTableId] = useState<string>("");
  const [cartItems, setCartItems] = useState<OrderItem[]>([]);
  const [selectedBillItemId, setSelectedBillItemId] = useState<string | null>(null);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [orderNotes, setOrderNotes] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // Mobile Bill Drawer
  const [mobileBillOpen, setMobileBillOpen] = useState(false);

  // Modals
  const [noteModalItem, setNoteModalItem] = useState<OrderItem | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [splitCash, setSplitCash] = useState<string>("0");
  const [splitUpi, setSplitUpi] = useState<string>("0");
  const [splitCard, setSplitCard] = useState<string>("0");
  const [heldModalOpen, setHeldModalOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [deleteItemConfirm, setDeleteItemConfirm] = useState<OrderItem | null>(null);

  const focusCodeInput = useCallback((force = false) => {
    setTimeout(() => {
      if (typeof window === "undefined") return;
      const isDesktopFinePointer =
        window.innerWidth >= 1024 &&
        window.matchMedia("(pointer: fine)").matches;
      if (force || isDesktopFinePointer) {
        codeInputRef.current?.focus();
      }
    }, 10);
  }, []);

  const loadOrderIntoPos = useCallback((order: Order) => {
    setEditingOrderId(order.id);
    setOrderType(order.orderType);
    setTableId(order.tableId || "");
    setCartItems(order.items);
    setDiscountPercent(order.discountPercent);
    setOrderNotes(order.notes || "");
    setCustomerName(order.customerName || "");
    setCustomerPhone(order.customerPhone || "");
    setSelectedBillItemId(order.items[0]?.id ?? null);
  }, []);

  useEffect(() => {
    if (
      !noteModalItem &&
      !paymentModalOpen &&
      !heldModalOpen &&
      !receiptOrder &&
      !deleteItemConfirm
    ) {
      focusCodeInput();
    }
  }, [
    noteModalItem,
    paymentModalOpen,
    heldModalOpen,
    receiptOrder,
    deleteItemConfirm,
    focusCodeInput,
  ]);

  useEffect(() => {
    const qOrderId = searchParams.get("orderId");
    const qTableId = searchParams.get("tableId");
    if (!qOrderId && !qTableId) return;

    const id = setTimeout(() => {
      if (qOrderId) {
        const existing = orders.find((o) => o.id === qOrderId);
        if (existing) loadOrderIntoPos(existing);
      } else if (qTableId) {
        const tbl = tables.find((t) => t.id === qTableId);
        if (tbl) {
          setOrderType("dine-in");
          setTableId(tbl.id);
          if (tbl.currentOrderId) {
            const existing = orders.find((o) => o.id === tbl.currentOrderId);
            if (existing) loadOrderIntoPos(existing);
          }
        }
      }
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const resetBill = useCallback(() => {
    setEditingOrderId(undefined);
    setOrderType(settings.defaultOrderType || "dine-in");
    setTableId("");
    setCartItems([]);
    setSelectedBillItemId(null);
    setDiscountPercent(0);
    setOrderNotes("");
    setCustomerName("");
    setCustomerPhone("");
    setNumericError(null);
    focusCodeInput();
  }, [settings.defaultOrderType, focusCodeInput]);

  const heldOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.isHeld && o.status !== "cancelled" && o.status !== "completed"
      ),
    [orders]
  );

  // Items belonging to selected category (for Quick Code Reference strip)
  const selectedCategoryObj = useMemo(
    () => sortedCategories.find((c) => c.id === selectedCatId) || null,
    [sortedCategories, selectedCatId]
  );

  const selectedCategoryItems = useMemo(() => {
    if (selectedCatId === "all") return [];
    return [...menuItems]
      .filter((m) => m.enabled && m.categoryId === selectedCatId)
      .sort((a, b) => a.itemNumber - b.itemNumber);
  }, [menuItems, selectedCatId]);

  // Filtered Food Cards (when searching, searches across ALL categories immediately!)
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...menuItems]
      .filter((item) => {
        if (!item.enabled) return false;
        if (!q && selectedCatId !== "all" && item.categoryId !== selectedCatId) {
          return false;
        }
        if (vegFilter !== "all" && item.vegType !== vegFilter) return false;
        if (q) {
          const match =
            String(item.itemNumber).includes(q) ||
            item.nameTamil.toLowerCase().includes(q) ||
            item.nameEnglish.toLowerCase().includes(q);
          if (!match) return false;
        }
        return true;
      })
      .sort((a, b) => a.itemNumber - b.itemNumber);
  }, [menuItems, selectedCatId, vegFilter, searchQuery]);

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        cartItems,
        discountPercent,
        settings.taxRate,
        settings.taxEnabled
      ),
    [cartItems, discountPercent, settings.taxRate, settings.taxEnabled]
  );

  const addItemToCart = useCallback(
    (item: MenuItem, quantity = 1) => {
      if (!item.available) {
        toast.warning(`${item.nameTamil} (#${item.itemNumber}) is currently unavailable.`);
        return;
      }
      const safeQty = Math.max(1, Math.floor(quantity));
      const newLineId = `ci_${item.id}_${Date.now()}`;
      setCartItems((prev) => {
        const idx = prev.findIndex((i) => i.menuItemId === item.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + safeQty };
          setSelectedBillItemId(next[idx].id);
          return next;
        }
        setSelectedBillItemId(newLineId);
        return [
          ...prev,
          {
            id: newLineId,
            menuItemId: item.id,
            itemNumber: item.itemNumber,
            nameTamil: item.nameTamil,
            nameEnglish: item.nameEnglish,
            price: item.price,
            costPrice: item.costPrice,
            quantity: safeQty,
            vegType: item.vegType,
          },
        ];
      });

      setRecentlyAddedId(item.id);
      setTimeout(() => {
        setRecentlyAddedId((curr) => (curr === item.id ? null : curr));
      }, 450);

      toast.success(
        `${item.itemNumber} • ${item.nameTamil}${safeQty > 1 ? ` × ${safeQty}` : ""} added`
      );
      focusCodeInput();
    },
    [focusCodeInput]
  );

  // Live preview of typed item code or qty*code expression (e.g. 3*301) or category series code (e.g. 300 -> தோசை)
  const parsedEntry = useMemo(
    () => parseCodeExpression(itemCodeInput),
    [itemCodeInput]
  );

  const matchedPreviewItem = useMemo(() => {
    if (!parsedEntry.code) return null;
    return (
      menuItems.find((m) => m.enabled && m.itemNumber === parsedEntry.code) ||
      null
    );
  }, [parsedEntry, menuItems]);

  const matchedPreviewCategory = useMemo(() => {
    if (matchedPreviewItem || itemCodeInput.includes("*")) return null;
    const trimmed = itemCodeInput.trim();
    if (!trimmed) return null;
    const codeNum = Number(trimmed);
    if (!Number.isInteger(codeNum)) return null;
    if (codeNum === 0) {
      return { id: "all", nameTamil: "அனைத்தும்", nameEnglish: "All Items", numberSeriesStart: 0 };
    }
    return (
      sortedCategories.find((c) => c.numberSeriesStart === codeNum) || null
    );
  }, [matchedPreviewItem, itemCodeInput, sortedCategories]);

  const handleSubmitItemCode = useCallback(() => {
    const trimmed = itemCodeInput.trim();
    if (!trimmed) {
      focusCodeInput();
      return;
    }

    const { qty, code } = parseCodeExpression(trimmed);
    const found =
      code !== null
        ? menuItems.find((m) => m.enabled && m.itemNumber === code)
        : undefined;

    if (!found && !trimmed.includes("*")) {
      const codeNum = Number(trimmed);
      if (Number.isInteger(codeNum)) {
        if (codeNum === 0) {
          setNumericError(null);
          setSearchQuery("");
          setSelectedCatId("all");
          toast.success("Opened: 0 • அனைத்தும் (All Items)");
          setItemCodeInput("");
          focusCodeInput();
          return;
        }
        const matchedCat = sortedCategories.find(
          (c) => c.numberSeriesStart === codeNum
        );
        if (matchedCat) {
          setNumericError(null);
          setSearchQuery("");
          setSelectedCatId(matchedCat.id);
          toast.success(
            `Opened: ${matchedCat.numberSeriesStart} • ${matchedCat.nameTamil}`
          );
          setItemCodeInput("");
          focusCodeInput();
          return;
        }
      }
    }

    if (!found) {
      setNumericError("இந்த உணவு எண் கிடைக்கவில்லை • Item number not found.");
      toast.error(`#${trimmed}: இந்த உணவு எண் கிடைக்கவில்லை (Item number not found.)`);
      setItemCodeInput("");
      focusCodeInput();
      return;
    }

    if (!found.available) {
      setNumericError(`#${found.itemNumber} (${found.nameTamil}) is out of stock.`);
      toast.warning(`${found.nameTamil} is marked unavailable.`);
      setItemCodeInput("");
      focusCodeInput();
      return;
    }

    setNumericError(null);
    addItemToCart(found, qty);
    setItemCodeInput("");
    focusCodeInput();
  }, [itemCodeInput, menuItems, sortedCategories, addItemToCart, focusCodeInput]);

  const handleSaveOrKitchen = useCallback(
    (hold = false) => {
      if (cartItems.length === 0) {
        toast.error("Please add at least one food item.");
        return;
      }
      if (orderType === "dine-in" && !tableId) {
        toast.error("Select a table for Dine-in orders.");
        return;
      }

      const res = createOrUpdateOrder({
        id: editingOrderId,
        orderType,
        tableId: orderType === "dine-in" ? tableId : undefined,
        items: cartItems,
        discountPercent,
        status: hold ? "new" : settings.autoSendToKitchen ? "new" : "confirmed",
        paymentStatus: "pending",
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: orderNotes.trim() || undefined,
        isHeld: hold,
      });

      if (!res.ok) {
        toast.error(res.error || "Failed to save order");
        return;
      }

      if (hold) {
        toast.info(`Order ${res.order?.billNumber} put on Hold.`);
        resetBill();
      } else {
        toast.success(
          `Order ${res.order?.billNumber} sent to Kitchen Display & Orders!`
        );
        if (res.order) setEditingOrderId(res.order.id);
      }
    },
    [
      cartItems,
      orderType,
      tableId,
      createOrUpdateOrder,
      editingOrderId,
      discountPercent,
      settings.autoSendToKitchen,
      customerName,
      customerPhone,
      orderNotes,
      resetBill,
    ]
  );

  const openPaymentFlow = useCallback(() => {
    if (cartItems.length === 0) {
      toast.error("Add items before completing payment.");
      return;
    }
    if (orderType === "dine-in" && !tableId) {
      toast.error("Please assign a table for Dine-in order.");
      return;
    }
    setSplitCash(String(totals.grandTotal));
    setSplitUpi("0");
    setSplitCard("0");
    setPaymentModalOpen(true);
  }, [cartItems.length, orderType, tableId, totals.grandTotal]);

  // Global Keyboard Shortcuts (F2, F4, F8, F9, Delete, 0-9, *, Enter, Backspace, Escape)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (
        noteModalItem ||
        paymentModalOpen ||
        heldModalOpen ||
        receiptOrder ||
        deleteItemConfirm
      ) {
        return;
      }

      // Function-key shortcuts work everywhere (except inside modals)
      if (e.key === "F2") {
        e.preventDefault();
        focusCodeInput(true);
        return;
      }
      if (e.key === "F4") {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === "F8") {
        e.preventDefault();
        openPaymentFlow();
        return;
      }
      if (e.key === "F9") {
        e.preventDefault();
        handleSaveOrKitchen(true);
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      const isCodeInputFocused = active === codeInputRef.current;
      const isSearchFocused = active === searchInputRef.current;

      if (isSearchFocused && e.key === "Escape") {
        e.preventDefault();
        setSearchQuery("");
        focusCodeInput();
        return;
      }

      if (!isCodeInputFocused && active) {
        const tag = active.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          active.isContentEditable
        ) {
          return;
        }
      }

      // Delete removes selected bill item (with confirmation) when not editing text
      if (e.key === "Delete" && !isCodeInputFocused && cartItems.length > 0) {
        e.preventDefault();
        const target =
          cartItems.find((i) => i.id === selectedBillItemId) ||
          cartItems[cartItems.length - 1];
        if (target) setDeleteItemConfirm(target);
        return;
      }

      // NumPad digits (works even when NumLock is OFF via e.code)
      if (e.code in NUMPAD_CODE_TO_DIGIT) {
        const digit = NUMPAD_CODE_TO_DIGIT[e.code];
        e.preventDefault();
        setNumericError(null);
        setItemCodeInput((prev) => (prev.length < 10 ? prev + digit : prev));
        if (!isCodeInputFocused) focusCodeInput();
        return;
      }

      // NumPad Multiply (*) or 'x' for quantity-first workflow (e.g. 3*301)
      if (
        (e.code === "NumpadMultiply" || e.key === "*" || e.key.toLowerCase() === "x") &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        if (isCodeInputFocused || itemCodeInput.length > 0) {
          e.preventDefault();
          setNumericError(null);
          setItemCodeInput((prev) =>
            prev && !prev.includes("*") ? `${prev}*` : prev
          );
          if (!isCodeInputFocused) focusCodeInput();
        }
        return;
      }

      // Top-row number keys when focus isn't in another text field
      if (
        !isCodeInputFocused &&
        /^[0-9]$/.test(e.key) &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        e.preventDefault();
        setNumericError(null);
        setItemCodeInput((prev) => (prev.length < 10 ? prev + e.key : prev));
        focusCodeInput();
        return;
      }

      if (e.key === "Enter" || e.code === "NumpadEnter") {
        if (isCodeInputFocused || itemCodeInput.trim().length > 0) {
          e.preventDefault();
          handleSubmitItemCode();
        }
        return;
      }

      if (e.key === "Escape") {
        if (itemCodeInput || numericError) {
          e.preventDefault();
          setItemCodeInput("");
          setNumericError(null);
          focusCodeInput();
        }
        return;
      }

      if (e.key === "Backspace" && !isCodeInputFocused && itemCodeInput.length > 0) {
        e.preventDefault();
        setItemCodeInput((prev) => prev.slice(0, -1));
        focusCodeInput();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [
    noteModalItem,
    paymentModalOpen,
    heldModalOpen,
    receiptOrder,
    deleteItemConfirm,
    itemCodeInput,
    numericError,
    cartItems,
    selectedBillItemId,
    handleSubmitItemCode,
    handleSaveOrKitchen,
    openPaymentFlow,
    focusCodeInput,
  ]);

  const updateQty = (itemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const updateMenuItemQty = (menuItemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) =>
          i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i
        )
        .filter((i) => i.quantity > 0)
    );
    focusCodeInput();
  };

  const removeItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleConfirmPayment = () => {
    let splitDetails = undefined;
    if (paymentMethod === "split") {
      const c = Number(splitCash) || 0;
      const u = Number(splitUpi) || 0;
      const cd = Number(splitCard) || 0;
      if (Math.round(c + u + cd) !== Math.round(totals.grandTotal)) {
        toast.error(
          `Split amounts (${formatCurrency(c + u + cd, cur)}) must equal Grand Total (${formatCurrency(totals.grandTotal, cur)}).`
        );
        return;
      }
      splitDetails = { cash: c, upi: u, card: cd };
    }

    if (editingOrderId) {
      const saveRes = createOrUpdateOrder({
        id: editingOrderId,
        orderType,
        tableId: orderType === "dine-in" ? tableId : undefined,
        items: cartItems,
        discountPercent,
        status: "completed",
        paymentMethod,
        paymentStatus: "paid",
        splitDetails,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: orderNotes.trim() || undefined,
        isHeld: false,
      });
      if (!saveRes.ok || !saveRes.order) {
        toast.error(saveRes.error || "Unable to complete payment");
        return;
      }
      completeOrderPayment(saveRes.order.id, paymentMethod, splitDetails);
      toast.success(`Payment settled for ${saveRes.order.billNumber}!`);
      setPaymentModalOpen(false);
      setReceiptOrder(saveRes.order);
      resetBill();
    } else {
      const createRes = createOrUpdateOrder({
        orderType,
        tableId: orderType === "dine-in" ? tableId : undefined,
        items: cartItems,
        discountPercent,
        status: "completed",
        paymentMethod,
        paymentStatus: "paid",
        splitDetails,
        customerName: customerName.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        notes: orderNotes.trim() || undefined,
        isHeld: false,
      });
      if (!createRes.ok || !createRes.order) {
        toast.error(createRes.error || "Unable to complete bill");
        return;
      }
      toast.success(`Bill ${createRes.order.billNumber} completed!`);
      setPaymentModalOpen(false);
      setReceiptOrder(createRes.order);
      resetBill();
    }
  };

  const handleClearBill = () => {
    if (editingOrderId) {
      const res = cancelOrder(editingOrderId, "Cleared at POS counter");
      if (!res.ok) {
        toast.error(res.error || "Unable to cancel order");
        return;
      }
      toast.warning("Active order cancelled.");
    }
    resetBill();
  };

  const existingOrderObj = editingOrderId
    ? orders.find((o) => o.id === editingOrderId)
    : undefined;
  const billNumberLabel = existingOrderObj
    ? existingOrderObj.billNumber
    : `#NKV-${nextBillSeq}`;

  return (
    <div className="flex flex-col lg:flex-row gap-3 lg:gap-3.5 lg:h-[calc(100vh-92px)] pb-24 lg:pb-0">
      {/* MOBILE / TABLET QUICK ORDER TYPE & TABLE STRIP */}
      <div className="lg:hidden rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-2.5 shadow-xs space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="grid grid-cols-3 gap-1.5 flex-1">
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
                onClick={() => setOrderType(ot.id)}
                className={cn(
                  "py-1.5 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                  orderType === ot.id
                    ? "bg-[#780B0B] text-white border-[#780B0B] shadow-xs"
                    : "bg-white text-[#3D2118] border-[#DECBAE]"
                )}
              >
                {ot.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHeldModalOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#DECBAE] text-[11px] font-bold text-[#780B0B] shrink-0 cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5 text-[#D58A20]" />
            <span>Held ({heldOrders.length})</span>
          </button>
        </div>

        {orderType === "dine-in" && (
          <div className="flex items-center gap-2">
            <UtensilsCrossed className="w-3.5 h-3.5 text-[#780B0B] shrink-0" />
            <select
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              aria-label="Select Dining Table"
              className="flex-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold text-[#3D2118] focus:outline-none focus:border-[#780B0B]"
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
      </div>

      {/* LEFT PANEL: Vertical Tamil Parent Categories */}
      <PosCategorySidebar
        categories={sortedCategories}
        menuItems={menuItems}
        selectedCatId={selectedCatId}
        onSelectCategory={(catId) => {
          setSelectedCatId(catId);
          setSearchQuery("");
          focusCodeInput();
        }}
        onReorderCategories={(orderedIds) => {
          const res = reorderCategories(orderedIds);
          if (res.ok) {
            toast.success("Category position saved");
          } else {
            toast.error(res.error || "Unable to reorder categories");
          }
        }}
      />

      {/* MIDDLE PANEL: Compact Numeric Bar + Smart Search + Quick Codes + Food Cards */}
      <div className="flex-1 min-w-0 flex flex-col gap-3 lg:h-full lg:overflow-hidden">
        {/* Compact Smart Numeric Billing + Smart Search Bar */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-3 shadow-sm space-y-2 shrink-0">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
            {/* Compact Item Code Bar */}
            <div className="lg:col-span-5 flex items-center gap-2 bg-white border-2 border-[#780B0B] rounded-xl px-3 py-1.5">
              <Hash className="w-4 h-4 text-[#780B0B] shrink-0" />
              <span className="text-[11px] font-bold text-[#780B0B] whitespace-nowrap">
                Code:
              </span>
              <input
                ref={codeInputRef}
                type="text"
                inputMode="decimal"
                enterKeyHint="go"
                value={itemCodeInput}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/[^0-9*xX×]/g, "");
                  setNumericError(null);
                  setItemCodeInput(cleaned);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    e.stopPropagation();
                    handleSubmitItemCode();
                  }
                }}
                placeholder="301 or 3*301"
                className="w-full text-sm sm:text-base font-extrabold tracking-wider text-[#3D2118] placeholder:text-[#B9A696] focus:outline-none bg-transparent min-w-0"
                aria-label="Item Code"
              />
              <button
                type="button"
                onClick={handleSubmitItemCode}
                title="Add item (Enter)"
                aria-label="Add item by code"
                className="px-2.5 py-1.5 rounded-lg bg-[#780B0B] hover:bg-[#580707] text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <CornerDownLeft className="w-4 h-4 text-[#E5B928]" />
              </button>
              <button
                type="button"
                onClick={() => setShowNumPadDrawer((v) => !v)}
                title="Toggle On-Screen Numeric Keypad"
                className={cn(
                  "p-1.5 rounded-lg border text-xs shrink-0 cursor-pointer",
                  showNumPadDrawer
                    ? "bg-[#E5B928] border-[#E5B928] text-[#3D2118]"
                    : "bg-[#FFF9EF] border-[#DECBAE] text-[#780B0B]"
                )}
              >
                <Keyboard className="w-4 h-4" />
              </button>
            </div>

            {/* Smart Search */}
            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Tamil, English, or code (F4)..."
                className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil focus:outline-none focus:border-[#780B0B]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    focusCodeInput();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A7468] hover:text-[#D43B36] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Veg / Egg / Non-Veg Filter */}
            <div className="lg:col-span-3 flex items-center justify-between bg-white border border-[#DECBAE] rounded-xl p-1">
              {(["all", "veg", "egg", "non-veg"] as const).map((vf) => (
                <button
                  key={vf}
                  type="button"
                  onClick={() => setVegFilter(vf)}
                  className={cn(
                    "flex-1 py-1.5 px-1.5 rounded-lg text-[11px] font-bold capitalize transition-colors cursor-pointer text-center whitespace-nowrap",
                    vegFilter === vf
                      ? vf === "veg"
                        ? "bg-[#24834A] text-white"
                        : vf === "egg"
                        ? "bg-[#D58A20] text-white"
                        : vf === "non-veg"
                        ? "bg-[#D43B36] text-white"
                        : "bg-[#780B0B] text-white"
                      : "text-[#8A7468] hover:text-[#3D2118]"
                  )}
                >
                  {vf === "all"
                    ? "All"
                    : vf === "veg"
                    ? "Veg"
                    : vf === "egg"
                    ? "Egg"
                    : "Non-Veg"}
                </button>
              ))}
            </div>
          </div>

          {/* Live Code Match Feedback OR Keyboard Shortcuts Hint */}
          {numericError ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#D43B36]/10 border border-[#D43B36]/30 text-xs font-bold text-[#D43B36] font-tamil">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{numericError}</span>
            </div>
          ) : matchedPreviewItem ? (
            <button
              type="button"
              onClick={handleSubmitItemCode}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#24834A]/10 hover:bg-[#24834A]/15 border border-[#24834A]/30 text-xs text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <VegIndicator type={matchedPreviewItem.vegType} />
                <span className="font-extrabold text-[#780B0B]">
                  {matchedPreviewItem.itemNumber}
                </span>
                <span className="font-bold text-[#3D2118] font-tamil truncate">
                  {matchedPreviewItem.nameTamil}
                </span>
                {parsedEntry.qty > 1 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#780B0B] text-white text-[10px] font-bold">
                    ×{parsedEntry.qty}
                  </span>
                )}
              </div>
              <span className="font-bold text-[#24834A] shrink-0">
                Tap / ENTER → {formatCurrency(matchedPreviewItem.price * parsedEntry.qty, cur)}
              </span>
            </button>
          ) : matchedPreviewCategory ? (
            <button
              type="button"
              onClick={handleSubmitItemCode}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#E5B928]/20 hover:bg-[#E5B928]/30 border border-[#E5B928]/50 text-xs text-left cursor-pointer"
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="px-1.5 py-0.5 rounded bg-[#780B0B] text-[#FFF9EF] text-[10px] font-extrabold">
                  {matchedPreviewCategory.numberSeriesStart}
                </span>
                <span className="font-bold text-[#3D2118] font-tamil truncate">
                  {matchedPreviewCategory.nameTamil}
                </span>
                <span className="text-[11px] text-[#8A7468] truncate hidden sm:inline">
                  ({matchedPreviewCategory.nameEnglish})
                </span>
              </div>
              <span className="font-bold text-[#780B0B] shrink-0">
                Tap / ENTER → Open
              </span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#8A7468] px-1">
              <span className="hidden sm:inline">
                Shortcuts: <strong>0–9</strong> Code • <strong>300</strong> Category •{" "}
                <strong>3*301</strong> Qty×Code • <strong>Enter</strong> Add/Open •{" "}
                <strong>F2</strong> Code • <strong>F4</strong> Search • <strong>F8</strong> Pay •{" "}
                <strong>F9</strong> Hold • <strong>Del</strong> Remove
              </span>
              <span className="sm:hidden">
                Tip: Tap <strong>#</strong> keypad • <strong>300</strong> Category •{" "}
                <strong>3*301</strong> Qty×Dish
              </span>
              {searchQuery && (
                <span className="font-semibold text-[#780B0B]">
                  Showing matches across all categories
                </span>
              )}
            </div>
          )}

          {/* Optional Compact On-Screen Touch NumPad */}
          {showNumPadDrawer && (
            <div className="grid grid-cols-6 sm:grid-cols-14 gap-1.5 pt-1.5 border-t border-[#EFE3CE]">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "*"].map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setNumericError(null);
                    setItemCodeInput((prev) =>
                      prev.length < 10 ? prev + key : prev
                    );
                  }}
                  className="py-2.5 sm:py-2 rounded-lg bg-white hover:bg-[#F6EBD5] active:scale-95 border border-[#DECBAE] text-sm font-extrabold text-[#3D2118] cursor-pointer"
                >
                  {key === "*" ? "×" : key}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setNumericError(null);
                  setItemCodeInput("");
                }}
                className="py-2.5 sm:py-2 rounded-lg bg-white hover:bg-[#EFE3CE] border border-[#DECBAE] text-xs font-extrabold text-[#D43B36] cursor-pointer"
                title="Clear Code"
              >
                C
              </button>
              <button
                type="button"
                onClick={() => {
                  setItemCodeInput((prev) => prev.slice(0, -1));
                }}
                className="py-2.5 sm:py-2 rounded-lg bg-[#F6EBD5] hover:bg-[#E5D5BA] text-[#3D2118] flex items-center justify-center cursor-pointer col-span-2 sm:col-span-1"
                title="Backspace"
              >
                <Delete className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleSubmitItemCode}
                className="py-2.5 sm:py-2 rounded-lg bg-[#780B0B] hover:bg-[#580707] text-[#E5B928] text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer col-span-4 sm:col-span-1"
                title="Submit Code"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
                <span>GO</span>
              </button>
            </div>
          )}
        </div>

        {/* QUICK CODE REFERENCE STRIP (Visible whenever a category is selected) */}
        {selectedCategoryObj && selectedCategoryItems.length > 0 && !searchQuery && (
          <div className="rounded-xl bg-[#FFF9EF] border border-[#E5D5BA] px-3 py-2 shrink-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-[11px] font-bold text-[#780B0B] font-tamil">
                {selectedCategoryObj.nameTamil} – QUICK CODE REFERENCE
              </span>
              <span className="text-[10px] text-[#8A7468]">
                Click any code or type on NumPad
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {selectedCategoryItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.available}
                  onClick={() => addItemToCart(item, 1)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    item.available
                      ? "bg-white border-[#DECBAE] hover:border-[#780B0B] hover:bg-[#F6EBD5]/60 text-[#3D2118]"
                      : "opacity-50 cursor-not-allowed bg-gray-100"
                  )}
                >
                  <span className="font-extrabold text-[#780B0B]">
                    {item.itemNumber}
                  </span>
                  <span className="font-tamil font-medium">– {item.nameTamil}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* SCROLLABLE FOOD ITEM CARDS GRID */}
        <div className="flex-1 lg:overflow-y-auto lg:pr-1">
          {filteredItems.length === 0 ? (
            <div className="rounded-2xl bg-[#FFF9EF] border border-dashed border-[#DECBAE] p-10 text-center">
              <p className="text-sm font-bold text-[#3D2118]">No matching menu items</p>
              <p className="text-xs text-[#8A7468] mt-1">
                Try another item code or clear your search filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3 pb-4 lg:pb-2">
              {filteredItems.map((item) => {
                const inCartQty =
                  cartItems.find((ci) => ci.menuItemId === item.id)?.quantity || 0;
                const justAdded = recentlyAddedId === item.id;

                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => item.available && addItemToCart(item, 1)}
                    onKeyDown={(e) => {
                      if ((e.key === "Enter" || e.key === " ") && item.available) {
                        e.preventDefault();
                        addItemToCart(item, 1);
                      }
                    }}
                    className={cn(
                      "group rounded-2xl bg-[#FFF9EF] border p-2.5 sm:p-3.5 flex flex-col justify-between gap-2 sm:gap-2.5 transition-all select-none shadow-xs",
                      item.available
                        ? "border-[#E5D5BA] hover:border-[#780B0B] hover:shadow-md cursor-pointer active:scale-[0.98]"
                        : "border-[#E5D5BA]/60 opacity-60 cursor-not-allowed bg-gray-50",
                      inCartQty > 0 && "border-2 border-[#780B0B] bg-white",
                      justAdded && "ring-4 ring-[#E5B928] scale-[1.01]"
                    )}
                  >
                    {/* Card Top: Thumbnail + Veg Badge + LARGE Item Code Badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <img
                          src={item.image}
                          alt={item.nameEnglish}
                          className="w-11 h-9 rounded-lg object-cover border border-[#EFE3CE] bg-white shrink-0"
                        />
                        <div className="flex flex-col gap-1">
                          <VegIndicator type={item.vegType} />
                          {!item.available ? (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#D43B36]/15 text-[#D43B36]">
                              Out
                            </span>
                          ) : inCartQty > 0 ? (
                            <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-[#24834A] text-white">
                              ×{inCartQty}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!item.available}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.available) addItemToCart(item, 1);
                        }}
                        title={`Quick add item #${item.itemNumber}`}
                        className="px-2.5 py-1 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-sm font-black tracking-wide shadow-xs shrink-0 cursor-pointer"
                      >
                        {item.itemNumber}
                      </button>
                    </div>

                    {/* Full-Width Tamil & English Name (No narrow squeezing!) */}
                    <div className="flex-1 space-y-0.5">
                      <p className="text-[15px] font-bold text-[#3D2118] font-tamil leading-snug">
                        {item.nameTamil}
                      </p>
                      <p className="text-[11px] text-[#8A7468] truncate">
                        {item.nameEnglish}
                      </p>
                    </div>

                      {/* Price + Icon-only +/- Stepper */}
                    <div className="flex items-center justify-between pt-2 border-t border-[#EFE3CE]">
                      <span className="text-sm sm:text-lg font-extrabold text-[#780B0B]">
                        {formatCurrency(item.price, cur)}
                      </span>
                      {!item.available ? (
                        <span className="w-9 h-9 sm:w-8 sm:h-8 rounded-xl bg-gray-200 text-gray-400 flex items-center justify-center">
                          <Plus className="w-4 h-4" />
                        </span>
                      ) : inCartQty > 0 ? (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 bg-[#F6EBD5] border border-[#780B0B]/30 rounded-xl p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() => updateMenuItemQty(item.id, -1)}
                            aria-label={`Decrease ${item.nameEnglish}`}
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-white hover:bg-[#EFE3CE] text-[#780B0B] flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-5 text-center text-xs font-extrabold text-[#3D2118]">
                            {inCartQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => addItemToCart(item, 1)}
                            aria-label={`Increase ${item.nameEnglish}`}
                            className="w-8 h-8 sm:w-7 sm:h-7 rounded-lg bg-[#780B0B] hover:bg-[#580707] text-white flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-[#E5B928]" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            addItemToCart(item, 1);
                          }}
                          aria-label={`Add ${item.nameEnglish}`}
                          className="w-9 h-9 sm:w-8 sm:h-8 rounded-xl bg-[#780B0B] group-hover:bg-[#580707] text-white flex items-center justify-center shadow-xs cursor-pointer"
                        >
                          <Plus className="w-4 h-4 text-[#E5B928]" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Desktop Fixed/Sticky Bill Panel */}
      <div className="hidden lg:block lg:w-[370px] xl:w-[400px] shrink-0 h-full">
        <PosBillPanel
          settings={settings}
          billNumberLabel={billNumberLabel}
          editingOrderObj={existingOrderObj}
          orderType={orderType}
          onChangeOrderType={setOrderType}
          tableId={tableId}
          onChangeTableId={setTableId}
          tables={tables}
          customerName={customerName}
          onChangeCustomerName={setCustomerName}
          customerPhone={customerPhone}
          onChangeCustomerPhone={setCustomerPhone}
          cartItems={cartItems}
          selectedBillItemId={selectedBillItemId}
          onSelectBillItem={setSelectedBillItemId}
          onUpdateQty={updateQty}
          onRemoveItem={removeItem}
          onOpenItemNote={(ci) => {
            setNoteModalItem(ci);
            setNoteDraft(ci.notes || "");
          }}
          orderNotes={orderNotes}
          onChangeOrderNotes={setOrderNotes}
          discountPercent={discountPercent}
          onChangeDiscountPercent={setDiscountPercent}
          totals={totals}
          heldCount={heldOrders.length}
          onOpenHeldModal={() => setHeldModalOpen(true)}
          onClearBill={handleClearBill}
          onHoldBill={() => handleSaveOrKitchen(true)}
          onSaveOrder={() => handleSaveOrKitchen(false)}
          onOpenPayment={openPaymentFlow}
          onPrintExisting={() => existingOrderObj && setReceiptOrder(existingOrderObj)}
        />
      </div>

      {/* MOBILE / TABLET EXPANDABLE BILL BAR & DRAWER */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#780B0B] text-white px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] shadow-2xl border-t-2 border-[#E5B928] flex items-center justify-between gap-2 no-print">
        <button
          type="button"
          onClick={() => setMobileBillOpen(true)}
          className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
        >
          <div className="relative p-2 rounded-xl bg-[#E5B928] text-[#3D2118] shrink-0">
            <ShoppingBag className="w-4 h-4" />
            {cartItems.length > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-white text-[#780B0B] text-[10px] font-black flex items-center justify-center shadow-xs">
                {cartItems.reduce((s, i) => s + i.quantity, 0)}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold truncate">
              {formatCurrency(totals.grandTotal, cur)} • Bill
            </p>
            <p className="text-[10px] text-[#F6EBD5]/85 flex items-center gap-0.5 truncate">
              <span>{billNumberLabel}</span>
              <ChevronUp className="w-3 h-3 shrink-0" />
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => handleSaveOrKitchen(false)}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#E5B928] text-[#3D2118] text-xs font-extrabold cursor-pointer"
            title="Send to Kitchen / Save KOT"
          >
            <ChefHat className="w-3.5 h-3.5" />
            <span>KOT</span>
          </button>
          <button
            type="button"
            onClick={openPaymentFlow}
            className="px-3.5 py-2 rounded-xl bg-[#24834A] text-white text-xs font-extrabold shadow-xs cursor-pointer"
          >
            Pay {formatCurrency(totals.grandTotal, cur)}
          </button>
        </div>
      </div>

      {mobileBillOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/55 flex flex-col justify-end no-print"
          onClick={() => setMobileBillOpen(false)}
        >
          <div
            className="bg-[#FFF9EF] rounded-t-3xl h-[92dvh] max-h-[92dvh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-2.5 bg-[#580707] text-white shrink-0">
              <span className="text-xs font-bold">
                Current Bill • {billNumberLabel}
              </span>
              <button
                type="button"
                onClick={() => setMobileBillOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                aria-label="Close Bill Drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
              <PosBillPanel
                settings={settings}
                billNumberLabel={billNumberLabel}
                editingOrderObj={existingOrderObj}
                orderType={orderType}
                onChangeOrderType={setOrderType}
                tableId={tableId}
                onChangeTableId={setTableId}
                tables={tables}
                customerName={customerName}
                onChangeCustomerName={setCustomerName}
                customerPhone={customerPhone}
                onChangeCustomerPhone={setCustomerPhone}
                cartItems={cartItems}
                selectedBillItemId={selectedBillItemId}
                onSelectBillItem={setSelectedBillItemId}
                onUpdateQty={updateQty}
                onRemoveItem={removeItem}
                onOpenItemNote={(ci) => {
                  setNoteModalItem(ci);
                  setNoteDraft(ci.notes || "");
                }}
                orderNotes={orderNotes}
                onChangeOrderNotes={setOrderNotes}
                discountPercent={discountPercent}
                onChangeDiscountPercent={setDiscountPercent}
                totals={totals}
                heldCount={heldOrders.length}
                onOpenHeldModal={() => setHeldModalOpen(true)}
                onClearBill={handleClearBill}
                onHoldBill={() => {
                  handleSaveOrKitchen(true);
                  setMobileBillOpen(false);
                }}
                onSaveOrder={() => {
                  handleSaveOrKitchen(false);
                  setMobileBillOpen(false);
                }}
                onOpenPayment={() => {
                  setMobileBillOpen(false);
                  openPaymentFlow();
                }}
                onPrintExisting={() =>
                  existingOrderObj && setReceiptOrder(existingOrderObj)
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* Special Instructions Modal */}
      <Modal
        open={Boolean(noteModalItem)}
        onClose={() => setNoteModalItem(null)}
        title="Item Special Instructions"
        subtitle={noteModalItem?.nameTamil}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="e.g., Less oil, extra gravy, crispy roast..."
            className="w-full p-3 rounded-xl bg-white border border-[#DECBAE] text-sm focus:outline-none focus:border-[#780B0B]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteModalItem(null)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!noteModalItem) return;
                setCartItems((prev) =>
                  prev.map((i) =>
                    i.id === noteModalItem.id
                      ? { ...i, notes: noteDraft.trim() || undefined }
                      : i
                  )
                );
                setNoteModalItem(null);
              }}
              className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold"
            >
              Save Note
            </button>
          </div>
        </div>
      </Modal>

      {/* Held Orders Modal */}
      <Modal
        open={heldModalOpen}
        onClose={() => setHeldModalOpen(false)}
        title="Held Bills"
        subtitle="Resume any paused customer order"
        maxWidth="md"
      >
        {heldOrders.length === 0 ? (
          <p className="text-sm text-[#8A7468] text-center py-6">
            No held bills at the moment.
          </p>
        ) : (
          <div className="space-y-2.5">
            {heldOrders.map((ho) => (
              <div
                key={ho.id}
                className="flex items-center justify-between p-3.5 rounded-xl bg-white border border-[#EFE3CE]"
              >
                <div>
                  <p className="text-sm font-bold text-[#780B0B]">
                    {ho.billNumber} •{" "}
                    {ho.tableNumber ? `Table ${ho.tableNumber}` : ho.orderType.toUpperCase()}
                  </p>
                  <p className="text-xs text-[#8A7468] font-tamil">
                    {ho.items
                      .map((i) => `#${i.itemNumber} ${i.nameTamil} ×${i.quantity}`)
                      .join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[#3D2118]">
                    {formatCurrency(ho.grandTotal, cur)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      loadOrderIntoPos(ho);
                      setHeldModalOpen(false);
                      toast.success(`Resumed ${ho.billNumber}`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    Resume
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Complete Payment Modal */}
      <Modal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title="Complete Payment"
        subtitle={`Amount Payable: ${formatCurrency(totals.grandTotal, cur)}`}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-[#EFE3CE] text-center">
            <p className="text-xs text-[#8A7468]">Grand Total</p>
            <p className="text-3xl font-bold text-[#780B0B] mt-1">
              {formatCurrency(totals.grandTotal, cur)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { id: "cash", label: "Cash", icon: Wallet },
              { id: "upi", label: "UPI / QR", icon: Smartphone },
              { id: "card", label: "Card", icon: CreditCard },
              { id: "split", label: "Split Payment", icon: Split },
            ].map((pm) => {
              const Icon = pm.icon;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                  className={cn(
                    "flex items-center gap-2.5 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer",
                    paymentMethod === pm.id
                      ? "bg-[#780B0B] text-white border-[#780B0B]"
                      : "bg-white text-[#3D2118] border-[#DECBAE] hover:border-[#780B0B]"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span>{pm.label}</span>
                </button>
              );
            })}
          </div>

          {paymentMethod === "split" && (
            <div className="p-3.5 rounded-xl bg-white border border-[#EFE3CE] space-y-2.5">
              <p className="text-xs font-bold text-[#3D2118]">
                Split Breakdown (Must sum to {formatCurrency(totals.grandTotal, cur)})
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] text-[#8A7468]">Cash</label>
                  <input
                    type="number"
                    min={0}
                    value={splitCash}
                    onChange={(e) => setSplitCash(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DECBAE] text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#8A7468]">UPI</label>
                  <input
                    type="number"
                    min={0}
                    value={splitUpi}
                    onChange={(e) => setSplitUpi(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DECBAE] text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-[#8A7468]">Card</label>
                  <input
                    type="number"
                    min={0}
                    value={splitCard}
                    onChange={(e) => setSplitCard(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#DECBAE] text-xs font-bold"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleConfirmPayment}
              className="px-5 py-2.5 rounded-xl bg-[#24834A] hover:bg-[#1d6b3c] text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              Confirm Payment &amp; Print
            </button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteItemConfirm)}
        onClose={() => setDeleteItemConfirm(null)}
        onConfirm={() => {
          if (!deleteItemConfirm) return;
          removeItem(deleteItemConfirm.id);
          toast.info(`Removed ${deleteItemConfirm.nameTamil} from bill.`);
        }}
        title="Remove Selected Bill Item?"
        message={`Remove #${deleteItemConfirm?.itemNumber} ${deleteItemConfirm?.nameTamil} from the current bill?`}
        confirmLabel="Remove Item"
      />

      <ReceiptModal
        open={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        settings={settings}
      />
    </div>
  );
}

export default function PosPage() {
  return (
    <AppShell requiredModule="pos" fullWidth>
      <Suspense fallback={<div className="p-8 text-sm">Loading Smart POS...</div>}>
        <PosInner />
      </Suspense>
    </AppShell>
  );
}
