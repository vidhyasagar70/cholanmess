"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  CreditCard,
  Flame,
  Lock,
  LogIn,
  MapPin,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Smartphone,
  Store,
  Trash2,
  Truck,
  UserPlus,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import { CustomerShell } from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { calculateOrderTotals } from "@/lib/calculations";
import { VegIndicator } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { cn, formatCurrency } from "@/lib/utils";
import type {
  CustomerOrderType,
  CustomerPaymentOption,
  MenuItem,
  VegType,
} from "@/types";
import { toast } from "sonner";

export default function CustomerMenuPage() {
  const router = useRouter();
  const { isCustomerAuthenticated, customer, loginCustomer } = useCustomerAuth();
  const categories = useErpStore((s) => s.categories);
  const menuItems = useErpStore((s) => s.menuItems);
  const settings = useErpStore((s) => s.settings);
  const demoCart = useErpStore((s) => s.demoCart);
  const addToDemoCart = useErpStore((s) => s.addToDemoCart);
  const updateDemoCartQty = useErpStore((s) => s.updateDemoCartQty);
  const clearDemoCart = useErpStore((s) => s.clearDemoCart);
  const placeCustomerOrder = useErpStore((s) => s.placeCustomerOrder);

  const cur = settings.currencySymbol || "₹";

  const [selectedCatId, setSelectedCatId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [vegFilter, setVegFilter] = useState<"all" | VegType>("all");
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [loginPromptOpen, setLoginPromptOpen] = useState(false);

  // Checkout Drawer / Modal State
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [orderType, setOrderType] = useState<CustomerOrderType>("takeaway");
  const [paymentOption, setPaymentOption] = useState<CustomerPaymentOption>("cash");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [instructions, setInstructions] = useState("");

  useEffect(() => {
    const paramCat = new URLSearchParams(window.location.search).get("cat");
    if (paramCat) {
      const id = setTimeout(() => setSelectedCatId(paramCat), 0);
      return () => clearTimeout(id);
    }
  }, []);

  const enabledCategories = useMemo(
    () =>
      [...categories]
        .filter((c) => c.enabled)
        .sort((a, b) => a.order - b.order),
    [categories]
  );

  const enabledCategoryIds = useMemo(
    () => new Set(enabledCategories.map((c) => c.id)),
    [enabledCategories]
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...menuItems]
      .filter((m) => {
        if (!m.enabled || !enabledCategoryIds.has(m.categoryId)) return false;
        if (!q && selectedCatId !== "all" && m.categoryId !== selectedCatId) {
          return false;
        }
        if (vegFilter !== "all" && m.vegType !== vegFilter) return false;
        if (q) {
          const hit =
            m.nameTamil.toLowerCase().includes(q) ||
            m.nameEnglish.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => a.itemNumber - b.itemNumber);
  }, [menuItems, enabledCategoryIds, selectedCatId, vegFilter, search]);

  const cartLines = useMemo(() => {
    return demoCart
      .map((ci) => {
        const m = menuItems.find(
          (x) => x.id === ci.menuItemId && x.enabled && x.available
        );
        if (!m) return null;
        return { item: m, quantity: ci.quantity };
      })
      .filter(Boolean) as Array<{ item: MenuItem; quantity: number }>;
  }, [demoCart, menuItems]);

  const cartTotals = useMemo(
    () =>
      calculateOrderTotals(
        cartLines.map((l) => ({ price: l.item.price, quantity: l.quantity })),
        0,
        settings.taxRate,
        settings.taxEnabled
      ),
    [cartLines, settings.taxRate, settings.taxEnabled]
  );

  const totalCartQty = cartLines.reduce((s, l) => s + l.quantity, 0);

  const handleOrderClick = (item: MenuItem) => {
    if (!item.available) {
      toast.warning(`${item.nameTamil} is currently unavailable.`);
      return;
    }
    if (!isCustomerAuthenticated) {
      setLoginPromptOpen(true);
      toast.info("Please Sign In or Create an Account to order.");
      return;
    }
    const res = addToDemoCart(item.id, 1);
    if (res.ok) {
      toast.success(`Added ${item.nameTamil} to your cart`);
    } else {
      toast.error(res.error || "Unable to add item");
    }
  };

  const openCheckout = () => {
    if (!isCustomerAuthenticated) {
      setLoginPromptOpen(true);
      return;
    }
    setCustName(customer?.name || "");
    setCustPhone(customer?.mobile || "");
    setCheckoutOpen(true);
  };

  const handlePlaceOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCustomerAuthenticated) {
      setCheckoutOpen(false);
      setLoginPromptOpen(true);
      return;
    }
    if (!custName.trim() || !custPhone.trim()) {
      toast.error("Please enter your name and mobile number.");
      return;
    }
    if (orderType === "delivery" && !deliveryAddress.trim()) {
      toast.error("Please enter your delivery address in Vadipatti / Madurai.");
      return;
    }

    const res = placeCustomerOrder({
      orderType,
      paymentOption,
      customerName: custName,
      customerPhone: custPhone,
      deliveryAddress,
      instructions,
    });

    if (!res.ok) {
      toast.error(res.error || "Unable to place order");
      return;
    }

    toast.success(
      `Order ${res.order?.orderNumber} placed! Sent to Nellai Kari Virundhu kitchen.`
    );
    setCheckoutOpen(false);
    setDeliveryAddress("");
    setInstructions("");
    router.push("/customer/orders");
  };

  return (
    <CustomerShell>
      <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-5 sm:py-6 space-y-5 sm:space-y-6 pb-36 md:pb-24">
        {/* Guest Notice Banner when viewing menu BEFORE login */}
        {!isCustomerAuthenticated && (
          <div className="rounded-2xl bg-[#FFF9EF] border-2 border-[#E5B928] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#780B0B] text-[#E5B928] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#3D2118]">
                  Viewing Full Menu (Guest Mode)
                </p>
                <p className="text-xs text-[#8A7468]">
                  Browse all 12 categories and prices freely. Sign in or create a
                  customer account to add dishes and checkout!
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/customer/signin"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-bold"
              >
                <LogIn className="w-3.5 h-3.5 text-[#E5B928]" />
                Sign In to Order
              </Link>
              <Link
                href="/customer/signup"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E5B928] text-[#3D2118] text-xs font-bold"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Create Account
              </Link>
            </div>
          </div>
        )}

        {/* Featured Biryani Hero Strip */}
        <div className="rounded-3xl bg-[#780B0B] text-white overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-lg border border-[#E5B928]/40">
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
            <span className="inline-flex items-center gap-1.5 w-fit px-3 py-1 rounded-full bg-[#E5B928] text-[#3D2118] text-[11px] font-extrabold uppercase">
              <Flame className="w-3.5 h-3.5" />
              Featured Category • பிரியாணி
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-tamil">
              நெல்லை கறிவிருந்து — Complete Restaurant Menu
            </h1>
            <p className="text-xs sm:text-sm text-[#F6EBD5]/85 leading-relaxed">
              Live menu synced from {settings.hotelName}. Explore Seeraga Samba
              Biryani, Madurai Kari Dosai, Bun Parotta, Tandoori &amp; Grill, and
              22 Chicken Specials.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedCatId("cat_biryani")}
                className="px-4 py-2 rounded-xl bg-[#E5B928] text-[#3D2118] text-xs font-extrabold cursor-pointer"
              >
                Explore பிரியாணி (Biryani) →
              </button>
              <button
                type="button"
                onClick={() => setSelectedCatId("cat_chicken")}
                className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
              >
                சிக்கன் (Chicken)
              </button>
              {isCustomerAuthenticated && (
                <button
                  type="button"
                  onClick={openCheckout}
                  className="px-4 py-2 rounded-xl bg-[#580707] border border-[#E5B928]/50 text-[#E5B928] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Cart &amp; Checkout ({totalCartQty})
                </button>
              )}
            </div>
          </div>
          <div className="md:col-span-5 h-48 md:h-auto">
            <img
              src="/images/biryani-feast.jpg"
              alt="Nellai Kari Virundhu Biryani"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* Search, Veg/Egg/Non-Veg Classification Filter & Category Strip */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes in Tamil or English (e.g. பிரியாணி, Mutton, Dosai)..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-xs sm:text-sm font-tamil focus:outline-none focus:border-[#780B0B]"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8A7468] hover:text-[#D43B36] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 bg-white border border-[#DECBAE] rounded-xl p-1 shrink-0">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "veg", label: "Veg (சைவம்)" },
                  { id: "egg", label: "Egg (முட்டை)" },
                  { id: "non-veg", label: "Non-Veg (அசைவம்)" },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVegFilter(f.id)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer font-tamil",
                    vegFilter === f.id
                      ? f.id === "veg"
                        ? "bg-[#24834A] text-white"
                        : f.id === "egg"
                        ? "bg-[#D58A20] text-white"
                        : f.id === "non-veg"
                        ? "bg-[#780B0B] text-white"
                        : "bg-[#3D2118] text-white"
                      : "text-[#8A7468] hover:text-[#3D2118]"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCatId("all")}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer",
                selectedCatId === "all"
                  ? "bg-[#780B0B] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
              )}
            >
              All Categories ({enabledCategories.length})
            </button>
            {enabledCategories.map((cat) => {
              const count = menuItems.filter(
                (m) => m.enabled && m.categoryId === cat.id
              ).length;
              const isBiryani = cat.id === "cat_biryani";
              const active = selectedCatId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCatId(cat.id)}
                  className={cn(
                    "px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 font-tamil cursor-pointer transition-all",
                    active
                      ? "bg-[#780B0B] text-white shadow-sm"
                      : isBiryani
                      ? "bg-[#E5B928]/30 border border-[#D58A20] text-[#3D2118] hover:bg-[#E5B928]/50"
                      : "bg-white border border-[#DECBAE] text-[#3D2118] hover:border-[#780B0B]"
                  )}
                >
                  {cat.nameTamil} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu Cards Grid */}
        {visibleItems.length === 0 ? (
          <div className="rounded-2xl bg-[#FFF9EF] border border-dashed border-[#DECBAE] p-12 text-center">
            <p className="text-base font-bold text-[#3D2118]">
              No menu items match this filter
            </p>
            <p className="text-xs text-[#8A7468] mt-1">
              Try clearing your search or selecting another category.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4">
            {visibleItems.map((item) => {
              const cat = enabledCategories.find((c) => c.id === item.categoryId);
              const inCart = isCustomerAuthenticated
                ? cartLines.find((l) => l.item.id === item.id)?.quantity || 0
                : 0;
              const typeLabel =
                item.vegType === "veg"
                  ? "Veg"
                  : item.vegType === "egg"
                  ? "Egg"
                  : "Non-Veg";

              return (
                <div
                  key={item.id}
                  className={cn(
                    "group rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-2.5 sm:p-3.5 shadow-xs hover:shadow-lg hover:border-[#780B0B]/50 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-2 sm:gap-3",
                    inCart > 0 && "ring-2 ring-[#780B0B]/30 border-[#780B0B]",
                    !item.available && "opacity-75 bg-gray-50"
                  )}
                >
                  <div className="space-y-2">
                    <div
                      onClick={() => setDetailItem(item)}
                      className="relative h-24 sm:h-36 rounded-xl overflow-hidden bg-white border border-[#EFE3CE] cursor-pointer"
                    >
                      <img
                        src={item.image}
                        alt={item.nameEnglish}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/15" />
                      <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2 rounded-full bg-white/95 backdrop-blur-xs shadow-xs">
                        <VegIndicator type={item.vegType} />
                        <span className="hidden sm:inline text-[10px] font-bold text-[#3D2118] uppercase">
                          {typeLabel}
                        </span>
                      </div>
                      <span className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 max-w-[85%] truncate px-1.5 py-0.5 sm:px-2 rounded-md bg-[#780B0B]/90 text-[#FFF9EF] text-[9px] sm:text-[10px] font-bold font-tamil">
                        {cat?.nameTamil}
                      </span>
                      {!item.available && (
                        <div className="absolute inset-0 bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-2">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D43B36] text-white text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wide shadow">
                            <Ban className="w-3 h-3" />
                            Out of Stock
                          </span>
                        </div>
                      )}
                    </div>

                    <div
                      onClick={() => setDetailItem(item)}
                      className="cursor-pointer space-y-0.5"
                    >
                      <h3 className="text-sm sm:text-base font-bold text-[#3D2118] font-tamil leading-snug line-clamp-2">
                        {item.nameTamil}
                      </h3>
                      <p className="text-[11px] sm:text-xs font-semibold text-[#780B0B]/80 truncate">
                        {item.nameEnglish}
                      </p>
                      <p className="hidden sm:line-clamp-2 text-xs text-[#8A7468] mt-1">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 sm:pt-3 border-t border-[#EFE3CE] flex items-center justify-between gap-1.5">
                    <div className="min-w-0">
                      <span className="text-sm sm:text-lg font-extrabold text-[#780B0B]">
                        {formatCurrency(item.price, cur)}
                      </span>
                      {!item.available && (
                        <span className="hidden sm:block text-[10px] font-bold text-[#D43B36]">
                          Currently Unavailable
                        </span>
                      )}
                    </div>

                    {!item.available ? (
                      <button
                        type="button"
                        disabled
                        aria-disabled="true"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-[#D43B36]/12 border border-[#D43B36]/30 text-[#D43B36] text-[10px] sm:text-xs font-extrabold cursor-not-allowed shrink-0"
                      >
                        <Ban className="w-3 h-3" />
                        <span>Out of Stock</span>
                      </button>
                    ) : isCustomerAuthenticated ? (
                      inCart > 0 ? (
                        <div className="flex items-center gap-1 sm:gap-1.5 bg-white border border-[#780B0B] rounded-xl px-1.5 py-0.5 sm:px-2 sm:py-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateDemoCartQty(item.id, -1)}
                            className="w-6 h-6 rounded-lg bg-[#F6EBD5] flex items-center justify-center cursor-pointer"
                            aria-label={`Decrease ${item.nameEnglish}`}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 sm:w-5 text-center text-xs font-extrabold text-[#780B0B]">
                            {inCart}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOrderClick(item)}
                            className="w-6 h-6 rounded-lg bg-[#780B0B] text-white flex items-center justify-center cursor-pointer"
                            aria-label={`Increase ${item.nameEnglish}`}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOrderClick(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-[11px] sm:text-xs font-bold cursor-pointer transition-colors shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#E5B928]" />
                          <span className="sm:hidden">Add</span>
                          <span className="hidden sm:inline">Add to Cart</span>
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOrderClick(item)}
                        className="inline-flex items-center gap-1 px-2 py-1.5 sm:px-3 sm:py-2 rounded-xl bg-[#E5B928]/35 hover:bg-[#E5B928]/60 border border-[#D58A20]/40 text-[#3D2118] text-[10px] sm:text-xs font-bold cursor-pointer transition-colors shrink-0"
                      >
                        <Lock className="w-3 h-3 text-[#780B0B]" />
                        <span className="sm:hidden">Order</span>
                        <span className="hidden sm:inline">Sign In to Order</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Cart & Checkout Bar for Logged-In Customers (positioned cleanly above Mobile Bottom Nav) */}
      {isCustomerAuthenticated && totalCartQty > 0 && (
        <div className="fixed bottom-[76px] md:bottom-5 left-1/2 -translate-x-1/2 z-30 w-[94%] max-w-2xl rounded-2xl bg-gradient-to-r from-[#580707] via-[#780B0B] to-[#580707] text-white px-4 sm:px-5 py-3 shadow-2xl border-2 border-[#E5B928] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E5B928] text-[#3D2118] flex items-center justify-center font-extrabold">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold">
                {totalCartQty} item(s) • {formatCurrency(cartTotals.grandTotal, cur)}
              </p>
              <p className="text-[11px] text-[#F6EBD5]/80">
                Includes {settings.taxEnabled ? `${cartTotals.taxPercent}% GST` : "No GST"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openCheckout}
            className="px-5 py-2.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs sm:text-sm font-extrabold cursor-pointer shadow"
          >
            Proceed to Checkout →
          </button>
        </div>
      )}

      {/* Dish Detail Modal */}
      <Modal
        open={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.nameTamil || "Dish Details"}
        subtitle={detailItem ? detailItem.nameEnglish : ""}
        maxWidth="sm"
      >
        {detailItem && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <img
                src={detailItem.image}
                alt={detailItem.nameEnglish}
                className="w-24 h-20 rounded-2xl object-cover bg-white border border-[#EFE3CE]"
              />
              <div>
                <div className="flex items-center gap-2">
                  <VegIndicator type={detailItem.vegType} />
                  <span className="text-xs font-bold uppercase text-[#8A7468]">
                    {detailItem.vegType}
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-[#780B0B] mt-1">
                  {formatCurrency(detailItem.price, cur)}
                </p>
                <p
                  className={cn(
                    "text-xs font-bold mt-0.5",
                    detailItem.available ? "text-[#24834A]" : "text-[#D43B36]"
                  )}
                >
                  {detailItem.available
                    ? "Available Today"
                    : "Out of Stock • தற்போது கையிருப்பில் இல்லை"}
                </p>
              </div>
            </div>
            <p className="text-sm text-[#3D2118] leading-relaxed">
              {detailItem.description}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
              >
                Close
              </button>
              {detailItem.available ? (
                <button
                  type="button"
                  onClick={() => {
                    setDetailItem(null);
                    handleOrderClick(detailItem);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-bold cursor-pointer"
                >
                  {isCustomerAuthenticated ? "Add to Cart" : "Sign In to Order"}
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D43B36]/15 border border-[#D43B36]/35 text-[#D43B36] text-xs font-extrabold cursor-not-allowed"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Out of Stock
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Sign In Required Modal (when guest tries to order before logging in) */}
      <Modal
        open={loginPromptOpen}
        onClose={() => setLoginPromptOpen(false)}
        title="Sign In Required to Order"
        subtitle="Nellai Kari Virundhu Customer Checkout"
        maxWidth="sm"
      >
        <div className="space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#780B0B]/10 text-[#780B0B] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <p className="text-xs text-[#3D2118] leading-relaxed">
            Anyone can browse our full 12-category menu. Please sign in or create
            a customer account to add dishes to your cart and complete checkout.
          </p>
          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <Link
              href="/customer/signin"
              className="py-2.5 rounded-xl bg-[#780B0B] text-white text-xs font-bold text-center"
            >
              Sign In
            </Link>
            <Link
              href="/customer/signup"
              className="py-2.5 rounded-xl bg-[#E5B928] text-[#3D2118] text-xs font-bold text-center"
            >
              Create Account
            </Link>
          </div>
          <button
            type="button"
            onClick={() => {
              const res = loginCustomer("customer@demo.com", "customer123", true);
              if (res.ok) {
                setLoginPromptOpen(false);
                toast.success("Signed in as Demo Customer! You can now order.");
              }
            }}
            className="w-full py-2 rounded-xl border border-[#DECBAE] bg-white hover:bg-[#F6EBD5] text-xs font-semibold text-[#780B0B] cursor-pointer"
          >
            Quick Demo Sign In (customer@demo.com)
          </button>
        </div>
      </Modal>

      {/* Full Customer Checkout Modal */}
      <Modal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Customer Checkout"
        subtitle="Review items, select order type & payment option"
        maxWidth="lg"
      >
        {cartLines.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#8A7468]">
            Your cart is empty. Add items from the menu first!
          </p>
        ) : (
          <form onSubmit={handlePlaceOrder} className="space-y-5">
            {/* Cart Items Review */}
            <div className="rounded-xl bg-white border border-[#EFE3CE] divide-y divide-[#F6EBD5] max-h-52 overflow-y-auto">
              {cartLines.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold font-tamil text-[#3D2118] truncate">
                      {item.nameTamil}
                    </p>
                    <p className="text-[11px] text-[#8A7468]">
                      {formatCurrency(item.price, cur)} × {quantity} ={" "}
                      <strong className="text-[#780B0B]">
                        {formatCurrency(item.price * quantity, cur)}
                      </strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateDemoCartQty(item.id, -1)}
                      className="w-7 h-7 rounded-lg bg-[#F6EBD5] flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center font-bold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateDemoCartQty(item.id, 1)}
                      className="w-7 h-7 rounded-lg bg-[#780B0B] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Type Selection */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D2118]">
                1. Choose Order Type
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "takeaway", label: "Pickup / Takeaway", icon: Store },
                    { id: "delivery", label: "Local Delivery", icon: Truck },
                    { id: "dine-in", label: "Dine-in Pre-order", icon: UtensilsCrossed },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setOrderType(opt.id)}
                      className={cn(
                        "flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-all",
                        orderType === opt.id
                          ? "bg-[#780B0B] text-white border-[#780B0B]"
                          : "bg-white text-[#3D2118] border-[#DECBAE]"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-center">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Customer Contact & Address */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Your Name *</label>
                <input
                  type="text"
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  value={custPhone}
                  onChange={(e) => setCustPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                  required
                />
              </div>
              {orderType === "delivery" && (
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#780B0B]" />
                    Delivery Address (Vadipatti / Madurai) *
                  </label>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Door No, Street, Landmark, Vadipatti..."
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                    required
                  />
                </div>
              )}
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">
                  Cooking / Packing Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Less spicy, extra mutton salna, banana leaf pack"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
                />
              </div>
            </div>

            {/* Payment Option */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-[#3D2118]">
                2. Select Payment Option (Frontend Demo)
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "cash", label: "Cash on Pickup/Delivery", icon: Wallet },
                    { id: "upi", label: "UPI (GPay / PhonePe)", icon: Smartphone },
                    { id: "card", label: "Card Payment", icon: CreditCard },
                  ] as const
                ).map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentOption(pm.id)}
                      className={cn(
                        "flex flex-col sm:flex-row items-center justify-center gap-1.5 p-2.5 rounded-xl border text-[11px] font-bold cursor-pointer",
                        paymentOption === pm.id
                          ? "bg-[#780B0B] text-white border-[#780B0B]"
                          : "bg-white text-[#3D2118] border-[#DECBAE]"
                      )}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="text-center">{pm.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Totals Summary */}
            <div className="rounded-xl bg-white border border-[#EFE3CE] p-3.5 space-y-1 text-xs">
              <div className="flex justify-between text-[#8A7468]">
                <span>Subtotal</span>
                <span>{formatCurrency(cartTotals.subtotal, cur)}</span>
              </div>
              <div className="flex justify-between text-[#8A7468]">
                <span>
                  GST ({settings.taxEnabled ? `${cartTotals.taxPercent}%` : "0%"})
                </span>
                <span>{formatCurrency(cartTotals.taxAmount, cur)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#780B0B] pt-1.5 border-t border-[#EFE3CE]">
                <span>Total Payable</span>
                <span>{formatCurrency(cartTotals.grandTotal, cur)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  clearDemoCart();
                  setCheckoutOpen(false);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#D43B36] hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear Cart
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#DECBAE] text-xs font-semibold"
                >
                  Continue Browsing
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#24834A] hover:bg-[#1d6b3c] text-white text-xs font-bold shadow cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Place Order ({formatCurrency(cartTotals.grandTotal, cur)})
                </button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </CustomerShell>
  );
}
