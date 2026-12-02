import type { ModuleId, StaffMember } from "@/types";

export interface ModuleMeta {
  id: ModuleId;
  label: string;
  labelTamil: string;
  href: string;
  description: string;
}

export const MODULES_META: ModuleMeta[] = [
  {
    id: "dashboard",
    label: "Dashboard",
    labelTamil: "முகப்பு பலகை",
    href: "/erp/dashboard",
    description: "Sales overview, revenue analytics, and daily summary",
  },
  {
    id: "pos",
    label: "POS Billing",
    labelTamil: "பில்லிங் (POS)",
    href: "/erp/pos",
    description: "Fast numeric & visual billing, KOT dispatch, and receipts",
  },
  {
    id: "orders",
    label: "Orders",
    labelTamil: "ஆர்டர்கள்",
    href: "/erp/orders",
    description: "Manage active, completed, and cancelled orders",
  },
  {
    id: "online_orders",
    label: "Online Orders",
    labelTamil: "ஆன்லைன் ஆர்டர்கள்",
    href: "/erp/online-orders",
    description: "Online order dashboard, live orders, stock toggle & reports",
  },
  {
    id: "tables",
    label: "Tables",
    labelTamil: "மேசைகள்",
    href: "/erp/tables",
    description: "Dining floor layout, table status, and order transfer",
  },
  {
    id: "kitchen",
    label: "Kitchen Display",
    labelTamil: "சமையலறை திரை",
    href: "/erp/kitchen",
    description: "Live Kitchen Display System (KDS) order queue",
  },
  {
    id: "menu",
    label: "Menu Management",
    labelTamil: "மெனு மேலாண்மை",
    href: "/erp/menu",
    description: "12 categories, item numbers, Tamil & English items, pricing",
  },
  {
    id: "inventory",
    label: "Inventory",
    labelTamil: "சரக்கு இருப்பு",
    href: "/erp/inventory",
    description: "Ingredients, stock adjustments, and low-stock alerts",
  },
  {
    id: "expenses",
    label: "Expenses",
    labelTamil: "செலவுகள்",
    href: "/erp/expenses",
    description: "Daily purchases, salaries, utilities, and expenses",
  },
  {
    id: "reports",
    label: "Reports",
    labelTamil: "அறிக்கைகள்",
    href: "/erp/reports",
    description: "Sales, item, payment, and profit analytics with CSV export",
  },
  {
    id: "staff",
    label: "Staff Management",
    labelTamil: "பணியாளர்கள்",
    href: "/erp/staff",
    description: "Create staff accounts, reset passwords, and assign menu access",
  },
  {
    id: "settings",
    label: "Settings",
    labelTamil: "அமைப்புகள்",
    href: "/erp/settings",
    description: "Hotel profile, tax, receipt, and language preferences",
  },
];

export const ALL_MODULE_IDS: ModuleId[] = MODULES_META.map((m) => m.id);

export function hasModuleAccess(
  user: StaffMember | undefined | null,
  moduleId: ModuleId
): boolean {
  if (!user || user.status !== "active") return false;
  if (user.accountType === "super_admin") return true;
  return user.allowedModules.includes(moduleId);
}

export function getDefaultRouteForUser(user: StaffMember | undefined | null): string {
  if (!user || user.status !== "active") return "/erp/login";
  if (user.accountType === "super_admin") return "/erp/dashboard";
  if (user.allowedModules.includes("dashboard")) return "/erp/dashboard";
  if (user.allowedModules.includes("pos")) return "/erp/pos";
  if (user.allowedModules.includes("kitchen")) return "/erp/kitchen";
  if (user.allowedModules.includes("tables")) return "/erp/tables";
  if (user.allowedModules.includes("orders")) return "/erp/orders";
  if (user.allowedModules.includes("online_orders")) return "/erp/online-orders";
  const firstPermitted = MODULES_META.find((m) =>
    user.allowedModules.includes(m.id)
  );
  return firstPermitted ? firstPermitted.href : "/erp/login";
}
