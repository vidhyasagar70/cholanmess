"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  CustomerAccount,
  CustomerOrderType,
  CustomerPaymentOption,
  DemoCartItem,
  DemoCustomerOrder,
  Expense,
  Ingredient,
  MenuCategory,
  MenuItem,
  ModuleId,
  NotificationItem,
  Order,
  OrderItem,
  OrderStatus,
  OrderType,
  PaymentMethod,
  RestaurantSettings,
  RestaurantTable,
  SplitPaymentDetails,
  StaffMember,
  StockMovement,
  TableStatus,
} from "@/types";
import { INITIAL_CATEGORIES, INITIAL_MENU_ITEMS } from "@/lib/mock-data/menu";
import {
  INITIAL_CUSTOMERS,
  INITIAL_DEMO_CUSTOMER_ORDERS,
  INITIAL_EXPENSES,
  INITIAL_INGREDIENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_SETTINGS,
  INITIAL_STAFF,
  INITIAL_STOCK_MOVEMENTS,
  INITIAL_TABLES,
} from "@/lib/mock-data/seed";
import { ALL_MODULE_IDS, hasModuleAccess } from "@/lib/permissions";
import { calculateOrderTotals } from "@/lib/calculations";
import { generateId } from "@/lib/utils";

export const ERP_STORAGE_KEY = "nellai-kari-virundhu-erp-v3";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
}

interface ErpState {
  hasHydrated: boolean;
  setHasHydrated: (val: boolean) => void;

  // ERP Staff Auth (Completely independent from Customer Auth)
  currentUserId: string | null;
  rememberMe: boolean;
  login: (email: string, password: string, remember?: boolean) => ActionResult;
  loginAsDemoUser: (staffId: string) => ActionResult;
  logout: () => void;

  // Customer Auth & Demo Ordering Preparation (Independent from ERP Staff)
  customers: CustomerAccount[];
  currentCustomerId: string | null;
  rememberCustomer: boolean;
  demoCart: DemoCartItem[];
  demoCustomerOrders: DemoCustomerOrder[];
  registerCustomer: (payload: {
    name: string;
    email: string;
    mobile: string;
    password: string;
  }) => ActionResult;
  loginCustomer: (
    email: string,
    password: string,
    remember?: boolean
  ) => ActionResult;
  logoutCustomer: () => void;
  updateCustomerProfile: (patch: { name: string; mobile: string }) => ActionResult;
  addToDemoCart: (menuItemId: string, qty?: number) => ActionResult;
  updateDemoCartQty: (menuItemId: string, delta: number) => void;
  clearDemoCart: () => void;
  placeCustomerOrder: (checkout: {
    orderType: CustomerOrderType;
    paymentOption: CustomerPaymentOption;
    customerName: string;
    customerPhone: string;
    deliveryAddress?: string;
    instructions?: string;
  }) => ActionResult & { order?: DemoCustomerOrder };

  // Shared Restaurant Data
  staff: StaffMember[];
  categories: MenuCategory[];
  menuItems: MenuItem[];
  tables: RestaurantTable[];
  orders: Order[];
  expenses: Expense[];
  ingredients: Ingredient[];
  stockMovements: StockMovement[];
  notifications: NotificationItem[];
  settings: RestaurantSettings;
  nextBillSeq: number;

  // Permission check helper (Single Menu Access per module; Super Admin unrestricted)
  checkPermission: (moduleId: ModuleId) => boolean;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addNotification: (notif: Omit<NotificationItem, "id" | "timestamp" | "read">) => void;

  // Orders & POS
  createOrUpdateOrder: (payload: {
    id?: string;
    orderType: OrderType;
    tableId?: string;
    items: OrderItem[];
    discountPercent: number;
    status: OrderStatus;
    paymentMethod?: PaymentMethod;
    paymentStatus: "pending" | "paid";
    splitDetails?: SplitPaymentDetails;
    customerName?: string;
    customerPhone?: string;
    notes?: string;
    isHeld?: boolean;
  }) => ActionResult & { order?: Order };
  updateOrderStatus: (orderId: string, status: OrderStatus) => ActionResult;
  completeOrderPayment: (
    orderId: string,
    paymentMethod: PaymentMethod,
    splitDetails?: SplitPaymentDetails
  ) => ActionResult;
  cancelOrder: (orderId: string, reason?: string) => ActionResult;
  deleteOrder: (orderId: string) => ActionResult;

  // Tables
  addTable: (table: Omit<RestaurantTable, "id">) => ActionResult;
  updateTable: (id: string, patch: Partial<RestaurantTable>) => ActionResult;
  deleteTable: (id: string) => ActionResult;
  updateTableStatus: (id: string, status: TableStatus, reservedFor?: string) => ActionResult;
  transferTableOrder: (fromTableId: string, toTableId: string) => ActionResult;

