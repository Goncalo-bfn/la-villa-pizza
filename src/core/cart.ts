import { FALLBACK_CRUST } from "./defaults";
import { createId, getCrustPrice, getProductPrice, toCents } from "./pricing";
import type {
  CartItem,
  Category,
  CrustOption,
  MenuProduct,
  PizzaHalf,
} from "./types";

export function usableCrusts(crusts: CrustOption[]): CrustOption[] {
  const active = crusts.filter((crust) => crust.active || crust.id === "sem");
  const sem = active.find((crust) => crust.id === "sem") ?? FALLBACK_CRUST;
  return [sem, ...active.filter((crust) => crust.id !== "sem")];
}

export function isPizzaProduct(product: MenuProduct, categories: Category[]): boolean {
  return categories.find((category) => category.id === product.categoryId)?.kind === "pizza";
}

export function isPizzaItem(
  item: CartItem,
  products: MenuProduct[],
  categories: Category[],
): boolean {
  if (item.halves && item.halves.length > 0) return true;
  const product = products.find((candidate) => candidate.id === item.productId);
  return product ? isPizzaProduct(product, categories) : false;
}

export function addWholeProduct(
  cart: CartItem[],
  product: MenuProduct,
  crust: CrustOption,
  categories: Category[],
  crusts: CrustOption[],
): CartItem[] {
  const rawPrice = getProductPrice(product);
  if (rawPrice === undefined || rawPrice <= 0) return cart;

  const basePriceCents = toCents(rawPrice);
  const isPizza = isPizzaProduct(product, categories);
  const appliedCrust = isPizza ? crust : FALLBACK_CRUST;
  const crustPriceCents = isPizza
    ? toCents(getCrustPrice(usableCrusts(crusts), appliedCrust.id))
    : 0;

  const newItem: CartItem = {
    id: createId(),
    productId: product.id,
    name: product.name,
    qty: 1,
    sizeId: "unico",
    sizeName: "Único",
    bordaId: appliedCrust.id,
    bordaName: appliedCrust.name,
    bordaPriceCents: crustPriceCents,
    basePriceCents,
    unitPriceCents: basePriceCents + crustPriceCents,
  };

  const existing = cart.find(
    (item) =>
      !item.halves &&
      item.productId === newItem.productId &&
      item.bordaId === newItem.bordaId,
  );

  return existing
    ? cart.map((item) =>
        item.id === existing.id ? { ...item, qty: item.qty + 1 } : item,
      )
    : [...cart, newItem];
}

export function addFirstHalf(cart: CartItem[], product: MenuProduct): CartItem[] {
  const rawPrice = getProductPrice(product);
  if (rawPrice === undefined || rawPrice <= 0) return cart;
  const priceCents = toCents(rawPrice);

  return [
    ...cart,
    {
      id: createId(),
      productId: product.id,
      name: `Meia pizza • ${product.name}`,
      qty: 1,
      sizeId: "unico",
      sizeName: "Único",
      bordaId: FALLBACK_CRUST.id,
      bordaName: FALLBACK_CRUST.name,
      bordaPriceCents: 0,
      basePriceCents: priceCents,
      unitPriceCents: priceCents,
      halves: [{ productId: product.id, name: product.name, priceCents }],
    },
  ];
}

export function completeHalfPizza(
  cart: CartItem[],
  waitingIndex: number,
  firstHalf: PizzaHalf,
  secondProduct: MenuProduct,
  crust: CrustOption,
  crusts: CrustOption[],
): CartItem[] {
  const rawPrice = getProductPrice(secondProduct);
  if (rawPrice === undefined || rawPrice <= 0) return cart;

  const secondHalf: PizzaHalf = {
    productId: secondProduct.id,
    name: secondProduct.name,
    priceCents: toCents(rawPrice),
  };
  const halves = [firstHalf, secondHalf];
  const basePriceCents = Math.max(...halves.map((half) => half.priceCents));
  const crustPriceCents = toCents(getCrustPrice(usableCrusts(crusts), crust.id));

  return cart.map((item, index) => {
    if (index !== waitingIndex) return item;
    return {
      ...item,
      name: "Pizza Meio a Meio",
      halves,
      bordaId: crust.id,
      bordaName: crust.name,
      bordaPriceCents: crustPriceCents,
      basePriceCents,
      unitPriceCents: basePriceCents + crustPriceCents,
    };
  });
}

export function changeItemCrust(
  cart: CartItem[],
  itemId: string,
  crustId: string,
  crusts: CrustOption[],
): CartItem[] {
  const crust = usableCrusts(crusts).find((item) => item.id === crustId) ?? FALLBACK_CRUST;
  const crustPriceCents = toCents(getCrustPrice(usableCrusts(crusts), crust.id));

  return cart.map((item) => {
    if (item.id !== itemId) return item;
    return {
      ...item,
      bordaId: crust.id,
      bordaName: crust.name,
      bordaPriceCents: crustPriceCents,
      unitPriceCents: item.basePriceCents + crustPriceCents,
    };
  });
}

export function changeQuantity(
  cart: CartItem[],
  itemId: string,
  delta: number,
): CartItem[] {
  return cart.flatMap((item) => {
    if (item.id !== itemId) return [item];
    const qty = item.qty + delta;
    return qty > 0 ? [{ ...item, qty }] : [];
  });
}

export function removeItem(cart: CartItem[], itemId: string): CartItem[] {
  return cart.filter((item) => item.id !== itemId);
}

export function cartSubtotalCents(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + item.unitPriceCents * item.qty, 0);
}

export function cartCount(cart: CartItem[]): number {
  return cart.reduce((total, item) => total + item.qty, 0);
}

export function hasIncompletePizza(cart: CartItem[]): boolean {
  return cart.some((item) => item.halves?.length === 1);
}
