import type {
  CustomerAccount,
  DemoCustomerOrder,
  Expense,
  Ingredient,
  NotificationItem,
  Order,
  RestaurantSettings,
  RestaurantTable,
  StaffMember,
  StockMovement,
} from "@/types";
import { ALL_MODULE_IDS } from "@/lib/permissions";
import { INITIAL_MENU_ITEMS } from "./menu";

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function minsAgoIso(mins: number): string {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

function daysAgoIso(days: number, hour = 13, minute = 30): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function daysAgoDateStr(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
}

export const INITIAL_SETTINGS: RestaurantSettings = {
  hotelName: "Nellai Kari Virundhu",
  brandName: "Nellai Kari Virundhu",
  brandNameTamil: "நெல்லை கறிவிருந்து",
  tagline: "High-Class Non-Vegetarian Restaurant • Traditional Madurai Kari Virundhu",
  location: "Vadipatti, Madurai, Tamil Nadu",
  address: "Main Road, Near Bus Stand, Vadipatti, Madurai - 625218",
  phone: "+91 98421 77450",
  gstNumber: "33AABCN4821M1Z8",
  currencySymbol: "₹",
  language: "bilingual",
  taxEnabled: true,
  taxRate: 5,
  receiptHeader: "நெல்லை கறிவிருந்து • Nellai Kari Virundhu",
  receiptFooter: "நன்றி! மீண்டும் வருக! • Thank You, Visit Again!",
  showEnglishOnReceipt: true,
  autoSendToKitchen: true,
  defaultOrderType: "dine-in",
  defaultTableCount: 12,
  compactSidebar: false,
  warmThemeIntensity: "classic",
};

export const INITIAL_CUSTOMERS: CustomerAccount[] = [
  {
    id: "cust_demo_1",
    name: "Aravindhan Kumar",
    email: "customer@demo.com",
    mobile: "9842155501",
    password: "customer123",
    createdAt: daysAgoIso(10),
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: "staff_admin",
    name: "M. Karthikeyan (Super Admin)",
    employeeId: "NKV-001",
    mobile: "9842100001",
    email: "admin@demo.com",
    password: "password123",
    accountType: "super_admin",
    allowedModules: ALL_MODULE_IDS,
    joiningDate: "2021-01-15",
    status: "active",
  },
  {
    id: "staff_cashier",
    name: "Cashier 01 (K. Selvam)",
    employeeId: "NKV-002",
    mobile: "9842100002",
    email: "cashier01@demo.com",
    password: "password123",
    accountType: "staff",
    allowedModules: ["dashboard", "pos", "orders", "tables"],
    joiningDate: "2022-03-05",
    status: "active",
  },
  {
    id: "staff_kitchen",
    name: "Kitchen Staff (P. Pandiarajan)",
    employeeId: "NKV-003",
    mobile: "9842100003",
    email: "kitchen01@demo.com",
    password: "password123",
    accountType: "staff",
    allowedModules: ["kitchen"],
    joiningDate: "2022-06-12",
    status: "active",
  },
  {
    id: "staff_floor",
    name: "Floor & Billing (R. Murugesan)",
    employeeId: "NKV-004",
    mobile: "9842100004",
    email: "ops@demo.com",
    password: "password123",
    accountType: "staff",
    allowedModules: [
      "dashboard",
      "pos",
      "orders",
      "online_orders",
      "tables",
      "kitchen",
      "menu",
      "inventory",
      "expenses",
      "reports",
    ],
    joiningDate: "2021-08-20",
    status: "active",
  },
];

export const INITIAL_TABLES: RestaurantTable[] = [
  { id: "tbl_1", tableNumber: "T-01", name: "Table 1", capacity: 4, status: "occupied", section: "Main Hall", currentOrderId: "ord_live_1" },
  { id: "tbl_2", tableNumber: "T-02", name: "Table 2", capacity: 4, status: "available", section: "Main Hall" },
  { id: "tbl_3", tableNumber: "T-03", name: "Table 3", capacity: 6, status: "occupied", section: "Main Hall", currentOrderId: "ord_live_2" },
  { id: "tbl_4", tableNumber: "T-04", name: "Table 4", capacity: 4, status: "cleaning", section: "Main Hall" },
  { id: "tbl_5", tableNumber: "T-05", name: "Table 5", capacity: 2, status: "available", section: "Main Hall" },
  { id: "tbl_6", tableNumber: "T-06", name: "Table 6", capacity: 4, status: "reserved", section: "Main Hall", reservedFor: "Dr. Sundar (1:30 PM)" },
  { id: "tbl_7", tableNumber: "AC-01", name: "Family AC 1", capacity: 6, status: "occupied", section: "AC Family Room", currentOrderId: "ord_live_3" },
  { id: "tbl_8", tableNumber: "AC-02", name: "Family AC 2", capacity: 8, status: "available", section: "AC Family Room" },
  { id: "tbl_9", tableNumber: "AC-03", name: "Family AC 3", capacity: 6, status: "reserved", section: "AC Family Room", reservedFor: "Meenakshi Family" },
  { id: "tbl_10", tableNumber: "OC-01", name: "Courtyard 1", capacity: 4, status: "available", section: "Outer Courtyard" },
  { id: "tbl_11", tableNumber: "OC-02", name: "Courtyard 2", capacity: 4, status: "available", section: "Outer Courtyard" },
  { id: "tbl_12", tableNumber: "OC-03", name: "Courtyard 3", capacity: 6, status: "available", section: "Outer Courtyard" },
];

function pickItem(id: string, quantity: number, notes?: string) {
  const m = INITIAL_MENU_ITEMS.find((i) => i.id === id) || INITIAL_MENU_ITEMS[0];
  return {
    id: `oi_${id}_${Math.random().toString(36).slice(2, 6)}`,
    menuItemId: m.id,
    itemNumber: m.itemNumber,
    nameTamil: m.nameTamil,
    nameEnglish: m.nameEnglish,
    price: m.price,
    costPrice: m.costPrice,
    quantity,
    notes,
    vegType: m.vegType,
  };
}

function buildOrder(params: {
  id: string;
  billNumber: string;
  orderType: Order["orderType"];
  tableId?: string;
  tableNumber?: string;
  status: Order["status"];
  items: ReturnType<typeof pickItem>[];
  discountPercent?: number;
  taxPercent?: number;
  paymentMethod?: Order["paymentMethod"];
  paymentStatus: Order["paymentStatus"];
  splitDetails?: Order["splitDetails"];
  staffId: string;
  staffName: string;
  customerName?: string;
  customerPhone?: string;
  createdAt: string;
  notes?: string;
}): Order {
  const subtotal = params.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountPercent = params.discountPercent ?? 0;
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const taxable = Math.max(0, subtotal - discountAmount);
  const taxPercent = params.taxPercent ?? 5;
  const taxAmount = Math.round((taxable * taxPercent) / 100);
  const grandTotal = taxable + taxAmount;

  return {
    id: params.id,
    billNumber: params.billNumber,
    orderType: params.orderType,
    tableId: params.tableId,
    tableNumber: params.tableNumber,
    status: params.status,
    items: params.items,
    subtotal,
    discountPercent,
    discountAmount,
    taxPercent,
    taxAmount,
    grandTotal,
    paymentMethod: params.paymentMethod,
    paymentStatus: params.paymentStatus,
    splitDetails: params.splitDetails,
    staffId: params.staffId,
    staffName: params.staffName,
    customerName: params.customerName,
    customerPhone: params.customerPhone,
    createdAt: params.createdAt,
    updatedAt: params.createdAt,
    notes: params.notes,
  };
}

export const INITIAL_ORDERS: Order[] = [
  buildOrder({
    id: "ord_live_1",
    billNumber: "NKV-1041",
    orderType: "dine-in",
    tableId: "tbl_1",
    tableNumber: "T-01",
    status: "preparing",
    items: [
      pickItem("item_104", 2, "Extra gravy"),
      pickItem("item_501", 1, "Less spicy"),
      pickItem("item_506", 1),
    ],
    paymentStatus: "pending",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: minsAgoIso(14),
    notes: "Serve hot on banana leaf",
  }),
  buildOrder({
    id: "ord_live_2",
    billNumber: "NKV-1042",
    orderType: "dine-in",
    tableId: "tbl_3",
    tableNumber: "T-03",
    status: "ready",
    items: [
      pickItem("item_305", 2),
      pickItem("item_306", 1),
      pickItem("item_706", 1, "Dry"),
    ],
    paymentStatus: "pending",
    staffId: "staff_floor",
    staffName: "Floor & Billing (R. Murugesan)",
    createdAt: minsAgoIso(22),
  }),
  buildOrder({
    id: "ord_live_3",
    billNumber: "NKV-1043",
    orderType: "dine-in",
    tableId: "tbl_7",
    tableNumber: "AC-01",
    status: "new",
    items: [
      pickItem("item_102", 2),
      pickItem("item_104", 2),
      pickItem("item_507", 1),
      pickItem("item_703", 1),
    ],
    paymentStatus: "pending",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: minsAgoIso(5),
    notes: "Family table - bring veg meals first",
  }),
  buildOrder({
    id: "ord_live_4",
    billNumber: "NKV-1044",
    orderType: "parcel",
    status: "confirmed",
    items: [pickItem("item_105", 3), pickItem("item_502", 1)],
    paymentStatus: "pending",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: minsAgoIso(9),
    notes: "Separate sambar & mutton kulambu packs",
  }),

  // Completed today
  buildOrder({
    id: "ord_today_1",
    billNumber: "NKV-1035",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_104", 3), pickItem("item_501", 2), pickItem("item_506", 2)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: hoursAgoIso(3.5),
  }),
  buildOrder({
    id: "ord_today_2",
    billNumber: "NKV-1036",
    orderType: "takeaway",
    status: "completed",
    items: [pickItem("item_601", 2), pickItem("item_704", 1), pickItem("item_305", 1)],
    paymentMethod: "cash",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: hoursAgoIso(2.8),
  }),
  buildOrder({
    id: "ord_today_3",
    billNumber: "NKV-1037",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_201", 8), pickItem("item_303", 2), pickItem("item_307", 2)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: hoursAgoIso(2.2),
  }),
  buildOrder({
    id: "ord_today_4",
    billNumber: "NKV-1038",
    orderType: "parcel",
    status: "completed",
    items: [pickItem("item_103", 2), pickItem("item_105", 2), pickItem("item_503", 1)],
    paymentMethod: "cash",
    paymentStatus: "paid",
    staffId: "staff_floor",
    staffName: "Floor & Billing (R. Murugesan)",
    createdAt: hoursAgoIso(1.6),
  }),
  buildOrder({
    id: "ord_today_5",
    billNumber: "NKV-1039",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_602", 2), pickItem("item_701", 1), pickItem("item_402", 2)],
    paymentMethod: "split",
    splitDetails: { cash: 300, upi: 362, card: 0 },
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: hoursAgoIso(1.1),
  }),
  buildOrder({
    id: "ord_today_6",
    billNumber: "NKV-1040",
    orderType: "takeaway",
    status: "cancelled",
    items: [pickItem("item_605", 2), pickItem("item_202", 2)],
    paymentStatus: "pending",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: hoursAgoIso(0.8),
    notes: "Customer changed to dine-in order",
  }),

  // Previous days
  buildOrder({
    id: "ord_hist_1",
    billNumber: "NKV-1028",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_104", 5), pickItem("item_501", 3), pickItem("item_507", 2)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: daysAgoIso(1, 13, 20),
  }),
  buildOrder({
    id: "ord_hist_2",
    billNumber: "NKV-1029",
    orderType: "parcel",
    status: "completed",
    items: [pickItem("item_305", 3), pickItem("item_601", 3), pickItem("item_706", 2)],
    paymentMethod: "cash",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: daysAgoIso(1, 20, 15),
  }),
  buildOrder({
    id: "ord_hist_3",
    billNumber: "NKV-1022",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_104", 4), pickItem("item_102", 4), pickItem("item_502", 2), pickItem("item_506", 3)],
    paymentMethod: "card",
    paymentStatus: "paid",
    staffId: "staff_floor",
    staffName: "Floor & Billing (R. Murugesan)",
    createdAt: daysAgoIso(2, 14, 10),
  }),
  buildOrder({
    id: "ord_hist_4",
    billNumber: "NKV-1019",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_305", 4), pickItem("item_306", 2), pickItem("item_703", 2)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: daysAgoIso(3, 19, 45),
  }),
  buildOrder({
    id: "ord_hist_5",
    billNumber: "NKV-1015",
    orderType: "parcel",
    status: "completed",
    items: [pickItem("item_105", 4), pickItem("item_501", 2), pickItem("item_505", 1)],
    paymentMethod: "cash",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: daysAgoIso(4, 13, 5),
  }),
  buildOrder({
    id: "ord_hist_6",
    billNumber: "NKV-1011",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_201", 14), pickItem("item_302", 4), pickItem("item_402", 3), pickItem("item_503", 2)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "staff_cashier",
    staffName: "Cashier 01 (K. Selvam)",
    createdAt: daysAgoIso(5, 20, 30),
  }),
  buildOrder({
    id: "ord_hist_7",
    billNumber: "NKV-1007",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_104", 6), pickItem("item_507", 3), pickItem("item_601", 2)],
    paymentMethod: "cash",
    paymentStatus: "paid",
    staffId: "staff_floor",
    staffName: "Floor & Billing (R. Murugesan)",
    createdAt: daysAgoIso(6, 13, 50),
  }),

  // Sample Online Orders from Customer Website
  buildOrder({
    id: "ord_web_1",
    billNumber: "ONL-1001",
    orderType: "parcel",
    status: "preparing",
    items: [pickItem("item_805", 2), pickItem("item_1201", 1)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "customer_web",
    staffName: "Customer Web",
    customerName: "Aravindhan Kumar",
    customerPhone: "9842155501",
    createdAt: minsAgoIso(18),
    notes: "Customer Web (DELIVERY) | Addr: 12/4 Temple Street, Vadipatti | Note: Send extra salna",
  }),
  buildOrder({
    id: "ord_web_2",
    billNumber: "ONL-1002",
    orderType: "takeaway",
    status: "new",
    items: [pickItem("item_305", 2), pickItem("item_901", 4)],
    paymentMethod: "cash",
    paymentStatus: "pending",
    staffId: "customer_web",
    staffName: "Customer Web",
    customerName: "Priya Dharshini",
    customerPhone: "9842199811",
    createdAt: minsAgoIso(7),
    notes: "Customer Web (TAKEAWAY) | Note: Will pick up in 15 mins",
  }),
  buildOrder({
    id: "ord_web_3",
    billNumber: "ONL-1003",
    orderType: "parcel",
    status: "completed",
    items: [pickItem("item_801", 3), pickItem("item_1001", 1)],
    paymentMethod: "upi",
    paymentStatus: "paid",
    staffId: "customer_web",
    staffName: "Customer Web",
    customerName: "Senthil Nathan",
    customerPhone: "9443188702",
    createdAt: hoursAgoIso(2.4),
    notes: "Customer Web (DELIVERY) | Addr: Near Madurai Main Road, Vadipatti",
  }),
  buildOrder({
    id: "ord_web_4",
    billNumber: "ONL-1004",
    orderType: "dine-in",
    status: "completed",
    items: [pickItem("item_104", 2), pickItem("item_502", 1)],
    paymentMethod: "card",
    paymentStatus: "paid",
    staffId: "customer_web",
    staffName: "Customer Web",
    customerName: "Aravindhan Kumar",
    customerPhone: "9842155501",
    createdAt: daysAgoIso(1, 13, 15),
    notes: "Customer Web (DINE-IN)",
  }),
];

export const INITIAL_DEMO_CUSTOMER_ORDERS: DemoCustomerOrder[] = (() => {
  const webSeed: Array<{
    id: string;
    linkedId: string;
    orderNumber: string;
    customerId: string;
    orderType: DemoCustomerOrder["orderType"];
    paymentOption: DemoCustomerOrder["paymentOption"];
    customerName: string;
    customerPhone: string;
    deliveryAddress?: string;
    instructions?: string;
    status: string;
  }> = [
    {
      id: "cord_1",
      linkedId: "ord_web_1",
      orderNumber: "ONL-1001",
      customerId: "cust_demo_1",
      orderType: "delivery",
      paymentOption: "upi",
      customerName: "Aravindhan Kumar",
      customerPhone: "9842155501",
      deliveryAddress: "12/4 Temple Street, Vadipatti",
      instructions: "Send extra salna",
      status: "Preparing",
    },
    {
      id: "cord_2",
      linkedId: "ord_web_2",
      orderNumber: "ONL-1002",
      customerId: "cust_web_guest_1",
      orderType: "takeaway",
      paymentOption: "cash",
      customerName: "Priya Dharshini",
      customerPhone: "9842199811",
      instructions: "Will pick up in 15 mins",
      status: "Order Placed",
    },
    {
      id: "cord_3",
      linkedId: "ord_web_3",
      orderNumber: "ONL-1003",
      customerId: "cust_web_guest_2",
      orderType: "delivery",
      paymentOption: "upi",
      customerName: "Senthil Nathan",
      customerPhone: "9443188702",
      deliveryAddress: "Near Madurai Main Road, Vadipatti",
      status: "Completed",
    },
    {
      id: "cord_4",
      linkedId: "ord_web_4",
      orderNumber: "ONL-1004",
      customerId: "cust_demo_1",
      orderType: "dine-in",
      paymentOption: "card",
      customerName: "Aravindhan Kumar",
      customerPhone: "9842155501",
      status: "Completed",
    },
  ];

  return webSeed.map((meta) => {
    const erp = INITIAL_ORDERS.find((o) => o.id === meta.linkedId)!;
    return {
      id: meta.id,
      orderNumber: meta.orderNumber,
      linkedErpOrderId: erp.id,
      customerId: meta.customerId,
      orderType: meta.orderType,
      paymentOption: meta.paymentOption,
      customerName: meta.customerName,
      customerPhone: meta.customerPhone,
      deliveryAddress: meta.deliveryAddress,
      instructions: meta.instructions,
      items: erp.items.map((i) => ({
        menuItemId: i.menuItemId,
        itemNumber: i.itemNumber,
        nameTamil: i.nameTamil,
        nameEnglish: i.nameEnglish,
        price: i.price,
        quantity: i.quantity,
      })),
      subtotal: erp.subtotal,
      taxAmount: erp.taxAmount,
      totalAmount: erp.grandTotal,
      createdAt: erp.createdAt,
      status: meta.status,
    };
  });
})();

export const INITIAL_EXPENSES: Expense[] = [
  {
    id: "exp_1",
    title: "Fresh Goat Meat & Nalli (Morning Batch)",
    category: "Meat & Seafood",
    amount: 6400,
    date: daysAgoDateStr(0),
    paymentMode: "cash",
    description: "10 kg country goat meat from Vadipatti market",
    addedBy: "R. Murugesan",
  },
  {
    id: "exp_2",
    title: "Broiler & Country Chicken Supply",
    category: "Meat & Seafood",
    amount: 3200,
    date: daysAgoDateStr(0),
    paymentMode: "upi",
    description: "14 kg dressed chicken for kari dosai & side dishes",
    addedBy: "R. Murugesan",
  },
  {
    id: "exp_3",
    title: "Banana Leaves & Small Onions",
    category: "Vegetables & Dairy",
    amount: 1450,
    date: daysAgoDateStr(0),
    paymentMode: "cash",
    description: "250 fresh banana leaves + 20 kg shallots & coriander",
    addedBy: "Cashier 01 (K. Selvam)",
  },
  {
    id: "exp_4",
    title: "Commercial LPG Cylinder Refill (2 Nos)",
    category: "Gas & Fuel",
    amount: 3780,
    date: daysAgoDateStr(1),
    paymentMode: "upi",
    description: "19kg commercial cooking gas cylinders",
    addedBy: "R. Murugesan",
  },
  {
    id: "exp_5",
    title: "Chettinad Spices, Gingelly Oil & Rice",
    category: "Groceries & Spices",
    amount: 4850,
    date: daysAgoDateStr(2),
    paymentMode: "bank",
    description: "Ponni rice 50kg bag, cold-pressed sesame oil & pepper",
    addedBy: "M. Karthikeyan (Super Admin)",
  },
  {
    id: "exp_6",
    title: "Parcel Containers & Foil Rolls",
    category: "Packaging",
    amount: 1120,
    date: daysAgoDateStr(3),
    paymentMode: "cash",
    description: "Food-grade parcel boxes and butter paper",
    addedBy: "Cashier 01 (K. Selvam)",
  },
];

export const INITIAL_INGREDIENTS: Ingredient[] = [
  {
    id: "ing_1",
    name: "Fresh Mutton (Country Goat)",
    nameTamil: "மட்டன் (வெள்ளாட்டு கறி)",
    category: "Meat",
    currentStock: 18,
    minStockLevel: 8,
    unit: "kg",
    purchasePrice: 780,
    lastUpdated: hoursAgoIso(2),
  },
  {
    id: "ing_2",
    name: "Boneless & Curry Chicken",
    nameTamil: "சிக்கன்",
    category: "Meat",
    currentStock: 22,
    minStockLevel: 10,
    unit: "kg",
    purchasePrice: 230,
    lastUpdated: hoursAgoIso(2),
  },
  {
    id: "ing_3",
    name: "Seeraga Samba & Ponni Rice",
    nameTamil: "சீரக சம்பா / பொன்னி அரிசி",
    category: "Grains",
    currentStock: 85,
    minStockLevel: 30,
    unit: "kg",
    purchasePrice: 68,
    lastUpdated: daysAgoIso(1),
  },
  {
    id: "ing_4",
    name: "Idly / Dosa Batter",
    nameTamil: "இட்லி / தோசை மாவு",
    category: "Batter",
    currentStock: 14,
    minStockLevel: 15,
    unit: "kg",
    purchasePrice: 45,
    lastUpdated: hoursAgoIso(3),
  },
  {
    id: "ing_5",
    name: "Pure Cow Ghee",
    nameTamil: "பசு நெய்",
    category: "Dairy & Oils",
    currentStock: 4,
    minStockLevel: 5,
    unit: "L",
    purchasePrice: 640,
    lastUpdated: daysAgoIso(1),
  },
  {
    id: "ing_6",
    name: "Gingelly (Sesame) Oil",
    nameTamil: "நல்லெண்ணெய்",
    category: "Dairy & Oils",
    currentStock: 16,
    minStockLevel: 6,
    unit: "L",
    purchasePrice: 360,
    lastUpdated: daysAgoIso(2),
  },
  {
    id: "ing_7",
    name: "Shallots (Small Onion)",
    nameTamil: "சின்ன வெங்காயம்",
    category: "Vegetables",
    currentStock: 11,
    minStockLevel: 12,
    unit: "kg",
    purchasePrice: 75,
    lastUpdated: hoursAgoIso(4),
  },
  {
    id: "ing_8",
    name: "Farm Eggs",
    nameTamil: "நாட்டு / கோழி முட்டை",
    category: "Poultry",
    currentStock: 180,
    minStockLevel: 60,
    unit: "pcs",
    purchasePrice: 6.5,
    lastUpdated: hoursAgoIso(2),
  },
  {
    id: "ing_9",
    name: "Fresh Banana Leaves",
    nameTamil: "வாழை இலை",
    category: "Service",
    currentStock: 210,
    minStockLevel: 80,
    unit: "pcs",
    purchasePrice: 4,
    lastUpdated: hoursAgoIso(3),
  },
];

export const INITIAL_STOCK_MOVEMENTS: StockMovement[] = [
  {
    id: "sm_1",
    ingredientId: "ing_1",
    ingredientName: "Fresh Mutton (Country Goat)",
    type: "in",
    quantity: 12,
    previousStock: 6,
    newStock: 18,
    reason: "Morning market procurement",
    performedBy: "R. Murugesan",
    timestamp: hoursAgoIso(4),
  },
  {
    id: "sm_2",
    ingredientId: "ing_4",
    ingredientName: "Idly / Dosa Batter",
    type: "out",
    quantity: 10,
    previousStock: 24,
    newStock: 14,
    reason: "Breakfast tiffin service usage",
    performedBy: "P. Pandiarajan",
    timestamp: hoursAgoIso(3),
  },
  {
    id: "sm_3",
    ingredientId: "ing_5",
    ingredientName: "Pure Cow Ghee",
    type: "adjustment",
    quantity: -1,
    previousStock: 5,
    newStock: 4,
    reason: "Kitchen tin refill audit",
    performedBy: "R. Murugesan",
    timestamp: daysAgoIso(1, 18, 0),
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif_1",
    title: "Order NKV-1042 Ready",
    message: "Table T-03 (மட்டன் கறி தோசை x2) is ready in Kitchen for pickup.",
    type: "success",
    timestamp: minsAgoIso(3),
    read: false,
    link: "/erp/kitchen",
  },
  {
    id: "notif_2",
    title: "Low Stock Alert",
    message: "இட்லி / தோசை மாவு (14 kg) & பசு நெய் (4 L) are below minimum threshold.",
    type: "warning",
    timestamp: minsAgoIso(25),
    read: false,
    link: "/erp/inventory",
  },
  {
    id: "notif_3",
    title: "12 Menu Categories Ready",
    message: "Biryani (800), Parotta (900), Tandoori (1000), Egg (1100) & Chicken (1200) active in POS.",
    type: "info",
    timestamp: hoursAgoIso(2),
    read: true,
    link: "/erp/pos",
  },
];
