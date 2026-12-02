"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  Home,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  ShoppingBag,
  User,
  UserPlus,
} from "lucide-react";
import { useCustomerAuth } from "@/hooks/use-customer-auth";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
    toast.info("Signed out of Nellai Kari Virundhu.");
    router.push("/");
  };

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/customer/menu", label: "Menu", icon: BookOpen },
    ...(isCustomerAuthenticated
      ? [
          { href: "/customer/profile", label: "My Profile", icon: User },
          { href: "/customer/orders", label: "My Orders", icon: ClipboardList },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6EBD5] text-[#3D2118]">
      {/* Customer Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#780B0B] text-white border-b-2 border-[#E5B928] shadow-md">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 sm:flex sm:justify-between sm:gap-3">
          <Link href="/" className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl overflow-hidden border-2 border-[#E5B928] shrink-0 bg-[#580707]">
              <img
                src="/images/logo.jpg"
                alt="Nellai Kari Virundhu"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="font-bold text-sm sm:text-base text-white truncate leading-tight">
                {settings.hotelName}
              </p>
              <p className="text-[11px] sm:text-xs text-[#E5B928] font-tamil truncate">
                {settings.brandNameTamil} • Non-Veg Restaurant
              </p>
            </div>
          </Link>

          <nav
            aria-label="Customer navigation"
            className="col-span-2 row-start-2 flex w-full items-center gap-1 overflow-x-auto sm:order-2 sm:col-span-1 sm:row-auto sm:w-auto sm:gap-2"
          >
            {navItems.map((item) => {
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
                    "inline-flex flex-1 items-center justify-center gap-1 px-2 py-2 rounded-xl text-[11px] font-semibold whitespace-nowrap transition-colors sm:flex-none sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs",
                    active
                      ? "bg-[#E5B928] text-[#3D2118] font-bold"
                      : "text-[#F6EBD5] hover:bg-[#580707]"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="col-start-2 row-start-1 flex items-center justify-end gap-1.5 shrink-0 sm:order-3 sm:col-auto sm:row-auto sm:gap-2">
            {isCustomerAuthenticated && customer ? (
              <>
                <Link
                  href="/customer/menu"
                  aria-label={`Shopping cart, ${cartCount} items`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#580707] text-[#E5B928] text-xs font-bold"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{cartCount}</span>
                </Link>
                <span className="hidden md:inline text-xs text-[#F6EBD5] font-medium">
                  Hi, <strong>{customer.name.split(" ")[0]}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/customer/signin"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#580707] hover:bg-[#460505] text-[#F6EBD5] text-xs font-semibold"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#E5B928]" />
                  <span>Sign In</span>
                </Link>
                <Link
                  href="/customer/signup"
                  aria-label="Create account"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E5B928] hover:bg-[#d4a91f] text-[#3D2118] text-xs font-bold"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Create Account</span>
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
            Loading Nellai Kari Virundhu...
          </div>
        ) : requireAuth && !isCustomerAuthenticated ? (
          <div className="max-w-md mx-auto my-16 p-8 rounded-3xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-lg text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#780B0B]/10 text-[#780B0B] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-[#3D2118]">
              Sign In to View Full Menu
            </h2>
            <p className="text-xs text-[#8A7468] leading-relaxed">
              Create a free customer account or sign in to browse all 12 categories,
              live pricing, and dishes at Nellai Kari Virundhu.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                href="/customer/signin"
                className="px-4 py-2 rounded-xl bg-[#780B0B] text-white text-xs font-bold"
              >
                Sign In
              </Link>
              <Link
                href="/customer/signup"
                className="px-4 py-2 rounded-xl bg-[#E5B928] text-[#3D2118] text-xs font-bold"
              >
                Create Account
              </Link>
            </div>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Customer Footer */}
      <footer className="bg-[#3D2118] text-[#F6EBD5] border-t-2 border-[#E5B928]/40 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          <div className="space-y-2">
            <p className="text-base font-bold text-white">
              {settings.hotelName}
            </p>
            <p className="text-sm font-tamil text-[#E5B928]">
              {settings.brandNameTamil} — High-Class Non-Vegetarian Restaurant
            </p>
            <p className="text-[#F6EBD5]/75 leading-relaxed">
              Authentic Madurai Karivirundhu meals, Seeraga Samba Biryani, Mutton
              delicacies, Bun Parotta &amp; Charcoal Tandoori.
            </p>
          </div>

          <div className="space-y-2">
            <p className="font-bold text-[#E5B928] uppercase tracking-wider text-[11px]">
              Visit &amp; Contact
            </p>
            <p className="flex items-start gap-2 text-[#F6EBD5]/85">
              <MapPin className="w-4 h-4 text-[#E5B928] shrink-0 mt-0.5" />
              <span>{settings.address}</span>
            </p>
            <p className="flex items-center gap-2 text-[#F6EBD5]/85">
              <Phone className="w-4 h-4 text-[#E5B928] shrink-0" />
              <span>{settings.phone}</span>
            </p>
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
              <Link href="/customer/signin" className="hover:text-[#E5B928]">
                Sign In
              </Link>
              <Link href="/erp/login" className="text-[#E5B928] font-semibold hover:underline">
                Staff &amp; Admin ERP →
              </Link>
            </div>
            <p className="text-[11px] text-[#F6EBD5]/60 pt-2">
              © {settings.hotelName} • Vadipatti, Madurai
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
