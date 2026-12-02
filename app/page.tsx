"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Drumstick,
  ExternalLink,
  Flame,
  Lock,
  LogIn,
  MapPin,
  Phone,
  Sparkles,
  UserPlus,
  UtensilsCrossed,
} from "lucide-react";
import {
  CustomerShell,
  GOOGLE_MAPS_URL,
  INSTAGRAM_URL,
  InstagramIcon,
} from "@/components/customer/customer-shell";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { VegIndicator } from "@/components/ui/status-badge";
import { formatCurrency } from "@/lib/utils";

export default function CustomerHomePage() {
  const { isCustomerAuthenticated } = useCustomerAuth();
  const menuItems = useErpStore((s) => s.menuItems);
  const categories = useErpStore((s) => s.categories);
  const settings = useErpStore((s) => s.settings);
  const cur = settings.currencySymbol || "₹";

  const getCategoryHighlights = (catId: string, limit = 4) =>
    menuItems
      .filter((m) => m.categoryId === catId && m.enabled && m.available)
      .slice(0, limit);

  const biryaniHighlights = getCategoryHighlights("cat_biryani", 4);
  const tandooriHighlights = getCategoryHighlights("cat_tandoori", 4);
  const chickenHighlights = getCategoryHighlights("cat_chicken", 4);
  const parottaHighlights = getCategoryHighlights("cat_parotta", 4);
  const popularNonVeg = [
    menuItems.find((m) => m.itemNumber === 305),
    menuItems.find((m) => m.itemNumber === 501),
    menuItems.find((m) => m.itemNumber === 507),
    menuItems.find((m) => m.itemNumber === 805),
  ].filter(Boolean);

  return (
    <CustomerShell>
      {/* HERO SECTION */}
      <section className="relative bg-gradient-to-br from-[#3D0404] via-[#580707] to-[#780B0B] text-white overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#E5B928]/15 blur-3xl"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-9 sm:py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-center">
          <div className="lg:col-span-7 space-y-4 sm:space-y-5 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#E5B928]/20 border border-[#E5B928]/55 text-[#E5B928] text-[11px] sm:text-xs font-bold shadow-xs">
              <Flame className="w-3.5 h-3.5 shrink-0" />
              <span>High-Class Non-Vegetarian Restaurant • Vadipatti, Madurai</span>
            </div>

            <div className="flex items-center gap-3.5 sm:gap-5">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border-2 border-[#E5B928] ring-4 ring-[#E5B928]/20 shadow-2xl bg-[#580707] shrink-0">
                <img
                  src="/images/logo.jpg"
                  alt="Nellai Kari Virundhu Emblem"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
                  {settings.hotelName}
                </h1>
                <p className="text-xl sm:text-3xl font-bold text-[#E5B928] font-tamil mt-1">
                  {settings.brandNameTamil}
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-[#F6EBD5]/90 leading-relaxed max-w-2xl">
              Experience authentic Madurai banana leaf Kari Virundhu, fragrant
              Seeraga Samba Mutton &amp; Nattukozhi Biryani, smoky Charcoal Tandoori,
              flaky Madurai Bun Parotta, and signature Mutton Kari Dosai.
            </p>

            {/* Quick Highlight Stats */}
            <div className="grid grid-cols-3 gap-2 sm:max-w-lg pt-1">
              <div className="rounded-xl bg-white/10 border border-[#E5B928]/30 px-3 py-2 backdrop-blur-xs">
                <p className="text-base sm:text-lg font-extrabold text-[#E5B928]">
                  {categories.filter((c) => c.enabled).length}
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#F6EBD5]/85 font-medium">
                  Menu Categories
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-[#E5B928]/30 px-3 py-2 backdrop-blur-xs">
                <p className="text-base sm:text-lg font-extrabold text-[#E5B928]">
                  {menuItems.filter((m) => m.enabled).length}+
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#F6EBD5]/85 font-medium">
                  Fresh Dishes
                </p>
              </div>
              <div className="rounded-xl bg-white/10 border border-[#E5B928]/30 px-3 py-2 backdrop-blur-xs">
                <p className="text-base sm:text-lg font-extrabold text-[#E5B928]">
                  AC &amp; Parcel
                </p>
                <p className="text-[10px] sm:text-[11px] text-[#F6EBD5]/85 font-medium">
                  Family Dining
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
              <Link
                href="/customer/menu"
                className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs sm:text-sm font-extrabold shadow-lg transition-all"
              >
                <span>Browse Complete Menu ({categories.filter((c) => c.enabled).length} Categories)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!isCustomerAuthenticated && (
                <>
                  <Link
                    href="/customer/signin"
                    className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <LogIn className="w-4 h-4 text-[#E5B928]" />
                    <span>Sign In to Order</span>
                  </Link>
                  <Link
                    href="/customer/signup"
                    className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-2xl bg-[#780B0B] hover:bg-[#580707] border border-[#E5B928]/40 text-white text-xs sm:text-sm font-bold transition-colors"
                  >
                    <UserPlus className="w-4 h-4 text-[#E5B928]" />
                    <span>Create Account</span>
                  </Link>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:gap-5 pt-2 text-xs text-[#F6EBD5]/85">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:text-[#E5B928] underline-offset-2 hover:underline transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#E5B928]" />
                <span>{settings.location}</span>
              </a>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-[#E5B928]" />
                {settings.phone}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#E5B928]" />
                Open Daily: 7:00 AM – 11:00 PM
              </span>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[#E5B928] font-semibold hover:underline"
              >
                <InstagramIcon className="w-4 h-4" />
                <span>@nellaikarivirundhu</span>
              </a>
            </div>
          </div>

          {/* Right Collage of Non-Veg Banners */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="col-span-2 relative rounded-2xl overflow-hidden border-2 border-[#E5B928]/70 shadow-2xl h-48 sm:h-60">
              <img
                src="/images/banner.jpg"
                alt="Nellai Kari Virundhu Non-Veg Banana Leaf Feast"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#3D0404]/90 via-[#3D0404]/30 to-transparent px-4 py-3">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#E5B928]">
                  Traditional Banana Leaf Feast
                </span>
                <p className="text-sm font-bold font-tamil text-white">
                  நெல்லை கறிவிருந்து ஸ்பெஷல்
                </p>
              </div>
            </div>
            <div className="relative rounded-2xl overflow-hidden border border-[#E5B928]/45 shadow-lg h-32">
              <img
                src="/images/biryani-feast.jpg"
                alt="Madurai Seeraga Samba Biryani"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2.5 py-1.5">
                <p className="text-[11px] font-bold text-[#E5B928] font-tamil">
                  சீரக சம்பா பிரியாணி
                </p>
              </div>
            </div>
            <div className="relative rounded-2xl overflow-hidden border border-[#E5B928]/45 shadow-lg h-32">
              <img
                src="/images/tandoori-parotta.jpg"
                alt="Tandoori Chicken & Madurai Parotta"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2.5 py-1.5">
                <p className="text-[11px] font-bold text-[#E5B928] font-tamil">
                  தந்தூரி &amp; பன் புரோட்டா
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE ALL CATEGORIES STRIP */}
      <section className="bg-[#FFF9EF] border-b border-[#E5D5BA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-extrabold text-[#3D2118] font-tamil">
              உணவு வகைகள் • Explore Menu Categories
            </h2>
            <Link
              href="/customer/menu"
              className="text-xs font-bold text-[#780B0B] hover:underline shrink-0"
            >
              View All →
            </Link>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {[...categories]
              .filter((c) => c.enabled)
              .sort((a, b) => a.order - b.order)
              .map((cat) => {
                const count = menuItems.filter(
                  (m) => m.enabled && m.categoryId === cat.id
                ).length;
                return (
                  <Link
                    key={cat.id}
                    href={`/customer/menu?cat=${cat.id}`}
                    className="group shrink-0 px-3.5 py-2.5 rounded-2xl bg-white border border-[#DECBAE] hover:border-[#780B0B] hover:bg-[#780B0B] hover:text-white transition-all shadow-2xs flex items-center gap-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold font-tamil leading-tight">
                        {cat.nameTamil}
                      </p>
                      <p className="text-[10px] text-[#8A7468] group-hover:text-[#F6EBD5]/85">
                        {cat.nameEnglish} ({count})
                      </p>
                    </div>
                  </Link>
                );
              })}
          </div>
        </div>
      </section>

      {/* POPULAR SIGNATURE DISHES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#780B0B]">
              Signature Delicacies
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#3D2118] mt-1 font-tamil">
              பிரபலமான உணவுகள் • Popular Non-Veg Specials
            </h2>
          </div>
          <Link
            href="/customer/menu"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780B0B] hover:underline"
          >
            Browse Complete 12-Category Menu
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {popularNonVeg.map((item) =>
            item ? (
              <Link
                key={item.id}
                href={`/customer/menu?cat=${item.categoryId}`}
                className="group rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] p-2.5 sm:p-3.5 shadow-sm hover:shadow-lg hover:border-[#780B0B]/50 hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-2 sm:gap-3"
              >
                <div className="relative h-24 sm:h-32 rounded-xl overflow-hidden bg-white border border-[#EFE3CE]">
                  <img
                    src={item.image}
                    alt={item.nameEnglish}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-1.5 left-1.5 sm:top-2 sm:left-2 bg-white/95 rounded-full p-1 shadow-xs">
                    <VegIndicator type={item.vegType} />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <h3 className="text-sm sm:text-base font-bold text-[#3D2118] font-tamil leading-snug line-clamp-2">
                    {item.nameTamil}
                  </h3>
                  <p className="text-[11px] sm:text-xs font-medium text-[#780B0B]/80 truncate">
                    {item.nameEnglish}
                  </p>
                  <p className="hidden sm:line-clamp-2 text-xs text-[#8A7468] mt-1.5">
                    {item.description}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#EFE3CE] flex items-center justify-between gap-1">
                  <span className="text-sm sm:text-lg font-extrabold text-[#780B0B]">
                    {formatCurrency(item.price, cur)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 rounded-lg bg-[#780B0B]/10 text-[#780B0B] text-[10px] sm:text-[11px] font-bold group-hover:bg-[#780B0B] group-hover:text-white transition-colors">
                    Order <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ) : null
          )}
        </div>
      </section>

      {/* SPECIALITY HIGHLIGHTS GRID: Biryani, Tandoori & Grill, Chicken, Parotta */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Biryani Highlights */}
          <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] overflow-hidden shadow-sm">
            <div className="h-44 relative">
              <img
                src="/images/biryani-feast.jpg"
                alt="Madurai Biryani"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#3D2118] via-[#3D2118]/30 to-transparent flex items-end p-5">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E5B928] text-[#3D2118] text-[10px] font-extrabold uppercase">
                    Biryani Highlights
                  </span>
                  <h3 className="text-xl font-bold text-white font-tamil mt-1">
                    பிரியாணி வகைகள் • Seeraga Samba Biryani
                  </h3>
                </div>
              </div>
            </div>
            <div className="p-5 divide-y divide-[#EFE3CE]">
              {biryaniHighlights.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <VegIndicator type={item.vegType} />
                    <div className="min-w-0">
                      <p className="font-bold font-tamil text-[#3D2118] truncate">
                        {item.nameTamil}
                      </p>
                      <p className="text-[11px] text-[#8A7468] truncate">
                        {item.nameEnglish}
                      </p>
                    </div>
                  </div>
                  <span className="font-extrabold text-[#780B0B] shrink-0">
                    {formatCurrency(item.price, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Tandoori & Grill Highlights */}
          <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] overflow-hidden shadow-sm">
            <div className="h-44 relative">
              <img
                src="/images/tandoori-parotta.jpg"
                alt="Tandoori & Grill"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#3D2118] via-[#3D2118]/30 to-transparent flex items-end p-5">
                <div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E5B928] text-[#3D2118] text-[10px] font-extrabold uppercase">
                    Charcoal &amp; Clay Oven
                  </span>
                  <h3 className="text-xl font-bold text-white font-tamil mt-1">
                    தந்தூரி &amp; கிரில் • Tandoori &amp; Grill
                  </h3>
                </div>
              </div>
            </div>
            <div className="p-5 divide-y divide-[#EFE3CE]">
              {tandooriHighlights.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <VegIndicator type={item.vegType} />
                    <div className="min-w-0">
                      <p className="font-bold font-tamil text-[#3D2118] truncate">
                        {item.nameTamil}
                      </p>
                      <p className="text-[11px] text-[#8A7468] truncate">
                        {item.nameEnglish}
                      </p>
                    </div>
                  </div>
                  <span className="font-extrabold text-[#780B0B] shrink-0">
                    {formatCurrency(item.price, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Chicken Specialities */}
          <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-3 pb-3 border-b border-[#EFE3CE]">
              <div className="w-10 h-10 rounded-xl bg-[#780B0B] text-[#E5B928] flex items-center justify-center">
                <Drumstick className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#3D2118] font-tamil">
                  சிக்கன் சிறப்புகள் • Chicken Specialities
                </h3>
                <p className="text-xs text-[#8A7468]">
                  22 authentic dry &amp; gravy chicken and quail dishes
                </p>
              </div>
            </div>
            <div className="divide-y divide-[#EFE3CE]">
              {chickenHighlights.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <VegIndicator type={item.vegType} />
                    <div>
                      <p className="font-bold font-tamil text-[#3D2118]">
                        {item.nameTamil}
                      </p>
                      <p className="text-[11px] text-[#8A7468]">{item.nameEnglish}</p>
                    </div>
                  </div>
                  <span className="font-extrabold text-[#780B0B]">
                    {formatCurrency(item.price, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Parotta Specialities */}
          <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-3 pb-3 border-b border-[#EFE3CE]">
              <div className="w-10 h-10 rounded-xl bg-[#E5B928] text-[#3D2118] flex items-center justify-center">
                <UtensilsCrossed className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#3D2118] font-tamil">
                  மதுரை புரோட்டா • Parotta Specialities
                </h3>
                <p className="text-xs text-[#8A7468]">
                  Bun Parotta, Nool Parotta, Veechu &amp; Mutton Kothu Parotta
                </p>
              </div>
            </div>
            <div className="divide-y divide-[#EFE3CE]">
              {parottaHighlights.map((item) => (
                <div
                  key={item.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <VegIndicator type={item.vegType} />
                    <div>
                      <p className="font-bold font-tamil text-[#3D2118]">
                        {item.nameTamil}
                      </p>
                      <p className="text-[11px] text-[#8A7468]">{item.nameEnglish}</p>
                    </div>
                  </div>
                  <span className="font-extrabold text-[#780B0B]">
                    {formatCurrency(item.price, cur)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Full Menu CTA Banner */}
        <div className="rounded-3xl bg-[#780B0B] text-white p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border-2 border-[#E5B928]/60">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#E5B928] text-[#3D2118] flex items-center justify-center shrink-0">
              {isCustomerAuthenticated ? (
                <Sparkles className="w-6 h-6" />
              ) : (
                <Lock className="w-6 h-6" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold font-tamil">
                {isCustomerAuthenticated
                  ? "முழு மெனுவையும் பார்க்க தயாரா? • Browse & Order Online"
                  : "முழு மெனுவையும் பாருங்கள் • Browse All 12 Categories (Sign In to Order)"}
              </h3>
              <p className="text-xs sm:text-sm text-[#F6EBD5]/85 mt-1">
                Explore all {menuItems.filter((m) => m.enabled).length}+ dishes across
                சாப்பாடு, தோசை, மட்டன், பிரியாணி, புரோட்டா, தந்தூரி &amp; கிரில், முட்டை &amp; சிக்கன்.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/customer/menu"
              className="px-6 py-3 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-sm font-extrabold"
            >
              Open Full Menu →
            </Link>
            {!isCustomerAuthenticated && (
              <Link
                href="/customer/signin"
                className="px-5 py-3 rounded-xl bg-white text-[#780B0B] text-sm font-extrabold"
              >
                Sign In to Order
              </Link>
            )}
          </div>
        </div>

        {/* Exterior Location Showcase */}
        <div className="rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-sm">
          <div className="md:col-span-5 h-56 md:h-auto">
            <img
              src="/images/outside-banner.jpg"
              alt="Nellai Kari Virundhu Vadipatti Exterior"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#780B0B]">
              Dine With Family &amp; Friends
            </span>
            <h3 className="text-2xl font-bold text-[#3D2118]">
              Visit {settings.hotelName} in Vadipatti, Madurai
            </h3>
            <p className="text-sm text-[#8A7468] leading-relaxed">
              Spacious AC Family Room, Main Banana Leaf Dining Hall, and Quick
              Parcel Counter serving hot Madurai non-veg specials all day.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
              <div className="p-3 rounded-xl bg-white border border-[#EFE3CE]">
                <p className="font-bold text-[#780B0B]">Address</p>
                <p className="text-[#3D2118] mt-0.5">{settings.address}</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-[#EFE3CE]">
                <p className="font-bold text-[#780B0B]">Contact &amp; Parcels</p>
                <p className="text-[#3D2118] mt-0.5 font-semibold">{settings.phone}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-bold shadow-xs transition-colors"
              >
                <MapPin className="w-4 h-4 text-[#E5B928]" />
                <span>Get Directions (Google Maps)</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#E5B928]" />
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs font-extrabold shadow-xs transition-colors"
              >
                <InstagramIcon className="w-4 h-4" />
                <span>Watch Reels on Instagram</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </CustomerShell>
  );
}
