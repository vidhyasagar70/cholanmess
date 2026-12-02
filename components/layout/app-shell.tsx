"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  ClipboardList,
  UtensilsCrossed,
  ChefHat,
  BookOpen,
  Users,
  Package,
  Wallet,
  BarChart3,
  Globe,
  Settings,
  Menu,
  X,
  Bell,
  LogOut,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  UserCheck,
  Lock,
  Sparkles,
  CheckCheck,
} from "lucide-react";
import type { ModuleId } from "@/types";
import { MODULES_META, getDefaultRouteForUser } from "@/lib/permissions";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { useErpStore } from "@/lib/storage/use-erp-store";
import { cn, formatTime } from "@/lib/utils";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

const MODULE_ICONS: Record<ModuleId, React.ComponentType<{ className?: string }>> = {
  dashboard: LayoutDashboard,
  pos: Receipt,
  orders: ClipboardList,
  online_orders: Globe,
  tables: UtensilsCrossed,
  kitchen: ChefHat,
  menu: BookOpen,
  inventory: Package,
  expenses: Wallet,
  reports: BarChart3,
  staff: Users,
  settings: Settings,
};

interface AppShellProps {
  children: React.ReactNode;
  requiredModule?: ModuleId;
  pageTitle?: string;
  pageSubtitle?: string;
  fullWidth?: boolean;
}

