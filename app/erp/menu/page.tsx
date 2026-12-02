"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  FolderPlus,
  ImagePlus,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/layout/app-shell";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { getNextAvailableItemNumber } from "@/lib/mock-data/menu";
import { cn, formatCurrency } from "@/lib/utils";
import type { CategoryIconName, MenuCategory, MenuItem, VegType } from "@/types";
import { VegIndicator } from "@/components/ui/status-badge";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "sonner";

const IMAGE_PRESETS = [
  { label: "Meals (சாப்பாடு)", value: "/images/menu/meals.svg" },
  { label: "Tiffin (டின்னர்)", value: "/images/menu/tiffin.svg" },
  { label: "Dosai (தோசை)", value: "/images/menu/dosai.svg" },
  { label: "Uthappam (ஊத்தப்பம்)", value: "/images/menu/uthappam.svg" },
  { label: "Mutton (மட்டன்)", value: "/images/menu/mutton.svg" },
  { label: "Rice & Noodles", value: "/images/menu/rice-noodles.svg" },
  { label: "Side Dish (சைடிஷ்)", value: "/images/menu/sidedish.svg" },
  { label: "Biryani (பிரியாணி)", value: "/images/menu/biryani.svg" },
  { label: "Parotta (புரோட்டா)", value: "/images/menu/parotta.svg" },
  { label: "Tandoori & Grill", value: "/images/menu/tandoori.svg" },
  { label: "Egg (முட்டை)", value: "/images/menu/egg.svg" },
  { label: "Chicken (சிக்கன்)", value: "/images/menu/chicken.svg" },
  { label: "Biryani Photo", value: "/images/biryani-feast.jpg" },
  { label: "Tandoori & Parotta Photo", value: "/images/tandoori-parotta.jpg" },
  { label: "Feast Photo", value: "/images/food-feast.jpg" },
];

const CATEGORY_ICONS: CategoryIconName[] = [
  "Utensils",
  "Coffee",
  "Disc",
  "Flame",
  "ChefHat",
  "Soup",
  "UtensilsCrossed",
  "Layers",
  "Egg",
  "Drumstick",
];