  // Menu & Categories
  addCategory: (cat: Omit<MenuCategory, "id">) => ActionResult;
  updateCategory: (id: string, patch: Partial<MenuCategory>) => ActionResult;
  deleteCategory: (id: string) => ActionResult;
  reorderCategory: (id: string, direction: "up" | "down") => ActionResult;
  reorderCategories: (orderedIds: string[]) => ActionResult;
  addMenuItem: (item: Omit<MenuItem, "id">) => ActionResult;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => ActionResult;
  setMenuItemAvailability: (id: string, available: boolean) => ActionResult;
  deleteMenuItem: (id: string) => ActionResult;

  // Staff Accounts
  addStaff: (member: Omit<StaffMember, "id">) => ActionResult;
  updateStaff: (id: string, patch: Partial<StaffMember>) => ActionResult;
  deleteStaff: (id: string) => ActionResult;

  // Expenses
  addExpense: (expense: Omit<Expense, "id">) => ActionResult;
  updateExpense: (id: string, patch: Partial<Expense>) => ActionResult;
  deleteExpense: (id: string) => ActionResult;

  // Inventory
  addIngredient: (item: Omit<Ingredient, "id" | "lastUpdated">) => ActionResult;
  updateIngredient: (id: string, patch: Partial<Ingredient>) => ActionResult;
  deleteIngredient: (id: string) => ActionResult;
  adjustStock: (
    ingredientId: string,
    type: "in" | "out" | "adjustment",
    quantity: number,
    reason: string
  ) => ActionResult;

  // Settings & Reset
  updateSettings: (patch: Partial<RestaurantSettings>) => ActionResult;
  resetDemoData: () => void;
}

const getActiveUser = (state: ErpState) =>
  state.staff.find((s) => s.id === state.currentUserId) ?? null;

