export type CategoryKind = "pizza" | "simple";
export type PaymentMethod = "pix" | "cartao" | "dinheiro";
export type CardType = "debito" | "credito";
export type NeedsChange = "nao" | "sim";
export type Fulfillment = "entrega" | "retirada";
export type OrderStatus = "pending" | "paid" | "canceled";

export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  active: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface MenuProduct {
  id: string;
  name: string;
  description: string;
  categoryId: string;
  image?: string;
  available: boolean;
  /** Usado por produtos simples (bebidas, sobremesas). */
  price?: number;
  /** Usado por produtos com tamanhos (ex.: pizza, açaí, marmita). */
  sizePrices?: Record<string, number>;
  sortOrder: number;
  createdAt?: string;
}

export interface CrustOption {
  id: string;
  name: string;
  price: number;
  active: boolean;
  sortOrder: number;
  createdAt?: string;
}

export type Weekday =
  | "domingo"
  | "segunda"
  | "terca"
  | "quarta"
  | "quinta"
  | "sexta"
  | "sabado";

/** Horário de funcionamento por dia. Use "Fechado" nos dias sem atendimento. */
export type StoreHours = Record<Weekday, string>;

export interface StoreSettings {
  restaurantName: string;
  whatsappNumber: string;
  deliveryFee: number;
  platformFee: number;
  adminPin: string;
  pixKey?: string;
  endereco: string;
  horarios: StoreHours;
  legacyMigrationDone: boolean;
  updatedAt?: string;
}

export interface CatalogData {
  categories: Category[];
  products: MenuProduct[];
  crusts: CrustOption[];
  settings: StoreSettings;
}

export interface PizzaHalf {
  productId: string;
  name: string;
  priceCents: number;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  qty: number;
  sizeId: string;
  sizeName: string;
  bordaId: string;
  bordaName: string;
  bordaPriceCents: number;
  basePriceCents: number;
  unitPriceCents: number;
  halves?: PizzaHalf[];
}

export interface CheckoutDetails {
  name: string;
  phone: string;
  fulfillment: Fulfillment;
  neighborhood: string;
  address: string;
  reference: string;
  paymentMethod: PaymentMethod | "";
  cardType: CardType | "";
  needsChange: NeedsChange;
  changeFor: string;
  note: string;
  couponCode: string;
}

export interface DeliveryZone {
  bairro: string;
  taxa: number;
}

export interface Customer {
  id: string;
  name: string;
  whatsapp: string;
  role: "customer" | "admin";
}

export interface CustomerSession {
  token: string;
  customer: Customer;
}

export interface CustomerOrderItem {
  id?: string;
  name: string;
  quantity: number;
  size?: string;
  price?: number;
}

export interface CustomerOrder {
  id: string;
  orderCode: string;
  customerId: string;
  customerName: string;
  phone: string;
  items: CustomerOrderItem[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  deliveryType: string;
  address: string;
  paymentMethod: string;
  note: string;
  couponCode: string;
  status: OrderStatus;
  createdAt: string;
  paidAt: string | null;
}

export interface LoyaltyEntry {
  id: string;
  points: number;
  reason: string;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  phone: string;
  discountType: "value" | "percent";
  discountValue: number;
  expiresAt: string | null;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface CustomerData {
  customer: Customer;
  points_balance: number;
  orders: CustomerOrder[];
  points: LoyaltyEntry[];
  coupons: Coupon[];
}

export interface CouponValidation {
  code: string;
  discountType: "value" | "percent";
  discountValue: number;
  discount: number;
}

export interface AdminCouponInput {
  code: string;
  phone?: string;
  discountType: "value" | "percent";
  discountValue: number;
  expiresAt?: string | null;
  maxUses?: number;
}

export interface PlaceOrderInput {
  phone: string;
  items: CustomerOrderItem[];
  subtotal: number;
  deliveryFee: number;
  deliveryType: string;
  address: string;
  paymentMethod: string;
  note: string;
  couponCode: string;
}