export function AppShell({
  children,
  requiredModule,
  pageTitle,
  pageSubtitle,
  fullWidth = false,
}: AppShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { hasHydrated, isAuthenticated, user, staff, loginAsDemoUser, logout } =
    useAuth();
  const { can, isSuperAdmin } = usePermissions();

  const settings = useErpStore((s) => s.settings);
  const notifications = useErpStore((s) => s.notifications);
  const markNotificationRead = useErpStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useErpStore((s) => s.markAllNotificationsRead);
  const resetDemoData = useErpStore((s) => s.resetDemoData);

  const [collapsedOverride, setCollapsedOverride] = useState<boolean | null>(null);
  const collapsed = collapsedOverride ?? settings.compactSidebar;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [clock, setClock] = useState<string>("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClock(
        now.toLocaleString("en-IN", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        })
      );
    };
    const init = setTimeout(updateClock, 0);
    const timer = setInterval(updateClock, 1000);
    return () => {
      clearTimeout(init);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (hasHydrated && !isAuthenticated) {
      router.replace("/erp/login");
    }
  }, [hasHydrated, isAuthenticated, router]);

  const permittedModules = useMemo(
    () => MODULES_META.filter((m) => can(m.id)),
    [can]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const handleSwitchDemoUser = (staffId: string) => {
    const res = loginAsDemoUser(staffId);
    setSwitcherOpen(false);
    if (res.ok) {
      const targetStaff = staff.find((s) => s.id === staffId);
      toast.success(`Switched to ${targetStaff?.name}`);
      router.push(getDefaultRouteForUser(targetStaff));
    } else {
      toast.error(res.error || "Unable to switch user");
    }
  };

  const handleLogout = () => {
    logout();
    toast.info("Logged out of Nellai Kari Virundhu ERP");
    router.replace("/erp/login");
  };

  if (!hasHydrated) {
    return (
      <div className="min-h-screen bg-[#F6EBD5] flex flex-col items-center justify-center p-6">
        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl overflow-hidden border-2 border-[#E5B928] shadow-xl mb-4 bg-[#580707]">
          <img
            src="/images/logo.jpg"
            alt="Nellai Kari Virundhu"
            className="w-full h-full object-cover"
          />
        </div>
        <p className="text-lg font-bold text-[#780B0B] font-tamil">
          நெல்லை கறிவிருந்து
        </p>
        <p className="text-xs text-[#8A7468] mt-1">
          Loading Nellai Kari Virundhu ERP...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const isModuleAllowed = requiredModule ? can(requiredModule) : true;
  const isPosRoute =
    pathname.startsWith("/erp/pos") || pathname.startsWith("/pos");
  const isSidebarDrawerOpen = mobileMenuOpen;
  const effectiveCollapsed = isPosRoute ? false : collapsed;

  const currentModuleMeta = MODULES_META.find((m) =>
    pathname.startsWith(m.href)
  );
  const headerTitle =
    pageTitle || currentModuleMeta?.label || "Nellai Kari Virundhu ERP";
  const headerSubtitle =
    pageSubtitle ||
    (settings.language !== "en" && currentModuleMeta?.labelTamil
      ? `${currentModuleMeta.labelTamil} • ${settings.location}`
      : settings.location);

  const accountBadge = isSuperAdmin
    ? "Super Admin"
    : `Staff (${user.allowedModules.length} Menus)`;

  return (
    <div className="min-h-screen flex bg-[#F6EBD5] text-[#3D2118]">
      {/* Sidebar Backdrop (for mobile, and for desktop drawer when auto-closed on POS) */}
      {isSidebarDrawerOpen && (
        <div
          className={cn(
            "fixed inset-0 z-40 bg-black/50 no-print",
            !isPosRoute && "lg:hidden"
          )}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (Auto-closes on POS so cashier gets full screen; accessible via ☰ button) */}
      <aside
        className={cn(
          "fixed top-0 left-0 z-50 h-screen bg-[#780B0B] text-white flex flex-col border-r border-[#580707] shadow-xl transition-all duration-200 shrink-0 no-print",
          !isPosRoute && "lg:sticky",
          effectiveCollapsed ? "w-20" : "w-64",
          isSidebarDrawerOpen
            ? "translate-x-0"
            : isPosRoute
            ? "-translate-x-full"
            : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-4 border-b border-white/10 bg-[#580707]/60">
          <Link
            href={getDefaultRouteForUser(user)}
            className="flex items-center gap-3 min-w-0"
          >
            <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-[#E5B928] shadow-md shrink-0 bg-[#580707]">
              <img
                src="/images/logo.jpg"
                alt="Nellai Kari Virundhu"
                className="w-full h-full object-cover"
              />
            </div>
            {!effectiveCollapsed && (
              <div className="min-w-0">
                <p className="font-bold text-sm text-white truncate leading-tight">
                  {settings.hotelName}
                </p>
                <p className="text-[11px] text-[#E5B928] font-tamil truncate mt-0.5">
                  {settings.brandNameTamil}
                </p>
              </div>
            )}
          </Link>

          {!isPosRoute && (
            <button
              type="button"
              onClick={() => setCollapsedOverride(!collapsed)}
              className="hidden lg:flex p-1.5 rounded-lg text-[#F6EBD5]/80 hover:bg-white/10 hover:text-white transition-colors"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className={cn(
              "p-1.5 rounded-lg text-white/80 hover:bg-white/10",
              !isPosRoute && "lg:hidden"
            )}
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {permittedModules.map((mod) => {
            const Icon = MODULE_ICONS[mod.id];
            const active =
              pathname === mod.href || pathname.startsWith(mod.href + "/");
            return (
              <Link
                key={mod.id}
                href={mod.href}
                onClick={() => setMobileMenuOpen(false)}
                title={effectiveCollapsed ? mod.label : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group",
                  active
                    ? "bg-[#E5B928] text-[#3D2118] font-semibold shadow-sm"
                    : "text-[#F6EBD5]/90 hover:bg-[#580707] hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "w-5 h-5 shrink-0",
                    active
                      ? "text-[#3D2118]"
                      : "text-[#E5B928]/85 group-hover:text-[#E5B928]"
                  )}
                />
                {!effectiveCollapsed && (
                  <div className="min-w-0 flex-1">
                    <span className="block truncate leading-tight">{mod.label}</span>
                    {settings.language !== "en" && (
                      <span
                        className={cn(
                          "block text-[10px] font-tamil truncate mt-0.5",
                          active ? "text-[#3D2118]/75" : "text-[#F6EBD5]/60"
                        )}
                      >
                        {mod.labelTamil}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/10 bg-[#580707]/50 space-y-2">
          {!effectiveCollapsed && (
            <div className="px-2.5 py-2 rounded-xl bg-black/20 border border-white/10">
              <div className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#E5B928] shrink-0" />
                <span className="text-[11px] font-semibold text-[#E5B928] truncate">
                  {accountBadge}
                </span>
              </div>
              <p className="text-[11px] text-[#F6EBD5]/80 truncate mt-0.5">
                {user.name}
              </p>
              <p className="text-[10px] text-[#F6EBD5]/60 truncate">
                {user.email}
              </p>
            </div>
          )}

          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              title="Reset Demo Data"
              className={cn(
                "w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#F6EBD5]/85 hover:bg-white/10 hover:text-white transition-colors",
                effectiveCollapsed && "justify-center"
              )}
            >
              <RotateCcw className="w-4 h-4 shrink-0 text-[#E5B928]" />
              {!effectiveCollapsed && <span>Reset Demo Data</span>}
            </button>
          )}
          {!effectiveCollapsed && (
            <Link
              href="/"
              target="_blank"
              className="block text-center py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-[#F6EBD5]/75 hover:text-white transition-colors"
            >
              Open Customer Website ↗
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header
          className={cn(
            "sticky top-0 z-30 bg-[#FFF9EF]/95 backdrop-blur border-b border-[#E5D5BA] px-4 sm:px-6 no-print",
            isPosRoute ? "py-2.5" : "py-3"
          )}
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className={cn(
                  "p-2 rounded-xl bg-white border border-[#E5D5BA] text-[#3D2118] hover:bg-[#F6EBD5] cursor-pointer flex items-center gap-1.5",
                  !isPosRoute && "lg:hidden"
                )}
                aria-label="Open ERP navigation menu"
                title="Open ERP Menu"
              >
                <Menu className="w-4 h-4 text-[#780B0B]" />
                {isPosRoute && (
                  <span className="hidden sm:inline text-xs font-bold text-[#780B0B]">
                    Menu
                  </span>
                )}
              </button>
              <Link
                href={getDefaultRouteForUser(user)}
                className={cn(
                  "w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden border-2 border-[#E5B928] shadow-xs bg-[#580707] shrink-0",
                  !isPosRoute && "lg:hidden"
                )}
                title={settings.hotelName}
              >
                <img
                  src="/images/logo.jpg"
                  alt="Nellai Kari Virundhu"
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base sm:text-lg font-bold text-[#3D2118] truncate font-tamil">
                    {headerTitle}
                  </h1>
                  <span className="hidden md:inline-block text-[11px] font-semibold text-[#780B0B] bg-[#780B0B]/10 px-2 py-0.5 rounded-full">
                    {settings.hotelName}
                  </span>
                </div>
                <p className="text-xs text-[#8A7468] truncate font-tamil">
                  {headerSubtitle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              {/* Clock */}
              <div className="hidden xl:flex items-center px-3 py-1.5 rounded-xl bg-white border border-[#E5D5BA] text-xs font-medium text-[#3D2118]">
                {clock || "Loading time..."}
              </div>

              {/* Demo Account Switcher */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen((v) => !v);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-[#E5D5BA] hover:border-[#780B0B]/40 text-xs font-semibold text-[#3D2118] transition-colors cursor-pointer"
                >
                  <UserCheck className="w-4 h-4 text-[#780B0B]" />
                  <span className="hidden md:inline">Switch Account</span>
                </button>
                {switcherOpen && (
                  <UserSwitcherMenu
                    staff={staff}
                    currentUserId={user.id}
                    onSelect={handleSwitchDemoUser}
                    onClose={() => setSwitcherOpen(false)}
                  />
                )}
              </div>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((v) => !v);
                    setSwitcherOpen(false);
                  }}
                  className="relative p-2 rounded-xl bg-white border border-[#E5D5BA] hover:bg-[#F6EBD5] text-[#3D2118] transition-colors cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D43B36] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-[#E5D5BA] shadow-2xl z-50 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-[#EFE3CE] bg-[#FFF9EF]">
                      <span className="text-sm font-bold text-[#3D2118]">
                        Notifications ({unreadCount} unread)
                      </span>
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="flex items-center gap-1 text-xs font-semibold text-[#780B0B] hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-[#F6EBD5]">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-[#8A7468]">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              markNotificationRead(n.id);
                              setNotifOpen(false);
                              if (n.link) {
                                const modId = n.link.replace(/^\/erp\//, "").replace(/^\//, "") as ModuleId;
                                if (can(modId)) router.push(n.link);
                              }
                            }}
                            className={cn(
                              "px-4 py-3 cursor-pointer hover:bg-[#FFF9EF] transition-colors",
                              !n.read && "bg-[#E5B928]/10"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#3D2118]">
                                {n.title}
                              </span>
                              <span className="text-[10px] text-[#8A7468]">
                                {formatTime(n.timestamp)}
                              </span>
                            </div>
                            <p className="text-xs text-[#8A7468] mt-1 font-tamil">
                              {n.message}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* User Profile & Access Badge */}
              <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-[#E5D5BA]">
                <div className="text-right">
                  <p className="text-xs font-bold text-[#3D2118] leading-tight">
                    {user.name}
                  </p>
                  <span
                    className={cn(
                      "inline-block text-[10px] font-bold px-2 py-0.5 rounded-full text-white mt-0.5",
                      isSuperAdmin ? "bg-[#780B0B]" : "bg-[#24834A]"
                    )}
                  >
                    {accountBadge}
                  </span>
                </div>
              </div>

              {/* Logout */}
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-xs font-semibold transition-colors cursor-pointer"
                title="Logout"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main
          className={cn(
            "flex-1 mx-auto w-full",
            isPosRoute
              ? "p-3 sm:p-4 max-w-none"
              : fullWidth
              ? "p-4 sm:p-6 max-w-[1600px]"
              : "p-4 sm:p-6 max-w-7xl"
          )}
        >
          {isModuleAllowed ? (
            children
          ) : (
            <RestrictedCard
              userName={user.name}
              fallbackHref={getDefaultRouteForUser(user)}
            />
          )}
        </main>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          toast.success("Demo data restored to initial Nellai Kari Virundhu state!");
        }}
        title="Reset Demo Data?"
        message="This will restore all 12 Tamil menu categories (item codes 101–1222), tables, sample orders, staff accounts, customer demo account, inventory, and expenses."
        confirmLabel="Reset All Demo Data"
        danger={false}
      />
    </div>
  );
}

function UserSwitcherMenu({
  staff,
  currentUserId,
  onSelect,
  onClose,
}: {
  staff: ReturnType<typeof useAuth>["staff"];
  currentUserId: string;
  onSelect: (staffId: string) => void;
  onClose: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-[#E5D5BA] shadow-2xl z-50 overflow-hidden text-[#3D2118]">
        <div className="px-4 py-2.5 bg-[#FFF9EF] border-b border-[#EFE3CE]">
          <p className="text-xs font-bold text-[#780B0B]">Quick Switch Account</p>
          <p className="text-[11px] text-[#8A7468]">
            Test Super Admin &amp; assigned staff menu access
          </p>
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-[#F6EBD5]">
          {staff
            .filter((s) => s.status === "active")
            .map((member) => {
              const isCurrent = member.id === currentUserId;
              const isAdmin = member.accountType === "super_admin";
              return (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => onSelect(member.id)}
                  className={cn(
                    "w-full text-left px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#FFF9EF] transition-colors cursor-pointer",
                    isCurrent && "bg-[#E5B928]/15"
                  )}
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate">{member.name}</p>
                    <p className="text-[11px] text-[#8A7468] truncate">
                      {member.email}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-full text-white shrink-0",
                      isAdmin ? "bg-[#780B0B]" : "bg-[#24834A]"
                    )}
                  >
                    {isAdmin ? "Super Admin" : `${member.allowedModules.length} menus`}
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </>
  );
}

function RestrictedCard({
  userName,
  fallbackHref,
}: {
  userName: string;
  fallbackHref: string;
}) {
  return (
    <div className="max-w-lg mx-auto mt-12 p-8 rounded-2xl bg-[#FFF9EF] border border-[#E5D5BA] shadow-sm text-center">
      <div className="w-14 h-14 rounded-2xl bg-[#D43B36]/10 text-[#D43B36] flex items-center justify-center mx-auto mb-4">
        <Lock className="w-7 h-7" />
      </div>
      <h2 className="text-xl font-bold text-[#3D2118]">Menu Access Not Assigned</h2>
      <p className="text-sm text-[#8A7468] mt-2 leading-relaxed">
        The account <strong>{userName}</strong> does not have access to this page.
        Ask the Super Admin to enable this module in Staff Management.
      </p>
      <Link
        href={fallbackHref}
        className="inline-flex items-center justify-center mt-5 px-5 py-2.5 rounded-xl bg-[#780B0B] hover:bg-[#580707] text-white text-sm font-semibold transition-colors"
      >
        Go to Assigned Workspace
      </Link>
    </div>
  );
}
