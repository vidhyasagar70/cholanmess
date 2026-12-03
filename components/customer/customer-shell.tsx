"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  ExternalLink,
  Home,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  ShoppingBag,
  Sparkles,
  User,
  UserPlus,
} from "lucide-react";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Cholan+mess+%26+party+hall%2C+Church+hospital%2C+Kulasekarankottai%2C+Vadipatti%2C+Tamil+Nadu+625218";
export const INSTAGRAM_URL = "https://www.instagram.com/nellaikarivirundhu/reels/";

export function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

interface CustomerShellProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export function CustomerShell({
  children,
  requireAuth = false,
}: CustomerShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { hasHydrated, isCustomerAuthenticated, customer, logoutCustomer } =
    useCustomerAuth();
  const settings = useErpStore((s) => s.settings);
  const demoCart = useErpStore((s) => s.demoCart);

  const cartCount = demoCart.reduce((sum, i) => sum + i.quantity, 0);

  useEffect(() => {
    if (requireAuth && hasHydrated && !isCustomerAuthenticated) {
      router.replace("/customer/signin");
    }
  }, [requireAuth, hasHydrated, isCustomerAuthenticated, router]);

  const handleSignOut = () => {
    logoutCustomer();
    toast.info("Signed out of Cholan Mess.");
    router.push("/");
  };

  const desktopNavItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/customer/menu", label: "Menu", icon: BookOpen },
    ...(isCustomerAuthenticated
      ? [
          { href: "/customer/orders", label: "My Orders", icon: ClipboardList },
          { href: "/customer/profile", label: "Profile", icon: User },
        ]
      : []),
  ];

  // Fixed mobile bottom navigation tabs: Home, Menu, Orders, Profile
  const mobileBottomTabs = [
    { href: "/", label: "Home", tamil: "முகப்பு", icon: Home },
    {
      href: "/customer/menu",
      label: "Menu",
      tamil: "மெனு",
      icon: BookOpen,
      badge: cartCount > 0 ? cartCount : undefined,
    },
    {
      href: isCustomerAuthenticated ? "/customer/orders" : "/customer/signin",
      matchPrefix: "/customer/orders",
      label: "Orders",
      tamil: "ஆர்டர்கள்",
      icon: ClipboardList,
    },
    {
      href: isCustomerAuthenticated ? "/customer/profile" : "/customer/signin",
      matchPrefix: "/customer/profile",
      label: "Profile",
      tamil: "சுயவிவரம்",
      icon: User,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6EBD5] text-[#3D2118]">
      {/* Top Heritage Maroon & Gold Header (Single Clean Row on Mobile & Desktop) */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#580707] via-[#780B0B] to-[#580707] text-white border-b-2 border-[#E5B928] shadow-md">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden border-2 border-[#E5B928] ring-2 ring-[#E5B928]/25 shadow-md shrink-0 bg-white">
              <img
                src="/logo.webp"
                alt="Cholan Mess"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base text-white truncate leading-tight tracking-tight">
                {settings.hotelName}
              </p>
              <p className="text-[11px] sm:text-xs text-[#E5B928] font-tamil truncate">
                {settings.brandNameTamil} • Non-Veg Kitchen
              </p>
            </div>
          </Link>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Customer desktop navigation"
            className="hidden md:flex items-center gap-1.5 bg-[#3D2118]/25 p-1 rounded-2xl border border-[#E5B928]/25"
          >
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all",
                    active
                      ? "bg-[#E5B928] text-[#3D2118] font-extrabold shadow-xs"
                      : "text-[#F6EBD5] hover:bg-white/10"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Auth & Cart Actions */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {isCustomerAuthenticated && customer ? (
              <>
                <Link
                  href="/customer/menu"
                  aria-label={`Shopping cart, ${cartCount} items`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3D2118]/45 border border-[#E5B928]/40 text-[#E5B928] text-xs font-extrabold hover:bg-[#3D2118]/70 transition-colors"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{cartCount}</span>
                </Link>
                <span className="hidden lg:inline text-xs text-[#F6EBD5] font-medium px-1">
                  Hi, <strong className="text-[#E5B928]">{customer.name.split(" ")[0]}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/customer/signin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#3D2118]/45 hover:bg-[#3D2118]/70 border border-white/15 text-[#F6EBD5] text-xs font-semibold transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#E5B928]" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/customer/signup"
                  aria-label="Create account"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs font-extrabold shadow-xs transition-colors"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Join Free</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {requireAuth && !hasHydrated ? (
          <div className="py-24 text-center text-sm text-[#8A7468]">
            Loading Cholan Mess...
          </div>
        ) : requireAuth && !isCustomerAuthenticated ? (
          <div className="max-w-md mx-auto my-12 px-4">
            <div className="p-8 rounded-3xl bg-[#FFF9EF] border-2 border-[#E5B928]/60 shadow-xl text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#780B0B] to-[#580707] text-[#E5B928] flex items-center justify-center mx-auto shadow-md">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-extrabold text-[#3D2118]">
                Sign In to Continue
              </h2>
              <p className="text-xs text-[#8A7468] leading-relaxed">
                Sign in or create a free customer account at Cholan Mess
                to track live kitchen orders, manage your profile, and reorder
                favorites.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <Link
                  href="/customer/signin"
                  className="px-5 py-2.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-bold shadow-xs"
                >
                  Sign In
                </Link>
                <Link
                  href="/customer/signup"
                  className="px-5 py-2.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs font-bold shadow-xs"
                >
                  Create Account
                </Link>
              </div>
            </div>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Customer Footer (Extra bottom spacing on mobile above bottom tab bar) */}
      <footer className="bg-gradient-to-b from-[#3D2118] to-[#2B1610] text-[#F6EBD5] border-t-2 border-[#E5B928]/50 mt-10 pb-24 md:pb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="flex items-start gap-3.5">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-[#E5B928] shadow-lg bg-white shrink-0">
              <img
                src="/logo.webp"
                alt="Cholan Mess"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#E5B928] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                Since Madurai Tradition
              </div>
              <p className="text-base font-extrabold text-white">
                {settings.hotelName}
              </p>
              <p className="text-sm font-tamil text-[#E5B928]">
                {settings.brandNameTamil} — High-Class Non-Vegetarian Restaurant
              </p>
              <p className="text-[#F6EBD5]/75 leading-relaxed">
                Authentic Cholan Mess non-veg meals, Seeraga Samba Biryani, Mutton
                delicacies, Bun Parotta &amp; Charcoal Tandoori.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="font-bold text-[#E5B928] uppercase tracking-wider text-[11px]">
              Visit &amp; Contact
            </p>
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 text-[#F6EBD5]/90 hover:text-[#E5B928] transition-colors group"
            >
              <MapPin className="w-4 h-4 text-[#E5B928] shrink-0 mt-0.5" />
              <span className="group-hover:underline">{settings.address}</span>
            </a>
            <p className="flex items-center gap-2 text-[#F6EBD5]/85">
              <Phone className="w-4 h-4 text-[#E5B928] shrink-0" />
              <span>{settings.phone}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] border border-[#E5B928]/40 text-[#FFF9EF] text-[11px] font-bold transition-colors"
              >
                <MapPin className="w-3.5 h-3.5 text-[#E5B928]" />
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3 text-[#E5B928]" />
              </a>
              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-[11px] font-extrabold transition-colors"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
                <span>Instagram Reels</span>
              </a>
            </div>
          </div>

          <div className="space-y-2 md:text-right">
            <p className="font-bold text-[#E5B928] uppercase tracking-wider text-[11px]">
              Portals
            </p>
            <div className="flex flex-wrap md:justify-end gap-3">
              <Link href="/" className="hover:text-[#E5B928]">
                Home
              </Link>
              <Link href="/customer/menu" className="hover:text-[#E5B928]">
                Customer Menu
              </Link>
              <Link href="/customer/orders" className="hover:text-[#E5B928]">
                My Orders
              </Link>
              <Link href="/customer/signin" className="hover:text-[#E5B928]">
                Sign In
              </Link>
              <Link href="/erp/login" className="text-[#E5B928] font-semibold hover:underline">
                Staff &amp; Admin ERP →
              </Link>
            </div>
            <p className="text-[11px] text-[#F6EBD5]/60 pt-2">
              © {settings.hotelName} • Kulasekarankottai, Vadipatti
            </p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar: Home, Menu, Orders, Profile */}
      <nav
        aria-label="Customer mobile bottom navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFF9EF]/95 backdrop-blur-md border-t-2 border-[#E5B928] shadow-[0_-6px_24px_rgba(61,33,24,0.14)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 gap-1 px-2 py-1.5">
          {mobileBottomTabs.map((tabItem) => {
            const Icon = tabItem.icon;
            const matchTarget = tabItem.matchPrefix || tabItem.href;
            const active =
              matchTarget === "/"
                ? pathname === "/"
                : pathname.startsWith(matchTarget) ||
                  (!isCustomerAuthenticated &&
                    tabItem.label === "Profile" &&
                    pathname.startsWith("/customer/signin"));

            return (
              <Link
                key={tabItem.label}
                href={tabItem.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-2xl transition-all",
                  active
                    ? "bg-[#780B0B] text-white shadow-sm"
                    : "text-[#3D2118]/75 hover:text-[#780B0B] hover:bg-[#F6EBD5]/60"
                )}
              >
                <div className="relative">
                  <Icon
                    className={cn(
                      "w-5 h-5 transition-transform",
                      active ? "text-[#E5B928] scale-105" : "text-[#780B0B]"
                    )}
                  />
                  {typeof tabItem.badge === "number" && (
                    <span
                      className={cn(
                        "absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-black flex items-center justify-center shadow-xs",
                        active
                          ? "bg-[#E5B928] text-[#3D2118]"
                          : "bg-[#780B0B] text-white"
                      )}
                    >
                      {tabItem.badge}
                    </span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-[10px] leading-tight font-bold",
                    active ? "text-[#FFF9EF]" : "text-[#3D2118]"
                  )}
                >
                  {tabItem.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
