export type ModuleId =
  | "dashboard"
  | "pos"
  | "orders"
  | "online_orders"
  | "tables"
  | "kitchen"
  | "menu"
  | "inventory"
  | "expenses"
  | "reports"
  | "staff"
  | "settings";

export type AccountType = "super_admin" | "staff";

export interface StaffMember {
  id: string;
  name: string;
  employeeId: string;
  mobile: string;
  email: string;
  password: string; // Demo only
  accountType: AccountType;
  allowedModules: ModuleId[];
  joiningDate: string;
  status: "active" | "inactive";
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  mobile: string;
  password: string; // Demo only
  createdAt: string;
}

export interface DemoCartItem {
  menuItemId: string;
  quantity: number;
}

export type CustomerOrderType = "takeaway" | "delivery" | "dine-in";
export type CustomerPaymentOption = "cash" | "upi" | "card";

export interface DemoCustomerOrder {
  id: string;
  orderNumber: string;
  linkedErpOrderId?: string;
  customerId: string;
  orderType: CustomerOrderType;
  paymentOption: CustomerPaymentOption;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  instructions?: string;
  items: Array<{
    menuItemId: string;
    itemNumber: number;
    nameTamil: string;
    nameEnglish: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  createdAt: string;
  status: string;
}

export type CategoryIconName =
  | "Utensils"
  | "Coffee"
  | "Disc"
  | "Flame"
  | "ChefHat"
  | "Soup"
  | "UtensilsCrossed"
  | "Layers"
  | "Egg"
  | "Drumstick";

export interface MenuCategory {
  id: string;
  nameTamil: string;
  nameEnglish: string;
  order: number;
  numberSeriesStart: number;
  icon?: CategoryIconName;
  enabled: boolean;
  description?: string;
  needsSpellingReview?: boolean;
  spellingNote?: string;
}

export type VegType = "veg" | "egg" | "non-veg";

export interface MenuItem {
  id: string;
  itemNumber: number;
  categoryId: string;
  nameTamil: string;
  nameEnglish: string;
  price: number;
  costPrice: number; // Mock cost for profit analytics
  vegType: VegType;
  available: boolean;
  enabled: boolean;
  image: string;
  description: string;
  needsSpellingReview?: boolean;
  spellingNote?: string;
}

export type TableStatus = "available" | "occupied" | "reserved" | "cleaning";

export interface RestaurantTable {
  id: string;
  tableNumber: string;
  name: string;
  capacity: number;
  status: TableStatus;
  section: "Main Hall" | "AC Family Room" | "Outer Courtyard";
  currentOrderId?: string;
  reservedFor?: string;
}

export type OrderType = "dine-in" | "takeaway" | "parcel";

export type OrderStatus =
  | "new"
  | "confirmed"
  | "preparing"
  | "ready"
  | "served"
  | "completed"
  | "cancelled";

export type PaymentMethod = "cash" | "upi" | "card" | "split";

export type PaymentStatus = "pending" | "paid" | "refunded";

export interface SplitPaymentDetails {
  cash: number;
  upi: number;
  card: number;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  itemNumber: number;
  nameTamil: string;
  nameEnglish: string;
  price: number;
  costPrice: number;
  quantity: number;
  notes?: string;
  vegType: VegType;
}

export interface Order {
  id: string;
  billNumber: string;
  orderType: OrderType;
  tableId?: string;
  tableNumber?: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  grandTotal: number;
  paymentMethod?: PaymentMethod;
  paymentStatus: PaymentStatus;
  splitDetails?: SplitPaymentDetails;
  customerName?: string;
  customerPhone?: string;
  notes?: string;
  staffId: string;
  staffName: string;
  createdAt: string;
  updatedAt: string;
  kitchenStartedAt?: string;
  kitchenReadyAt?: string;
  isHeld?: boolean;
}

export type ExpenseCategory =
  | "Meat & Seafood"
  | "Groceries & Spices"
  | "Vegetables & Dairy"
  | "Gas & Fuel"
  | "Staff Salary"
  | "Electricity & Water"
  | "Packaging"
  | "Maintenance"
  | "Other";

export type ExpensePaymentMode = "cash" | "upi" | "bank" | "card";

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  paymentMode: ExpensePaymentMode;
  description: string;
  addedBy: string;
}

export type InventoryUnit = "kg" | "g" | "L" | "ml" | "pcs" | "pack";

export interface Ingredient {
  id: string;
  name: string;
  nameTamil: string;
  category: string;
  currentStock: number;
  minStockLevel: number;
  unit: InventoryUnit;
  purchasePrice: number;
  lastUpdated: string;
}

export interface StockMovement {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: "in" | "out" | "adjustment";
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  performedBy: string;
  timestamp: string;
}

export type AppLanguage = "bilingual" | "ta" | "en";

export interface RestaurantSettings {
  hotelName: string;
  brandName: string;
  brandNameTamil: string;
  tagline: string;
  location: string;
  address: string;
  phone: string;
  gstNumber: string;
  currencySymbol: string;
  language: AppLanguage;
  taxEnabled: boolean;
  taxRate: number;
  receiptHeader: string;
  receiptFooter: string;
  showEnglishOnReceipt: boolean;
  autoSendToKitchen: boolean;
  defaultOrderType: OrderType;
  defaultTableCount: number;
  compactSidebar: boolean;
  warmThemeIntensity: "classic" | "crisp";
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "info" | "warning" | "success" | "danger";
  timestamp: string;
  read: boolean;
  link?: string;
}
