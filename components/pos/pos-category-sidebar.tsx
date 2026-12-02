"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChefHat,
  Coffee,
  Disc,
  Drumstick,
  Egg,
  Flame,
  GripVertical,
  Layers,
  LayoutGrid,
  Soup,
  Utensils,
  UtensilsCrossed,
  X,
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
  onReorderCategories?: (orderedIds: string[]) => void;
}

interface DragSession {
  catId: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  latestY: number;
  fromGrip: boolean;
  isDragging: boolean;
  timerId: ReturnType<typeof setTimeout> | null;
}

export function PosCategorySidebar({
  categories,
  menuItems,
  selectedCatId,
  onSelectCategory,
  onReorderCategories,
}: PosCategorySidebarProps) {
  const totalAvailable = menuItems.filter((m) => m.enabled && m.available).length;
  const canReorder = Boolean(onReorderCategories && categories.length > 1);

  const listContainerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragSessionRef = useRef<DragSession | null>(null);
  const justDraggedUntilRef = useRef<number>(0);

  const [draggingCatId, setDraggingCatId] = useState<string | null>(null);
  const [previewIds, setPreviewIds] = useState<string[] | null>(null);
  const [mobileReorderOpen, setMobileReorderOpen] = useState(false);

  const categoriesRef = useRef(categories);
  const previewIdsRef = useRef(previewIds);
  const onReorderRef = useRef(onReorderCategories);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);

  useEffect(() => {
    previewIdsRef.current = previewIds;
  }, [previewIds]);

  useEffect(() => {
    onReorderRef.current = onReorderCategories;
  }, [onReorderCategories]);

  const displayedCategories = useMemo(() => {
    if (!previewIds) return categories;
    const map = new Map(categories.map((c) => [c.id, c]));
    const ordered = previewIds
      .map((id) => map.get(id))
      .filter((c): c is MenuCategory => Boolean(c));
    const seen = new Set(ordered.map((c) => c.id));
    for (const cat of categories) {
      if (!seen.has(cat.id)) ordered.push(cat);
    }
    return ordered;
  }, [categories, previewIds]);

  const computeReorderedIds = useCallback((dragId: string, clientY: number) => {
    const baseIds =
      previewIdsRef.current ?? categoriesRef.current.map((c) => c.id);
    const others = baseIds.filter((id) => id !== dragId);
    let insertIdx = 0;

    for (const id of others) {
      const el = itemRefs.current.get(id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (clientY > midY) {
        insertIdx++;
      }
    }

    const nextIds = [...others];
    nextIds.splice(insertIdx, 0, dragId);
    return nextIds;
  }, []);

  const activateDrag = useCallback(
    (session: DragSession) => {
      if (session.isDragging) return;
      session.isDragging = true;
      if (session.timerId) {
        clearTimeout(session.timerId);
        session.timerId = null;
      }
      const initialIds = categoriesRef.current.map((c) => c.id);
      previewIdsRef.current = initialIds;
      setPreviewIds(initialIds);
      setDraggingCatId(session.catId);
    },
    []
  );

  // Auto-scroll container gently while dragging near top or bottom edge
  useEffect(() => {
    if (!draggingCatId) return;

    let rafId = 0;
    const stepScroll = () => {
      const session = dragSessionRef.current;
      const container = listContainerRef.current;
      if (session && session.isDragging && container) {
        const rect = container.getBoundingClientRect();
        const edge = 40;
        if (session.latestY < rect.top + edge) {
          container.scrollTop -= 6;
        } else if (session.latestY > rect.bottom - edge) {
          container.scrollTop += 6;
        }
      }
      rafId = requestAnimationFrame(stepScroll);
    };
    rafId = requestAnimationFrame(stepScroll);

    const preventTouchScroll = (ev: TouchEvent) => {
      if (dragSessionRef.current?.isDragging) {
        ev.preventDefault();
      }
    };
    window.addEventListener("touchmove", preventTouchScroll, { passive: false });

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("touchmove", preventTouchScroll);
    };
  }, [draggingCatId]);

  const finishDragSession = useCallback((commit: boolean) => {
    const session = dragSessionRef.current;
    if (!session) return;
    if (session.timerId) {
      clearTimeout(session.timerId);
      session.timerId = null;
    }

    const wasDragging = session.isDragging;
    dragSessionRef.current = null;

    if (wasDragging) {
      justDraggedUntilRef.current = Date.now() + 250;
      const finalIds = previewIdsRef.current;
      const originalIds = categoriesRef.current.map((c) => c.id);
      if (
        commit &&
        finalIds &&
        finalIds.some((id, idx) => id !== originalIds[idx])
      ) {
        onReorderRef.current?.(finalIds);
      }
    }

    previewIdsRef.current = null;
    setPreviewIds(null);
    setDraggingCatId(null);
  }, []);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      session.latestY = e.clientY;
      const dx = Math.abs(e.clientX - session.startX);
      const dy = Math.abs(e.clientY - session.startY);
      const distance = Math.hypot(dx, dy);

      if (!session.isDragging) {
        if (session.fromGrip) {
          if (distance >= 3) {
            activateDrag(session);
          }
        } else if (session.pointerType === "mouse") {
          // Mouse press + drag activates immediately after slight movement
          if (distance >= 6) {
            activateDrag(session);
          }
        } else {
          // Touch: early movement before long-press fires -> allow normal scrolling
          if (distance >= 10) {
            finishDragSession(false);
            return;
          }
        }
      }

      if (session.isDragging) {
        const nextIds = computeReorderedIds(session.catId, e.clientY);
        const current = previewIdsRef.current ?? [];
        if (
          nextIds.length !== current.length ||
          nextIds.some((id, idx) => id !== current[idx])
        ) {
          previewIdsRef.current = nextIds;
          setPreviewIds(nextIds);
        }
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      finishDragSession(true);
    };

    const handlePointerCancel = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      finishDragSession(false);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerCancel);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      if (dragSessionRef.current?.timerId) {
        clearTimeout(dragSessionRef.current.timerId);
      }
    };
  }, [activateDrag, computeReorderedIds, finishDragSession]);

  const startPointerSession = useCallback(
    (
      catId: string,
      e: React.PointerEvent<HTMLElement>,
      fromGrip: boolean
    ) => {
      if (!canReorder) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      if (fromGrip) {
        e.stopPropagation();
        if (e.pointerType !== "mouse") {
          e.preventDefault();
        }
      }

      if (dragSessionRef.current?.timerId) {
        clearTimeout(dragSessionRef.current.timerId);
      }

      const session: DragSession = {
        catId,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        startX: e.clientX,
        startY: e.clientY,
        latestY: e.clientY,
        fromGrip,
        isDragging: false,
        timerId: null,
      };

      if (fromGrip && e.pointerType !== "mouse") {
        activateDrag(session);
      } else {
        // Long-press (~250ms) activates drag for both touch & mouse
        session.timerId = setTimeout(() => {
          const current = dragSessionRef.current;
          if (current && current.pointerId === session.pointerId) {
            activateDrag(current);
          }
        }, 250);
      }

      dragSessionRef.current = session;
    },
    [canReorder, activateDrag]
  );

  const handleCategoryClick = useCallback(
    (catId: string) => {
      if (Date.now() < justDraggedUntilRef.current) return;
      onSelectCategory(catId);
    },
    [onSelectCategory]
  );

  const moveCategoryMobile = useCallback(
    (index: number, delta: -1 | 1) => {
      const targetIndex = index + delta;
      if (targetIndex < 0 || targetIndex >= displayedCategories.length) return;
      const nextIds = displayedCategories.map((c) => c.id);
      const [moved] = nextIds.splice(index, 1);
      nextIds.splice(targetIndex, 0, moved);
      onReorderCategories?.(nextIds);
    },
    [displayedCategories, onReorderCategories]
  );

  return (
    <>
      {/* Desktop Vertical Fixed Category Sidebar */}
      <aside className="hidden lg:flex flex-col w-52 xl:w-56 shrink-0 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm overflow-hidden h-full">
        <div className="px-3.5 py-2.5 bg-[#780B0B] text-white border-b border-[#580707]">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#E5B928]">
              Categories
            </p>
            <span className="text-[10px] font-semibold text-[#F6EBD5]/90">
              {categories.length}
            </span>
          </div>
          <p className="text-[11px] text-[#F6EBD5]/85 font-tamil">
            உணவு வகைகள்
          </p>
          {canReorder && (
            <p
              className={cn(
                "text-[9.5px] mt-1 font-medium transition-colors",
                draggingCatId ? "text-[#E5B928] font-bold" : "text-[#F6EBD5]/75"
              )}
            >
              {draggingCatId
                ? "Drop to place category here"
                : "Drag or hold to reorder list"}
            </p>
          )}
        </div>

        <div
          ref={listContainerRef}
          className={cn(
            "flex-1 overflow-y-auto p-2 space-y-1.5",
            draggingCatId && "select-none"
          )}
        >
          <button
            type="button"
            onClick={() => handleCategoryClick("all")}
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

          {displayedCategories.map((cat) => {
            const Icon =
              (cat.icon && ICON_MAP[cat.icon]) || UtensilsCrossed;
            const availCount = menuItems.filter(
              (m) => m.categoryId === cat.id && m.enabled && m.available
            ).length;
            const active = selectedCatId === cat.id;
            const isBeingDragged = draggingCatId === cat.id;

            return (
              <div
                key={cat.id}
                ref={(el) => {
                  if (el) {
                    itemRefs.current.set(cat.id, el);
                  } else {
                    itemRefs.current.delete(cat.id);
                  }
                }}
              >
                <button
                  type="button"
                  onPointerDown={(e) => startPointerSession(cat.id, e, false)}
                  onContextMenu={(e) => {
                    if (canReorder) e.preventDefault();
                  }}
                  onClick={() => handleCategoryClick(cat.id)}
                  className={cn(
                    "group w-full flex items-center justify-between gap-1.5 pl-1.5 pr-2.5 py-2.5 rounded-xl text-left transition-all select-none",
                    isBeingDragged
                      ? "bg-[#FFF4D6] border-2 border-[#E5B928] text-[#3D2118] shadow-lg ring-2 ring-[#E5B928]/40 scale-[1.02] cursor-grabbing z-10 relative"
                      : active
                      ? "bg-[#780B0B] text-white shadow-sm ring-2 ring-[#E5B928]/60 cursor-pointer"
                      : "bg-white border border-[#EFE3CE] text-[#3D2118] hover:border-[#780B0B]/50 hover:bg-[#F6EBD5]/40 cursor-pointer"
                  )}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    {canReorder && (
                      <span
                        role="presentation"
                        onPointerDown={(e) => startPointerSession(cat.id, e, true)}
                        title="Drag to reorder category"
                        className={cn(
                          "p-0.5 rounded touch-none shrink-0 cursor-grab active:cursor-grabbing transition-colors",
                          isBeingDragged
                            ? "text-[#780B0B]"
                            : active
                            ? "text-[#E5B928]/75 hover:text-[#E5B928]"
                            : "text-[#8A7468]/45 group-hover:text-[#780B0B]"
                        )}
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </span>
                    )}
                    <Icon
                      className={cn(
                        "w-4 h-4 shrink-0",
                        isBeingDragged
                          ? "text-[#780B0B]"
                          : active
                          ? "text-[#E5B928]"
                          : "text-[#780B0B]"
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate font-tamil leading-tight">
                        {cat.nameTamil}
                      </p>
                      <p
                        className={cn(
                          "text-[10px] truncate mt-0.5",
                          isBeingDragged
                            ? "text-[#8A7468]"
                            : active
                            ? "text-[#F6EBD5]/80"
                            : "text-[#8A7468]"
                        )}
                      >
                        {cat.numberSeriesStart} • {cat.nameEnglish}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0",
                      isBeingDragged
                        ? "bg-[#780B0B] text-white"
                        : active
                        ? "bg-[#E5B928] text-[#3D2118]"
                        : "bg-[#F6EBD5] text-[#780B0B]"
                    )}
                  >
                    {availCount}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </aside>

      {/* Mobile / Tablet Compact Category Strip */}
      <div className="lg:hidden space-y-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer shadow-xs",
              selectedCatId === "all"
                ? "bg-[#780B0B] text-white ring-2 ring-[#E5B928]/60"
                : "bg-white border border-[#DECBAE] text-[#3D2118]"
            )}
          >
            <LayoutGrid
              className={cn(
                "w-3.5 h-3.5",
                selectedCatId === "all" ? "text-[#E5B928]" : "text-[#780B0B]"
              )}
            />
            <span>All</span>
            <span
              className={cn(
                "px-1.5 py-0.2 rounded-full text-[10px] font-extrabold",
                selectedCatId === "all"
                  ? "bg-[#E5B928] text-[#3D2118]"
                  : "bg-[#F6EBD5] text-[#780B0B]"
              )}
            >
              {totalAvailable}
            </span>
          </button>

          <div className="flex-1 flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0">
            {displayedCategories.map((cat) => {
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
                    "inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 font-tamil cursor-pointer transition-all",
                    active
                      ? "bg-[#780B0B] text-white ring-2 ring-[#E5B928]/60 shadow-xs"
                      : "bg-white border border-[#DECBAE] text-[#3D2118]"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-3.5 h-3.5 shrink-0",
                      active ? "text-[#E5B928]" : "text-[#780B0B]"
                    )}
                  />
                  <span className="text-[10px] opacity-80">
                    {cat.numberSeriesStart}
                  </span>
                  <span>{cat.nameTamil}</span>
                  <span
                    className={cn(
                      "px-1.5 py-0.2 rounded-full text-[10px] font-extrabold",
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

          {canReorder && (
            <button
              type="button"
              onClick={() => setMobileReorderOpen(true)}
              title="Reorder categories"
              aria-label="Reorder categories"
              className="p-2 rounded-xl bg-[#FFF9EF] border border-[#DECBAE] text-[#780B0B] hover:bg-[#F6EBD5] shrink-0 cursor-pointer"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Mobile Category Position Reorder Modal */}
        {mobileReorderOpen && canReorder && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4 no-print">
            <div className="w-full sm:max-w-md bg-[#FFF9EF] rounded-t-3xl sm:rounded-2xl border border-[#E5D5BA] shadow-2xl max-h-[82dvh] flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-[#780B0B] text-white flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold">Reorder Food Categories</p>
                  <p className="text-[11px] text-[#F6EBD5]/80 font-tamil">
                    விற்பனை நேரத்திற்கேற்ப வரிசைப்படுத்தவும்
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileReorderOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {displayedCategories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#EFE3CE]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-lg bg-[#F6EBD5] text-[#780B0B] text-xs font-extrabold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#3D2118] font-tamil truncate">
                          {cat.nameTamil}
                        </p>
                        <p className="text-[10px] text-[#8A7468] truncate">
                          {cat.numberSeriesStart} • {cat.nameEnglish}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveCategoryMobile(idx, -1)}
                        className="p-2 rounded-lg border border-[#DECBAE] bg-[#FFF9EF] text-[#3D2118] disabled:opacity-35 cursor-pointer"
                        aria-label={`Move ${cat.nameEnglish} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === displayedCategories.length - 1}
                        onClick={() => moveCategoryMobile(idx, 1)}
                        className="p-2 rounded-lg border border-[#DECBAE] bg-[#FFF9EF] text-[#3D2118] disabled:opacity-35 cursor-pointer"
                        aria-label={`Move ${cat.nameEnglish} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-3 bg-white border-t border-[#EFE3CE]">
                <button
                  type="button"
                  onClick={() => setMobileReorderOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[#780B0B] text-white text-xs font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