export const useErpStore = create<ErpState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      setHasHydrated: (val) => set({ hasHydrated: val }),

      currentUserId: null,
      rememberMe: true,

      customers: INITIAL_CUSTOMERS,
      currentCustomerId: null,
      rememberCustomer: true,
      demoCart: [],
      demoCustomerOrders: INITIAL_DEMO_CUSTOMER_ORDERS,

      staff: INITIAL_STAFF,
      categories: INITIAL_CATEGORIES,
      menuItems: INITIAL_MENU_ITEMS,
      tables: INITIAL_TABLES,
      orders: INITIAL_ORDERS,
      expenses: INITIAL_EXPENSES,
      ingredients: INITIAL_INGREDIENTS,
      stockMovements: INITIAL_STOCK_MOVEMENTS,
      notifications: INITIAL_NOTIFICATIONS,
      settings: INITIAL_SETTINGS,
      nextBillSeq: 1045,

      checkPermission: (moduleId) => {
        const user = getActiveUser(get());
        return hasModuleAccess(user, moduleId);
      },

      // ERP Login
      login: (email, password, remember = true) => {
        const normalized = email.trim().toLowerCase();
        const found = get().staff.find(
          (s) => s.email.trim().toLowerCase() === normalized && s.password === password
        );
        if (!found) {
          return { ok: false, error: "Invalid staff email address or password." };
        }
        if (found.status !== "active") {
          return { ok: false, error: "This account is deactivated. Contact Super Admin." };
        }
        set({ currentUserId: found.id, rememberMe: remember });
        return { ok: true, id: found.id };
      },

      loginAsDemoUser: (staffId) => {
        const found = get().staff.find((s) => s.id === staffId);
        if (!found) return { ok: false, error: "Account not found." };
        if (found.status !== "active") {
          return { ok: false, error: "This account is inactive." };
        }
        set({ currentUserId: found.id, rememberMe: true });
        return { ok: true, id: found.id };
      },

      logout: () => set({ currentUserId: null }),

      // Customer Auth (Independent from ERP staff)
      registerCustomer: ({ name, email, mobile, password }) => {
        const normalized = email.trim().toLowerCase();
        const exists = get().customers.some(
          (c) => c.email.trim().toLowerCase() === normalized
        );
        if (exists) {
          return { ok: false, error: "An account with this email already exists." };
        }
        const id = generateId("cust");
        const newCustomer: CustomerAccount = {
          id,
          name: name.trim(),
          email: normalized,
          mobile: mobile.trim(),
          password,
          createdAt: new Date().toISOString(),
        };
        set((s) => ({
          customers: [...s.customers, newCustomer],
          currentCustomerId: id,
          rememberCustomer: true,
        }));
        return { ok: true, id };
      },

      loginCustomer: (email, password, remember = true) => {
        const normalized = email.trim().toLowerCase();
        const found = get().customers.find(
          (c) => c.email.trim().toLowerCase() === normalized && c.password === password
        );
        if (!found) {
          return { ok: false, error: "Invalid email address or password." };
        }
        set({ currentCustomerId: found.id, rememberCustomer: remember });
        return { ok: true, id: found.id };
      },

      logoutCustomer: () => set({ currentCustomerId: null, demoCart: [] }),

      updateCustomerProfile: (patch) => {
        const custId = get().currentCustomerId;
        if (!custId) return { ok: false, error: "Please sign in first." };
        set((s) => ({
          customers: s.customers.map((c) =>
            c.id === custId
              ? { ...c, name: patch.name.trim(), mobile: patch.mobile.trim() }
              : c
          ),
        }));
        return { ok: true, id: custId };
      },

      addToDemoCart: (menuItemId, qty = 1) => {
        const state = get();
        if (!state.currentCustomerId) {
          return { ok: false, error: "Sign in to use the demo cart." };
        }
        const item = state.menuItems.find((m) => m.id === menuItemId);
        if (!item || !item.enabled || !item.available) {
          return { ok: false, error: "This item is currently unavailable." };
        }
        set((s) => {
          const existing = s.demoCart.find((c) => c.menuItemId === menuItemId);
          if (existing) {
            return {
              demoCart: s.demoCart.map((c) =>
                c.menuItemId === menuItemId
                  ? { ...c, quantity: c.quantity + qty }
                  : c
              ),
            };
          }
          return { demoCart: [...s.demoCart, { menuItemId, quantity: qty }] };
        });
        return { ok: true };
      },

      updateDemoCartQty: (menuItemId, delta) => {
        set((s) => ({
          demoCart: s.demoCart
            .map((c) =>
              c.menuItemId === menuItemId
                ? { ...c, quantity: c.quantity + delta }
                : c
            )
            .filter((c) => c.quantity > 0),
        }));
      },

      clearDemoCart: () => set({ demoCart: [] }),

      placeCustomerOrder: (checkout) => {
        const state = get();
        if (!state.currentCustomerId) {
          return { ok: false, error: "Please sign in to place an order." };
        }
        const customer = state.customers.find(
          (c) => c.id === state.currentCustomerId
        );
        if (!customer) {
          return { ok: false, error: "Customer account not found." };
        }
        if (state.demoCart.length === 0) {
          return { ok: false, error: "Your cart is empty." };
        }
        if (
          checkout.orderType === "delivery" &&
          !checkout.deliveryAddress?.trim()
        ) {
          return { ok: false, error: "Enter a delivery address." };
        }

        const resolvedItems = state.demoCart
          .map((ci) => {
            const m = state.menuItems.find(
              (x) => x.id === ci.menuItemId && x.enabled && x.available
            );
            if (!m) return null;
            return { menuItem: m, quantity: ci.quantity };
          })
          .filter(Boolean) as Array<{ menuItem: MenuItem; quantity: number }>;

        if (resolvedItems.length === 0) {
          return { ok: false, error: "Selected items are unavailable." };
        }

        const orderItems: OrderItem[] = resolvedItems.map(({ menuItem, quantity }) => ({
          id: `oi_${menuItem.id}_${Math.random().toString(36).slice(2, 6)}`,
          menuItemId: menuItem.id,
          itemNumber: menuItem.itemNumber,
          nameTamil: menuItem.nameTamil,
          nameEnglish: menuItem.nameEnglish,
          price: menuItem.price,
          costPrice: menuItem.costPrice,
          quantity,
          vegType: menuItem.vegType,
        }));

        const totals = calculateOrderTotals(
          orderItems,
          0,
          state.settings.taxRate,
          state.settings.taxEnabled
        );

        const now = new Date().toISOString();
        const billNumber = `NKV-${state.nextBillSeq}`;
        const erpOrderType: OrderType =
          checkout.orderType === "delivery" ? "parcel" : checkout.orderType;

        const erpOrderId = generateId("ord");
        const noteParts = [
          `Customer Web (${checkout.orderType.toUpperCase()})`,
          checkout.deliveryAddress ? `Addr: ${checkout.deliveryAddress.trim()}` : "",
          checkout.instructions ? `Note: ${checkout.instructions.trim()}` : "",
        ]
          .filter(Boolean)
          .join(" | ");

        const newErpOrder: Order = {
          id: erpOrderId,
          billNumber,
          orderType: erpOrderType,
          status: "new",
          items: orderItems,
          ...totals,
          paymentMethod: checkout.paymentOption,
          paymentStatus: checkout.paymentOption === "cash" ? "pending" : "paid",
          customerName: checkout.customerName.trim() || customer.name,
          customerPhone: checkout.customerPhone.trim() || customer.mobile,
          notes: noteParts,
          staffId: "customer_web",
          staffName: "Customer Web",
          createdAt: now,
          updatedAt: now,
        };

        const custOrder: DemoCustomerOrder = {
          id: generateId("cord"),
          orderNumber: billNumber,
          linkedErpOrderId: erpOrderId,
          customerId: customer.id,
          orderType: checkout.orderType,
          paymentOption: checkout.paymentOption,
          customerName: checkout.customerName.trim() || customer.name,
          customerPhone: checkout.customerPhone.trim() || customer.mobile,
          deliveryAddress: checkout.deliveryAddress?.trim(),
          instructions: checkout.instructions?.trim(),
          items: orderItems.map((i) => ({
            menuItemId: i.menuItemId,
            itemNumber: i.itemNumber,
            nameTamil: i.nameTamil,
            nameEnglish: i.nameEnglish,
            price: i.price,
            quantity: i.quantity,
          })),
          subtotal: totals.subtotal,
          taxAmount: totals.taxAmount,
          totalAmount: totals.grandTotal,
          createdAt: now,
          status: "Order Placed (Demo)",
        };

        set((s) => ({
          orders: [newErpOrder, ...s.orders],
          nextBillSeq: s.nextBillSeq + 1,
          demoCustomerOrders: [custOrder, ...s.demoCustomerOrders],
          demoCart: [],
          notifications: [
            {
              id: generateId("notif"),
              title: `New Customer Order ${billNumber}`,
              message: `${checkout.customerName} placed a ${checkout.orderType} order (${orderItems.length} items).`,
              type: "info" as const,
              timestamp: now,
              read: false,
              link: "/erp/online-orders",
            },
            ...s.notifications,
          ].slice(0, 30),
        }));

        return { ok: true, id: custOrder.id, order: custOrder };
      },

      markNotificationRead: (id) =>
        set((s) => ({
          notifications: s.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
        })),

      markAllNotificationsRead: () =>
        set((s) => ({
          notifications: s.notifications.map((n) => ({ ...n, read: true })),
        })),

      addNotification: (notif) =>
        set((s) => ({
          notifications: [
            {
              ...notif,
              id: generateId("notif"),
              timestamp: new Date().toISOString(),
              read: false,
            },
            ...s.notifications,
          ].slice(0, 30),
        })),

      createOrUpdateOrder: (payload) => {
        const state = get();
        const permitted =
          state.checkPermission("pos") ||
          state.checkPermission("orders") ||
          state.checkPermission("tables");
        if (!permitted) {
          return { ok: false, error: "Access denied: no permission to create or edit orders." };
        }
        if (payload.items.length === 0) {
          return { ok: false, error: "Add at least one menu item to the order." };
        }

        const user = getActiveUser(state);
        const totals = calculateOrderTotals(
          payload.items,
          payload.discountPercent,
          state.settings.taxRate,
          state.settings.taxEnabled
        );

        const table = payload.tableId
          ? state.tables.find((t) => t.id === payload.tableId)
          : undefined;
        const now = new Date().toISOString();

        if (payload.id) {
          const existing = state.orders.find((o) => o.id === payload.id);
          if (!existing) return { ok: false, error: "Order not found." };

          const updated: Order = {
            ...existing,
            orderType: payload.orderType,
            tableId: table?.id,
            tableNumber: table?.tableNumber,
            status: payload.status,
            items: payload.items,
            ...totals,
            paymentMethod: payload.paymentMethod ?? existing.paymentMethod,
            paymentStatus: payload.paymentStatus,
            splitDetails: payload.splitDetails ?? existing.splitDetails,
            customerName: payload.customerName,
            customerPhone: payload.customerPhone,
            notes: payload.notes,
            isHeld: payload.isHeld ?? false,
            updatedAt: now,
          };

          set((s) => ({
            orders: s.orders.map((o) => (o.id === updated.id ? updated : o)),
            tables: s.tables.map((t) => {
              if (table && t.id === table.id) {
                return {
                  ...t,
                  status:
                    updated.status === "completed" || updated.status === "cancelled"
                      ? "cleaning"
                      : "occupied",
                  currentOrderId:
                    updated.status === "completed" || updated.status === "cancelled"
                      ? undefined
                      : updated.id,
                };
              }
              if (existing.tableId && t.id === existing.tableId && existing.tableId !== table?.id) {
                return { ...t, status: "available", currentOrderId: undefined };
              }
              return t;
            }),
          }));
          return { ok: true, id: updated.id, order: updated };
        }

        const billNumber = `NKV-${state.nextBillSeq}`;
        const newOrder: Order = {
          id: generateId("ord"),
          billNumber,
          orderType: payload.orderType,
          tableId: table?.id,
          tableNumber: table?.tableNumber,
          status: payload.status,
          items: payload.items,
          ...totals,
          paymentMethod: payload.paymentMethod,
          paymentStatus: payload.paymentStatus,
          splitDetails: payload.splitDetails,
          customerName: payload.customerName,
          customerPhone: payload.customerPhone,
          notes: payload.notes,
          staffId: user?.id ?? "staff_cashier",
          staffName: user?.name ?? "Staff",
          createdAt: now,
          updatedAt: now,
          isHeld: payload.isHeld ?? false,
        };

        set((s) => ({
          orders: [newOrder, ...s.orders],
          nextBillSeq: s.nextBillSeq + 1,
          tables: s.tables.map((t) =>
            table && t.id === table.id
              ? {
                  ...t,
                  status: newOrder.status === "completed" ? "cleaning" : "occupied",
                  currentOrderId: newOrder.status === "completed" ? undefined : newOrder.id,
                }
              : t
          ),
        }));

        if (!newOrder.isHeld && newOrder.status !== "completed") {
          get().addNotification({
            title: `New Order ${billNumber}`,
            message: `${newOrder.items.length} item(s) • ${
              table ? `Table ${table.tableNumber}` : newOrder.orderType.toUpperCase()
            } sent to kitchen.`,
            type: "info",
            link: "/erp/kitchen",
          });
        }

        return { ok: true, id: newOrder.id, order: newOrder };
      },

      updateOrderStatus: (orderId, status) => {
        const state = get();
        const permitted =
          state.checkPermission("kitchen") ||
          state.checkPermission("orders") ||
          state.checkPermission("online_orders") ||
          state.checkPermission("pos");

        if (!permitted) {
          return { ok: false, error: "Access denied: cannot update order status." };
        }
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: "Order not found." };

        const now = new Date().toISOString();
        const readableStatus = status.charAt(0).toUpperCase() + status.slice(1);
        set((s) => ({
          orders: s.orders.map((o) => {
            if (o.id !== orderId) return o;
            return {
              ...o,
              status,
              updatedAt: now,
              kitchenStartedAt:
                status === "preparing" && !o.kitchenStartedAt ? now : o.kitchenStartedAt,
              kitchenReadyAt:
                status === "ready" && !o.kitchenReadyAt ? now : o.kitchenReadyAt,
            };
          }),
          demoCustomerOrders: s.demoCustomerOrders.map((co) =>
            co.linkedErpOrderId === orderId ? { ...co, status: readableStatus } : co
          ),
          tables: s.tables.map((t) => {
            if (t.currentOrderId !== orderId) return t;
            if (status === "completed" || status === "cancelled") {
              return {
                ...t,
                status: status === "completed" ? "cleaning" : "available",
                currentOrderId: undefined,
              };
            }
            return t;
          }),
        }));

        if (status === "ready") {
          get().addNotification({
            title: `Order ${order.billNumber} Ready!`,
            message: `${
              order.tableNumber ? `Table ${order.tableNumber}` : order.orderType.toUpperCase()
            } is ready for serving.`,
            type: "success",
            link: order.staffId === "customer_web" ? "/erp/online-orders" : "/erp/orders",
          });
        }

        return { ok: true, id: orderId };
      },

      completeOrderPayment: (orderId, paymentMethod, splitDetails) => {
        const state = get();
        if (
          !state.checkPermission("pos") &&
          !state.checkPermission("orders") &&
          !state.checkPermission("online_orders")
        ) {
          return { ok: false, error: "Access denied: cannot complete payment." };
        }
        const order = state.orders.find((o) => o.id === orderId);
        if (!order) return { ok: false, error: "Order not found." };

        const now = new Date().toISOString();
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  paymentMethod,
                  splitDetails,
                  paymentStatus: "paid",
                  status: "completed",
                  isHeld: false,
                  updatedAt: now,
                }
              : o
          ),
          demoCustomerOrders: s.demoCustomerOrders.map((co) =>
            co.linkedErpOrderId === orderId ? { ...co, status: "Completed" } : co
          ),
          tables: s.tables.map((t) =>
            t.currentOrderId === orderId
              ? { ...t, status: "cleaning", currentOrderId: undefined }
              : t
          ),
        }));

        return { ok: true, id: orderId };
      },

      cancelOrder: (orderId, reason) => {
        const state = get();
        if (
          !state.checkPermission("orders") &&
          !state.checkPermission("online_orders") &&
          !state.checkPermission("pos")
        ) {
          return { ok: false, error: "Access denied: cannot cancel order." };
        }
        const now = new Date().toISOString();
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: "cancelled",
                  notes: reason ? `${o.notes ? o.notes + " | " : ""}Cancelled: ${reason}` : o.notes,
                  updatedAt: now,
                }
              : o
          ),
          demoCustomerOrders: s.demoCustomerOrders.map((co) =>
            co.linkedErpOrderId === orderId ? { ...co, status: "Cancelled" } : co
          ),
          tables: s.tables.map((t) =>
            t.currentOrderId === orderId
              ? { ...t, status: "available", currentOrderId: undefined }
              : t
          ),
        }));
        return { ok: true, id: orderId };
      },

      deleteOrder: (orderId) => {
        if (!get().checkPermission("orders")) {
          return { ok: false, error: "Access denied: cannot delete orders." };
        }
        set((s) => ({
          orders: s.orders.filter((o) => o.id !== orderId),
          tables: s.tables.map((t) =>
            t.currentOrderId === orderId
              ? { ...t, status: "available", currentOrderId: undefined }
              : t
          ),
        }));
        return { ok: true };
      },

      // Tables
      addTable: (table) => {
        if (!get().checkPermission("tables")) {
          return { ok: false, error: "Access denied: Tables module not assigned." };
        }
        const id = generateId("tbl");
        set((s) => ({ tables: [...s.tables, { ...table, id }] }));
        return { ok: true, id };
      },

      updateTable: (id, patch) => {
        if (!get().checkPermission("tables")) {
          return { ok: false, error: "Access denied: Tables module not assigned." };
        }
        set((s) => ({
          tables: s.tables.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }));
        return { ok: true, id };
      },

      deleteTable: (id) => {
        if (!get().checkPermission("tables")) {
          return { ok: false, error: "Access denied: Tables module not assigned." };
        }
        const tbl = get().tables.find((t) => t.id === id);
        if (tbl?.currentOrderId) {
          return { ok: false, error: "Cannot delete a table with an active order." };
        }
        set((s) => ({ tables: s.tables.filter((t) => t.id !== id) }));
        return { ok: true };
      },

      updateTableStatus: (id, status, reservedFor) => {
        if (!get().checkPermission("tables")) {
          return { ok: false, error: "Access denied: Tables module not assigned." };
        }
        set((s) => ({
          tables: s.tables.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  reservedFor: status === "reserved" ? reservedFor : undefined,
                  currentOrderId: status === "available" ? undefined : t.currentOrderId,
                }
              : t
          ),
        }));
        return { ok: true, id };
      },

      transferTableOrder: (fromTableId, toTableId) => {
        if (!get().checkPermission("tables")) {
          return { ok: false, error: "Access denied: Tables module not assigned." };
        }
        const state = get();
        const fromTable = state.tables.find((t) => t.id === fromTableId);
        const toTable = state.tables.find((t) => t.id === toTableId);
        if (!fromTable || !toTable) return { ok: false, error: "Table not found." };
        if (!fromTable.currentOrderId) {
          return { ok: false, error: "Source table has no active order." };
        }
        if (toTable.status === "occupied" && toTable.currentOrderId) {
          return { ok: false, error: "Target table is already occupied." };
        }

        const orderId = fromTable.currentOrderId;
        set((s) => ({
          tables: s.tables.map((t) => {
            if (t.id === fromTableId) {
              return { ...t, status: "available", currentOrderId: undefined };
            }
            if (t.id === toTableId) {
              return { ...t, status: "occupied", currentOrderId: orderId };
            }
            return t;
          }),
          orders: s.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  tableId: toTable.id,
                  tableNumber: toTable.tableNumber,
                  updatedAt: new Date().toISOString(),
                }
              : o
          ),
        }));
        return { ok: true, id: orderId };
      },

      // Menu & Categories
      addCategory: (cat) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        const id = generateId("cat");
        set((s) => ({ categories: [...s.categories, { ...cat, id }] }));
        return { ok: true, id };
      },

      updateCategory: (id, patch) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        set((s) => ({
          categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }));
        return { ok: true, id };
      },

      deleteCategory: (id) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        // Remove category & its menu items from active menu while preserving all historical order snapshots
        set((s) => ({
          categories: s.categories.filter((c) => c.id !== id),
          menuItems: s.menuItems.filter((m) => m.categoryId !== id),
        }));
        return { ok: true };
      },

      reorderCategory: (id, direction) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        const sorted = [...get().categories].sort((a, b) => a.order - b.order);
        const idx = sorted.findIndex((c) => c.id === id);
        const swapIdx = direction === "up" ? idx - 1 : idx + 1;
        if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return { ok: true };
        const tempOrder = sorted[idx].order;
        sorted[idx] = { ...sorted[idx], order: sorted[swapIdx].order };
        sorted[swapIdx] = { ...sorted[swapIdx], order: tempOrder };
        set({ categories: sorted });
        return { ok: true };
      },

      reorderCategories: (orderedIds) => {
        if (!get().checkPermission("pos") && !get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: POS or Menu access required." };
        }
        const existing = get().categories;
        const map = new Map(existing.map((c) => [c.id, c]));
        const seen = new Set<string>();
        const ordered: MenuCategory[] = [];
        for (const id of orderedIds) {
          const cat = map.get(id);
          if (cat && !seen.has(id)) {
            seen.add(id);
            ordered.push(cat);
          }
        }
        const remaining = existing
          .filter((c) => !seen.has(c.id))
          .sort((a, b) => a.order - b.order);
        const combined = [...ordered, ...remaining].map((c, idx) => ({
          ...c,
          order: idx + 1,
        }));
        set({ categories: combined });
        return { ok: true };
      },

      addMenuItem: (item) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        const num = Number(item.itemNumber);
        if (!Number.isInteger(num) || num <= 0) {
          return { ok: false, error: "Item number must be a positive whole number." };
        }
        const duplicate = get().menuItems.some((m) => m.itemNumber === num);
        if (duplicate) {
          return {
            ok: false,
            error: `Item number ${num} is already assigned to another dish.`,
          };
        }
        const id = generateId("item");
        set((s) => ({
          menuItems: [...s.menuItems, { ...item, itemNumber: num, id }],
        }));
        return { ok: true, id };
      },

      updateMenuItem: (id, patch) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        if (patch.itemNumber !== undefined) {
          const num = Number(patch.itemNumber);
          if (!Number.isInteger(num) || num <= 0) {
            return { ok: false, error: "Item number must be a positive whole number." };
          }
          const duplicate = get().menuItems.some(
            (m) => m.id !== id && m.itemNumber === num
          );
          if (duplicate) {
            return {
              ok: false,
              error: `Item number ${num} is already assigned to another dish.`,
            };
          }
        }
        set((s) => ({
          menuItems: s.menuItems.map((m) => (m.id === id ? { ...m, ...patch } : m)),
        }));
        return { ok: true, id };
      },

      setMenuItemAvailability: (id, available) => {
        if (
          !get().checkPermission("online_orders") &&
          !get().checkPermission("menu")
        ) {
          return {
            ok: false,
            error: "Access denied: Online Orders or Menu Management access required.",
          };
        }
        set((s) => ({
          menuItems: s.menuItems.map((m) =>
            m.id === id ? { ...m, available } : m
          ),
        }));
        return { ok: true, id };
      },

      deleteMenuItem: (id) => {
        if (!get().checkPermission("menu")) {
          return { ok: false, error: "Access denied: Menu Management not assigned." };
        }
        set((s) => ({ menuItems: s.menuItems.filter((m) => m.id !== id) }));
        return { ok: true };
      },

      // Staff Accounts
      addStaff: (member) => {
        if (!get().checkPermission("staff")) {
          return { ok: false, error: "Access denied: Staff Management not assigned." };
        }
        const normalizedEmail = member.email.trim().toLowerCase();
        const exists = get().staff.some(
          (s) => s.email.trim().toLowerCase() === normalizedEmail
        );
        if (exists) {
          return { ok: false, error: "A staff account with this email already exists." };
        }
        const id = generateId("staff");
        const allowedModules =
          member.accountType === "super_admin" ? ALL_MODULE_IDS : member.allowedModules;
        set((s) => ({
          staff: [
            ...s.staff,
            {
              ...member,
              email: normalizedEmail,
              allowedModules,
              id,
            },
          ],
        }));
        return { ok: true, id };
      },

      updateStaff: (id, patch) => {
        if (!get().checkPermission("staff")) {
          return { ok: false, error: "Access denied: Staff Management not assigned." };
        }
        const current = get().staff.find((m) => m.id === id);
        if (!current) return { ok: false, error: "Staff account not found." };

        if (patch.email) {
          const normalized = patch.email.trim().toLowerCase();
          const duplicate = get().staff.some(
            (s) => s.id !== id && s.email.trim().toLowerCase() === normalized
          );
          if (duplicate) {
            return { ok: false, error: "Another account already uses this email." };
          }
          patch = { ...patch, email: normalized };
        }

        if (
          current.accountType === "super_admin" &&
          (patch.status === "inactive" || patch.accountType === "staff")
        ) {
          const otherActiveAdmins = get().staff.filter(
            (s) => s.id !== id && s.accountType === "super_admin" && s.status === "active"
          );
          if (otherActiveAdmins.length === 0) {
            return {
              ok: false,
              error: "At least one active Super Admin account must remain.",
            };
          }
        }

        set((s) => ({
          staff: s.staff.map((m) => {
            if (m.id !== id) return m;
            const nextAccountType = patch.accountType ?? m.accountType;
            return {
              ...m,
              ...patch,
              allowedModules:
                nextAccountType === "super_admin"
                  ? ALL_MODULE_IDS
                  : patch.allowedModules ?? m.allowedModules,
            };
          }),
        }));
        return { ok: true, id };
      },

      deleteStaff: (id) => {
        if (!get().checkPermission("staff")) {
          return { ok: false, error: "Access denied: Staff Management not assigned." };
        }
        if (id === get().currentUserId) {
          return { ok: false, error: "Cannot delete the currently logged-in account." };
        }
        const target = get().staff.find((m) => m.id === id);
        if (target?.accountType === "super_admin") {
          const otherAdmins = get().staff.filter(
            (s) => s.id !== id && s.accountType === "super_admin" && s.status === "active"
          );
          if (otherAdmins.length === 0) {
            return { ok: false, error: "Cannot delete the last Super Admin account." };
          }
        }
        set((s) => ({ staff: s.staff.filter((m) => m.id !== id) }));
        return { ok: true };
      },

      // Expenses
      addExpense: (expense) => {
        if (!get().checkPermission("expenses")) {
          return { ok: false, error: "Access denied: Expenses module not assigned." };
        }
        const id = generateId("exp");
        set((s) => ({ expenses: [{ ...expense, id }, ...s.expenses] }));
        return { ok: true, id };
      },

      updateExpense: (id, patch) => {
        if (!get().checkPermission("expenses")) {
          return { ok: false, error: "Access denied: Expenses module not assigned." };
        }
        set((s) => ({
          expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        }));
        return { ok: true, id };
      },

      deleteExpense: (id) => {
        if (!get().checkPermission("expenses")) {
          return { ok: false, error: "Access denied: Expenses module not assigned." };
        }
        set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) }));
        return { ok: true };
      },

      // Inventory
      addIngredient: (item) => {
        if (!get().checkPermission("inventory")) {
          return { ok: false, error: "Access denied: Inventory module not assigned." };
        }
        const id = generateId("ing");
        set((s) => ({
          ingredients: [
            ...s.ingredients,
            { ...item, id, lastUpdated: new Date().toISOString() },
          ],
        }));
        return { ok: true, id };
      },

      updateIngredient: (id, patch) => {
        if (!get().checkPermission("inventory")) {
          return { ok: false, error: "Access denied: Inventory module not assigned." };
        }
        set((s) => ({
          ingredients: s.ingredients.map((i) =>
            i.id === id ? { ...i, ...patch, lastUpdated: new Date().toISOString() } : i
          ),
        }));
        return { ok: true, id };
      },

      deleteIngredient: (id) => {
        if (!get().checkPermission("inventory")) {
          return { ok: false, error: "Access denied: Inventory module not assigned." };
        }
        set((s) => ({
          ingredients: s.ingredients.filter((i) => i.id !== id),
        }));
        return { ok: true };
      },

      adjustStock: (ingredientId, type, quantity, reason) => {
        if (!get().checkPermission("inventory")) {
          return { ok: false, error: "Access denied: Inventory module not assigned." };
        }
        const state = get();
        const ing = state.ingredients.find((i) => i.id === ingredientId);
        if (!ing) return { ok: false, error: "Ingredient not found." };
        const user = getActiveUser(state);

        let newStock = ing.currentStock;
        if (type === "in") newStock = ing.currentStock + Math.abs(quantity);
        else if (type === "out") newStock = Math.max(0, ing.currentStock - Math.abs(quantity));
        else newStock = Math.max(0, ing.currentStock + quantity);

        const now = new Date().toISOString();
        const movement: StockMovement = {
          id: generateId("sm"),
          ingredientId: ing.id,
          ingredientName: ing.name,
          type,
          quantity,
          previousStock: ing.currentStock,
          newStock,
          reason: reason || "Manual stock update",
          performedBy: user?.name ?? "Staff",
          timestamp: now,
        };

        set((s) => ({
          ingredients: s.ingredients.map((i) =>
            i.id === ingredientId
              ? { ...i, currentStock: newStock, lastUpdated: now }
              : i
          ),
          stockMovements: [movement, ...s.stockMovements],
        }));

        return { ok: true, id: movement.id };
      },

      // Settings & Reset
      updateSettings: (patch) => {
        if (!get().checkPermission("settings")) {
          return { ok: false, error: "Access denied: Settings module not assigned." };
        }
        set((s) => ({ settings: { ...s.settings, ...patch } }));
        return { ok: true };
      },

      resetDemoData: () => {
        const currentId = get().currentUserId;
        set({
          staff: INITIAL_STAFF,
          customers: INITIAL_CUSTOMERS,
          categories: INITIAL_CATEGORIES,
          menuItems: INITIAL_MENU_ITEMS,
          tables: INITIAL_TABLES,
          orders: INITIAL_ORDERS,
          expenses: INITIAL_EXPENSES,
          ingredients: INITIAL_INGREDIENTS,
          stockMovements: INITIAL_STOCK_MOVEMENTS,
          notifications: INITIAL_NOTIFICATIONS,
          settings: INITIAL_SETTINGS,
          nextBillSeq: 1045,
          demoCart: [],
          demoCustomerOrders: INITIAL_DEMO_CUSTOMER_ORDERS,
          currentUserId: INITIAL_STAFF.some((s) => s.id === currentId)
            ? currentId
            : "staff_admin",
        });
      },
    }),
    {
      name: ERP_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        currentUserId: state.rememberMe ? state.currentUserId : null,
        rememberMe: state.rememberMe,
        customers: state.customers,
        currentCustomerId: state.rememberCustomer ? state.currentCustomerId : null,
        rememberCustomer: state.rememberCustomer,
        demoCart: state.demoCart,
        demoCustomerOrders: state.demoCustomerOrders,
        staff: state.staff,
        categories: state.categories,
        menuItems: state.menuItems,
        tables: state.tables,
        orders: state.orders,
        expenses: state.expenses,
        ingredients: state.ingredients,
        stockMovements: state.stockMovements,
        notifications: state.notifications,
        settings: state.settings,
        nextBillSeq: state.nextBillSeq,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
