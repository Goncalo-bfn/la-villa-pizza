import { FALLBACK_CRUST } from "../core/defaults";
import type { Category, CrustOption, MenuProduct } from "../core/types";

/**
 * Catálogo usado apenas pela migração opcional de dados antigos do localStorage.
 * O catálogo real vem do Supabase.
 */
export const legacyCategories: Category[] = [
  { id: "categoria-1", name: "[CATEGORIA 1]", kind: "simple", active: true, sortOrder: 0 },
  { id: "categoria-2", name: "[CATEGORIA 2]", kind: "simple", active: true, sortOrder: 1 },
];

export const legacyInitialProducts: MenuProduct[] = [];

export const fallbackCrust: CrustOption = FALLBACK_CRUST;
