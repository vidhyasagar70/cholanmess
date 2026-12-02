"use client";

import React from "react";
import {
  ChefHat,
  Coffee,
  Disc,
  Drumstick,
  Egg,
  Flame,
  Layers,
  LayoutGrid,
  Soup,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import type { CategoryIconName, MenuCategory, MenuItem } from "@/types";
import { cn } from "@/lib/utils";

const ICON_MAP: Record<
  CategoryIconName,
  React.ComponentType<{ className?: string }>
> = {
  Utensils,
  Coffee,
  Disc,
  Flame,
  ChefHat,
  Soup,
  UtensilsCrossed,
  Layers,
  Egg,
  Drumstick,
};

interface PosCategorySidebarProps {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  selectedCatId: string;
  onSelectCategory: (catId: string) => void;
}

export function PosCategorySidebar({
  categories,
  menuItems,
  selectedCatId,
  onSelectCategory,
}: PosCategorySidebarProps) {
  const totalAvailable = menuItems.filter((m) => m.enabled && m.available).length;

  return (
    <>
      {/* Desktop Vertical Fixed Category Sidebar */}
      <aside className="hidden lg:flex flex-col w-52 xl:w-56 shrink-0 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden h-full">
        <div className="px-3.5 py-3 bg-[#780B0B] text-white border-b border-[#580707]">
          <p className="text-xs font-bold uppercase tracking-wider text-[#E5B928]">
            Categories
          </p>
          <p className="text-[11px] text-[#F6EBD5]/85 font-tamil">
            உணவு வகைகள் ({categories.length})
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={cn(
              "w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer",
              selectedCatId === "all"
                ? "bg-[#780B0B] text-white shadow-sm"
                : "bg-white border border-[#EFE3CE] text-[#3D2118] hover:border-[#780B0B]/50 hover:bg-[#F6EBD5]/40"
            )}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <LayoutGrid
                className={cn(
                  "w-4 h-4 shrink-0",
                  selectedCatId === "all" ? "text-[#E5B928]" : "text-[#780B0B]"
                )}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold truncate font-tamil">அனைத்தும்</p>
                <p
                  className={cn(
                    "text-[10px] truncate",
                    selectedCatId === "all" ? "text-[#F6EBD5]/80" : "text-[#8A7468]"
                  )}
                >
                  All Items
                </p>
              </div>
            </div>
            <span
              className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                selectedCatId === "all"
                  ? "bg-[#E5B928] text-[#3D2118]"
                  : "bg-[#F6EBD5] text-[#780B0B]"
              )}
            >
              {totalAvailable}
            </span>
          </button>

          {categories.map((cat) => {
            const Icon =
              (cat.icon && ICON_MAP[cat.icon]) || UtensilsCrossed;
            const availCount = menuItems.filter(
              (m) => m.categoryId === cat.id && m.enabled && m.available
            ).length;
            const active = selectedCatId === cat.id;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={cn(
                  "w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer",
                  active
                    ? "bg-[#780B0B] text-white shadow-sm ring-2 ring-[#E5B928]/60"
                    : "bg-white border border-[#EFE3CE] text-[#3D2118] hover:border-[#780B0B]/50 hover:bg-[#F6EBD5]/40"
                )}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      "w-4 h-4 shrink-0",
                      active ? "text-[#E5B928]" : "text-[#780B0B]"
                    )}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate font-tamil leading-tight">
                      {cat.nameTamil}
                    </p>
                    <p
                      className={cn(
                        "text-[10px] truncate mt-0.5",
                        active ? "text-[#F6EBD5]/80" : "text-[#8A7468]"
                      )}
                    >
                      {cat.numberSeriesStart} • {cat.nameEnglish}
                    </p>
                  </div>
                </div>
                <span
                  className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                    active
                      ? "bg-[#E5B928] text-[#3D2118]"
                      : "bg-[#F6EBD5] text-[#780B0B]"
                  )}
                >
                  {availCount}
                </span>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Mobile / Tablet Compact Category Bar */}
      <div className="lg:hidden flex items-center gap-2 overflow-x-auto pb-1 shrink-0">
        <button
          type="button"
          onClick={() => onSelectCategory("all")}
          className={cn(
            "px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer",
            selectedCatId === "all"
              ? "bg-[#780B0B] text-white"
              : "bg-white border border-[#DECBAE] text-[#3D2118]"
          )}
        >
          All ({totalAvailable})
        </button>
        {categories.map((cat) => {
          const availCount = menuItems.filter(
            (m) => m.categoryId === cat.id && m.enabled && m.available
          ).length;
          const active = selectedCatId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.id)}
              className={cn(
                "px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 font-tamil cursor-pointer",
                active
                  ? "bg-[#780B0B] text-white"
                  : "bg-white border border-[#DECBAE] text-[#3D2118]"
              )}
            >
              {cat.nameTamil} ({availCount})
            </button>
          );
        })}
      </div>
    </>
  );
}