export default function MenuManagementPage() {
  const categories = useErpStore((s) => s.categories);
  const menuItems = useErpStore((s) => s.menuItems);
  const settings = useErpStore((s) => s.settings);
  const addCategory = useErpStore((s) => s.addCategory);
  const updateCategory = useErpStore((s) => s.updateCategory);
  const deleteCategory = useErpStore((s) => s.deleteCategory);
  const reorderCategory = useErpStore((s) => s.reorderCategory);
  const addMenuItem = useErpStore((s) => s.addMenuItem);
  const updateMenuItem = useErpStore((s) => s.updateMenuItem);
  const deleteMenuItem = useErpStore((s) => s.deleteMenuItem);

  const cur = settings.currencySymbol || "₹";

  const [tab, setTab] = useState<"items" | "categories" | "spelling">("items");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  // Item Modal
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [iNumber, setINumber] = useState<number>(106);
  const [iCatId, setICatId] = useState("");
  const [iTamil, setITamil] = useState("");
  const [iEnglish, setIEnglish] = useState("");
  const [iPrice, setIPrice] = useState(100);
  const [iCost, setICost] = useState(50);
  const [iVeg, setIVeg] = useState<VegType>("non-veg");
  const [iAvailable, setIAvailable] = useState(true);
  const [iEnabled, setIEnabled] = useState(true);
  const [iImage, setIImage] = useState("/images/menu/dosai.svg");
  const [iDesc, setIDesc] = useState("");
  const [iReviewFlag, setIReviewFlag] = useState(false);

  // Category Modal
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<MenuCategory | null>(null);
  const [cTamil, setCTamil] = useState("");
  const [cEnglish, setCEnglish] = useState("");
  const [cSeries, setCSeries] = useState(800);
  const [cIcon, setCIcon] = useState<CategoryIconName>("UtensilsCrossed");
  const [cDesc, setCDesc] = useState("");
  const [cEnabled, setCEnabled] = useState(true);

  const [deleteItemTarget, setDeleteItemTarget] = useState<MenuItem | null>(null);
  const [deleteCatTarget, setDeleteCatTarget] = useState<MenuCategory | null>(null);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const spellingFlaggedItems = useMemo(
    () => menuItems.filter((m) => m.needsSpellingReview),
    [menuItems]
  );
  const spellingFlaggedCats = useMemo(
    () => categories.filter((c) => c.needsSpellingReview),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...menuItems]
      .filter((m) => {
        if (catFilter !== "all" && m.categoryId !== catFilter) return false;
        if (q) {
          const hit =
            String(m.itemNumber).includes(q) ||
            m.nameTamil.toLowerCase().includes(q) ||
            m.nameEnglish.toLowerCase().includes(q);
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => a.itemNumber - b.itemNumber);
  }, [menuItems, catFilter, search]);

  const openNewItemModal = () => {
    const defaultCat = sortedCategories[0]?.id || "";
    setEditingItem(null);
    setICatId(defaultCat);
    setINumber(getNextAvailableItemNumber(defaultCat, categories, menuItems));
    setITamil("");
    setIEnglish("");
    setIPrice(100);
    setICost(50);
    setIVeg("non-veg");
    setIAvailable(true);
    setIEnabled(true);
    setIImage("/images/menu/mutton.svg");
    setIDesc("");
    setIReviewFlag(false);
    setItemModalOpen(true);
  };

  const openEditItemModal = (item: MenuItem) => {
    setEditingItem(item);
    setICatId(item.categoryId);
    setINumber(item.itemNumber);
    setITamil(item.nameTamil);
    setIEnglish(item.nameEnglish);
    setIPrice(item.price);
    setICost(item.costPrice);
    setIVeg(item.vegType);
    setIAvailable(item.available);
    setIEnabled(item.enabled);
    setIImage(item.image);
    setIDesc(item.description);
    setIReviewFlag(Boolean(item.needsSpellingReview));
    setItemModalOpen(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      toast.error("Please choose an image smaller than 1 MB for localStorage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setIImage(reader.result);
        toast.success("Dish image loaded!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!iTamil.trim()) {
      toast.error("Tamil item name is required.");
      return;
    }
    const payload = {
      itemNumber: Number(iNumber),
      categoryId: iCatId,
      nameTamil: iTamil.trim(),
      nameEnglish: iEnglish.trim() || iTamil.trim(),
      price: Number(iPrice) || 0,
      costPrice: Number(iCost) || 0,
      vegType: iVeg,
      available: iAvailable,
      enabled: iEnabled,
      image: iImage || "/images/menu/dosai.svg",
      description: iDesc.trim(),
      needsSpellingReview: iReviewFlag,
    };

    if (editingItem) {
      const res = updateMenuItem(editingItem.id, payload);
      if (!res.ok) return toast.error(res.error || "Unable to update item");
      toast.success(`Updated #${payload.itemNumber} ${payload.nameTamil}`);
    } else {
      const res = addMenuItem(payload);
      if (!res.ok) return toast.error(res.error || "Unable to add item");
      toast.success(`Added #${payload.itemNumber} ${payload.nameTamil} to menu`);
    }
    setItemModalOpen(false);
  };

  const openNewCatModal = () => {
    setEditingCat(null);
    setCTamil("");
    setCEnglish("");
    const maxSeries = Math.max(1200, ...categories.map((c) => c.numberSeriesStart));
    setCSeries(maxSeries + 100);
    setCIcon("UtensilsCrossed");
    setCDesc("");
    setCEnabled(true);
    setCatModalOpen(true);
  };

  const openEditCatModal = (cat: MenuCategory) => {
    setEditingCat(cat);
    setCTamil(cat.nameTamil);
    setCEnglish(cat.nameEnglish);
    setCSeries(cat.numberSeriesStart);
    setCIcon(cat.icon || "UtensilsCrossed");
    setCDesc(cat.description || "");
    setCEnabled(cat.enabled);
    setCatModalOpen(true);
  };

  const handleSaveCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTamil.trim()) {
      toast.error("Tamil category name is required.");
      return;
    }
    if (editingCat) {
      const res = updateCategory(editingCat.id, {
        nameTamil: cTamil.trim(),
        nameEnglish: cEnglish.trim() || cTamil.trim(),
        numberSeriesStart: Number(cSeries) || 100,
        icon: cIcon,
        description: cDesc.trim(),
        enabled: cEnabled,
        needsSpellingReview: false,
      });
      if (!res.ok) return toast.error(res.error || "Unable to update category");
      toast.success(`Updated category ${cTamil}`);
    } else {
      const maxOrder = Math.max(0, ...categories.map((c) => c.order));
      const res = addCategory({
        nameTamil: cTamil.trim(),
        nameEnglish: cEnglish.trim() || cTamil.trim(),
        numberSeriesStart: Number(cSeries) || 1300,
        icon: cIcon,
        description: cDesc.trim(),
        enabled: cEnabled,
        order: maxOrder + 1,
      });
      if (!res.ok) return toast.error(res.error || "Unable to create category");
      toast.success(`Created category ${cTamil}`);
    }
    setCatModalOpen(false);
  };

  return (
    <AppShell requiredModule="menu">
      <div className="space-y-5">
        {/* Top Tabs & Actions */}
        <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("items")}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
                tab === "items"
                  ? "bg-[#780B0B] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118]"
              )}
            >
              Menu Items ({menuItems.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("categories")}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
                tab === "categories"
                  ? "bg-[#780B0B] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118]"
              )}
            >
              Categories ({categories.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("spelling")}
              className={cn(
                "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer",
                tab === "spelling"
                  ? "bg-[#E5B928] text-[#3D2118]"
                  : "bg-white border border-[#DECBAE] text-[#9A5F0D]"
              )}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Poster Spelling Review ({spellingFlaggedCats.length + spellingFlaggedItems.length})
            </button>
          </div>

          <div className="flex items-center gap-2">
            {tab === "categories" ? (
              <button
                type="button"
                onClick={openNewCatModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
              >
                <FolderPlus className="w-4 h-4 text-[#E5B928]" />
                Add Category
              </button>
            ) : (
              <button
                type="button"
                onClick={openNewItemModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#E5B928]" />
                Add Menu Item
              </button>
            )}
          </div>
        </div>

        {/* TAB 1: MENU ITEMS */}
        {tab === "items" && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8A7468] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by item number (101, 305), Tamil name, or English name..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-xs font-tamil focus:outline-none focus:border-[#780B0B]"
                />
              </div>
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl bg-white border border-[#DECBAE] text-xs font-semibold font-tamil"
              >
                <option value="all">All Categories ({menuItems.length})</option>
                {sortedCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.numberSeriesStart} • {c.nameTamil} ({c.nameEnglish})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                      <th className="py-3 px-4">Item No.</th>
                      <th className="py-3 px-4">Dish</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Price</th>
                      <th className="py-3 px-4">Availability</th>
                      <th className="py-3 px-4">Menu Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE3CE] text-xs">
                    {filteredItems.map((item) => {
                      const cat = categories.find((c) => c.id === item.categoryId);
                      return (
                        <tr key={item.id} className="hover:bg-white/70">
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#E5B928]/35 text-[#3D2118] font-extrabold text-xs">
                              #{item.itemNumber}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image}
                                alt={item.nameEnglish}
                                className="w-11 h-9 rounded-lg object-cover border border-[#EFE3CE] bg-white shrink-0"
                              />
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-sm font-bold text-[#3D2118] font-tamil">
                                    {item.nameTamil}
                                  </span>
                                  {item.needsSpellingReview && (
                                    <span
                                      title={item.spellingNote}
                                      className="px-1.5 py-0.5 rounded bg-[#E5B928]/30 text-[#7D5505] text-[10px] font-bold"
                                    >
                                      Verify Spelling
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-[#8A7468]">
                                  {item.nameEnglish}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-tamil font-medium">
                            {cat?.nameTamil || "-"}
                          </td>
                          <td className="py-3 px-4">
                            <div className="inline-flex items-center gap-1.5">
                              <VegIndicator type={item.vegType} />
                              <span className="capitalize">{item.vegType}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-bold text-[#780B0B] text-sm">
                            {formatCurrency(item.price, cur)}
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => {
                                const res = updateMenuItem(item.id, {
                                  available: !item.available,
                                });
                                if (!res.ok) toast.error(res.error || "Denied");
                              }}
                              className={cn(
                                "px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer",
                                item.available
                                  ? "bg-[#24834A]/15 text-[#24834A]"
                                  : "bg-[#D43B36]/15 text-[#D43B36]"
                              )}
                            >
                              {item.available ? "In Stock" : "Out of Stock"}
                            </button>
                          </td>
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() => {
                                const res = updateMenuItem(item.id, {
                                  enabled: !item.enabled,
                                });
                                if (!res.ok) toast.error(res.error || "Denied");
                              }}
                              className={cn(
                                "px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer",
                                item.enabled
                                  ? "bg-[#780B0B]/10 text-[#780B0B]"
                                  : "bg-gray-200 text-gray-600"
                              )}
                            >
                              {item.enabled ? "Enabled" : "Disabled"}
                            </button>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditItemModal(item)}
                                className="p-1.5 rounded-lg bg-white border border-[#DECBAE] hover:border-[#780B0B] cursor-pointer"
                                title="Edit item & number"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteItemTarget(item)}
                                className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] hover:bg-[#D43B36]/20 cursor-pointer"
                                title="Delete item"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CATEGORIES */}
        {tab === "categories" && (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white border-b border-[#EFE3CE] text-[11px] uppercase tracking-wider text-[#8A7468]">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Number Range</th>
                    <th className="py-3 px-4">Tamil Name</th>
                    <th className="py-3 px-4">English Name</th>
                    <th className="py-3 px-4">Items</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3CE] text-xs">
                  {sortedCategories.map((cat, idx) => {
                    const count = menuItems.filter((m) => m.categoryId === cat.id).length;
                    return (
                      <tr key={cat.id} className="hover:bg-white/70">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1">
                            <span className="font-bold w-5">{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => reorderCategory(cat.id, "up")}
                              className="p-1 rounded hover:bg-white border border-transparent hover:border-[#DECBAE]"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => reorderCategory(cat.id, "down")}
                              className="p-1 rounded hover:bg-white border border-transparent hover:border-[#DECBAE]"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#3D2118]">
                          {cat.numberSeriesStart} series
                        </td>
                        <td className="py-3 px-4 font-bold text-sm font-tamil text-[#780B0B]">
                          {cat.nameTamil}
                          {cat.needsSpellingReview && (
                            <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#E5B928]/30 text-[#7D5505]">
                              Poster Heading
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium">{cat.nameEnglish}</td>
                        <td className="py-3 px-4 font-bold">{count}</td>
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              updateCategory(cat.id, { enabled: !cat.enabled })
                            }
                            className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer",
                              cat.enabled
                                ? "bg-[#24834A]/15 text-[#24834A]"
                                : "bg-gray-200 text-gray-600"
                            )}
                          >
                            {cat.enabled ? "Active" : "Disabled"}
                          </button>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditCatModal(cat)}
                              className="p-1.5 rounded-lg bg-white border border-[#DECBAE] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteCatTarget(cat)}
                              className="p-1.5 rounded-lg bg-[#D43B36]/10 text-[#D43B36] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: ADMIN SPELLING VERIFICATION */}
        {tab === "spelling" && (
          <div className="rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 space-y-4">
            <div className="flex items-start gap-3 p-4 rounded-xl bg-[#E5B928]/20 border border-[#D58A20]/40">
              <Sparkles className="w-5 h-5 text-[#780B0B] shrink-0 mt-0.5" />
              <div className="text-xs text-[#3D2118] space-y-1">
                <p className="font-bold">
                  Original Poster Spelling Preservation &amp; Correction Tool
                </p>
                <p>
                  All items from the original Nellai Kari Virundhu poster were seeded
                  verbatim. Review flagged Tamil headings or items below and edit or
                  confirm.
                </p>
              </div>
            </div>

            {spellingFlaggedCats.length === 0 && spellingFlaggedItems.length === 0 ? (
              <div className="py-8 text-center text-sm text-[#24834A] font-semibold flex flex-col items-center gap-2">
                <CheckCircle2 className="w-8 h-8" />
                All poster spellings have been verified!
              </div>
            ) : (
              <div className="space-y-3">
                {spellingFlaggedCats.map((cat) => (
                  <div
                    key={cat.id}
                    className="p-4 rounded-xl bg-white border border-[#EFE3CE] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#780B0B]">
                        Category Heading
                      </span>
                      <p className="text-base font-bold font-tamil text-[#3D2118]">
                        {cat.nameTamil} ({cat.nameEnglish})
                      </p>
                      <p className="text-xs text-[#8A7468]">{cat.spellingNote}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditCatModal(cat)}
                        className="px-3 py-1.5 rounded-lg bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Edit Spelling
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateCategory(cat.id, { needsSpellingReview: false });
                          toast.success(`Marked "${cat.nameTamil}" as verified.`);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#DECBAE] text-xs font-semibold cursor-pointer"
                      >
                        Keep Original
                      </button>
                    </div>
                  </div>
                ))}

                {spellingFlaggedItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl bg-white border border-[#EFE3CE] flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#D58A20]">
                        #{item.itemNumber} • {formatCurrency(item.price, cur)}
                      </span>
                      <p className="text-base font-bold font-tamil text-[#3D2118]">
                        {item.nameTamil} —{" "}
                        <span className="text-xs text-[#8A7468] font-sans">
                          {item.nameEnglish}
                        </span>
                      </p>
                      <p className="text-xs text-[#8A7468]">{item.spellingNote}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => openEditItemModal(item)}
                        className="px-3 py-1.5 rounded-lg bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Edit Spelling
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateMenuItem(item.id, { needsSpellingReview: false });
                          toast.success(`Marked "${item.nameTamil}" as verified.`);
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#DECBAE] text-xs font-semibold cursor-pointer"
                      >
                        Keep Original
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Menu Item Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={
          editingItem
            ? `Edit Menu Item (#${editingItem.itemNumber})`
            : "Add New Menu Item"
        }
        maxWidth="lg"
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold mb-1">
                Item Number / Code *
              </label>
              <input
                type="number"
                min={1}
                value={iNumber}
                onChange={(e) => setINumber(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-[#780B0B]/40 text-sm font-extrabold text-[#780B0B]"
                required
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold mb-1">
                Tamil Item Name *
              </label>
              <input
                type="text"
                value={iTamil}
                onChange={(e) => setITamil(e.target.value)}
                placeholder="e.g. மட்டன் சுக்கா"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold mb-1">
                English Item Name
              </label>
              <input
                type="text"
                value={iEnglish}
                onChange={(e) => setIEnglish(e.target.value)}
                placeholder="e.g. Mutton Sukka"
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={iCatId}
                onChange={(e) => {
                  const nextCatId = e.target.value;
                  setICatId(nextCatId);
                  if (!editingItem) {
                    setINumber(
                      getNextAvailableItemNumber(nextCatId, categories, menuItems)
                    );
                  }
                }}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
              >
                {sortedCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.numberSeriesStart} • {c.nameTamil} ({c.nameEnglish})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Selling Price ({cur})
              </label>
              <input
                type="number"
                min={1}
                value={iPrice}
                onChange={(e) => setIPrice(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Est. Cost ({cur})
              </label>
              <input
                type="number"
                min={0}
                value={iCost}
                onChange={(e) => setICost(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Food Type</label>
              <select
                value={iVeg}
                onChange={(e) => setIVeg(e.target.value as VegType)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                <option value="veg">Veg (சைவம்)</option>
                <option value="egg">Egg (முட்டை)</option>
                <option value="non-veg">Non-Veg (அசைவம்)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Image Preset</label>
              <select
                value={IMAGE_PRESETS.some((p) => p.value === iImage) ? iImage : ""}
                onChange={(e) => e.target.value && setIImage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                <option value="">Custom Uploaded Image</option>
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Upload Food Image
              </label>
              <label className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-dashed border-[#780B0B]/50 text-xs font-semibold text-[#780B0B] cursor-pointer hover:bg-[#F6EBD5]">
                <ImagePlus className="w-4 h-4" />
                <span>Choose File</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              rows={2}
              value={iDesc}
              onChange={(e) => setIDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-xs"
              placeholder="Short description of preparation or portion..."
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={iAvailable}
                onChange={(e) => setIAvailable(e.target.checked)}
                className="accent-[#780B0B]"
              />
              <span>Available for Ordering</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={iEnabled}
                onChange={(e) => setIEnabled(e.target.checked)}
                className="accent-[#780B0B]"
              />
              <span>Visible on POS Menu</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={iReviewFlag}
                onChange={(e) => setIReviewFlag(e.target.checked)}
                className="accent-[#D58A20]"
              />
              <span>Flag for Tamil spelling review</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE3CE]">
            <button
              type="button"
              onClick={() => setItemModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              {editingItem ? "Save Changes" : "Add Item"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? "Edit Category" : "Create Menu Category"}
        maxWidth="sm"
      >
        <form onSubmit={handleSaveCat} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Tamil Name *</label>
            <input
              type="text"
              value={cTamil}
              onChange={(e) => setCTamil(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-tamil"
              required
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">English Name</label>
              <input
                type="text"
                value={cEnglish}
                onChange={(e) => setCEnglish(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Number Series</label>
              <input
                type="number"
                step={100}
                min={100}
                value={cSeries}
                onChange={(e) => setCSeries(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Category Icon</label>
              <select
                value={cIcon}
                onChange={(e) => setCIcon(e.target.value as CategoryIconName)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
              >
                {CATEGORY_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ic}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input
              type="text"
              value={cDesc}
              onChange={(e) => setCDesc(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white border border-[#DECBAE] text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={cEnabled}
              onChange={(e) => setCEnabled(e.target.checked)}
              className="accent-[#780B0B]"
            />
            <span>Category Enabled</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCatModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#DECBAE] text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-semibold cursor-pointer"
            >
              Save Category
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteItemTarget)}
        onClose={() => setDeleteItemTarget(null)}
        onConfirm={() => {
          if (!deleteItemTarget) return;
          const res = deleteMenuItem(deleteItemTarget.id);
          if (res.ok) toast.success(`Deleted ${deleteItemTarget.nameTamil}`);
          else toast.error(res.error || "Permission denied");
        }}
        title="Delete Menu Item?"
        message={`Remove #${deleteItemTarget?.itemNumber} ${deleteItemTarget?.nameTamil} (${deleteItemTarget?.nameEnglish}) from the menu?`}
        confirmLabel="Delete Item"
      />

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        onClose={() => setDeleteCatTarget(null)}
        onConfirm={() => {
          if (!deleteCatTarget) return;
          const res = deleteCategory(deleteCatTarget.id);
          if (res.ok) toast.success(`Deleted category ${deleteCatTarget.nameTamil}`);
          else toast.error(res.error || "Cannot delete category");
        }}
        title="Delete Category?"
        message={`Delete category "${deleteCatTarget?.nameTamil}" and remove its ${
          menuItems.filter((m) => m.categoryId === deleteCatTarget?.id).length
        } active menu item(s)? Historical customer bills will remain intact.`}
        confirmLabel="Delete Category"
      />
    </AppShell>
  );
}
