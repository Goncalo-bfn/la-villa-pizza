import type { CrustOption, MenuProduct } from "./types";

export function toCents(value: number): number {
  return Math.round(value * 100);
}

export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function parsePrice(value: string): number | undefined {
  const normalized = value.trim().replace(/[^\d.,-]/g, "").replace(",", ".");
  if (!normalized) return undefined;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function createId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

export function getProductPrice(product: MenuProduct): number | undefined {
  if (product.sizePrices?.unico !== undefined) return product.sizePrices.unico;
  if (product.sizePrices) {
    const first = Object.values(product.sizePrices).find((price) => price > 0);
    if (first !== undefined) return first;
  }
  return product.price;
}

export function getCrustPrice(crusts: CrustOption[], id: string): number {
  return crusts.find((crust) => crust.id === id)?.price ?? 0;
}

export function isBeverageCategory(category: { id: string; name: string }): boolean {
  const id = category.id
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  const name = category.name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  return (
    id.includes("bebida") ||
    name.includes("bebida") ||
    id.includes("refrigerante") ||
    name.includes("refrigerante") ||
    id.includes("suco") ||
    name.includes("suco") ||
    id.includes("cerveja") ||
    name.includes("cerveja")
  );
}

export function sortByOrder<T extends { sortOrder: number; name: string }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name, "pt-BR"),
  );
}
