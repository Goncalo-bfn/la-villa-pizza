import { formatCurrency } from "./pricing";
import type { Coupon } from "./types";

export function couponDiscount(
  coupon: Pick<Coupon, "discountType" | "discountValue">,
  subtotalCents: number,
): number {
  const base = subtotalCents / 100;
  const value = Number(coupon.discountValue) || 0;
  const raw = coupon.discountType === "percent" ? base * (value / 100) : value;
  return Math.round(Math.max(0, Math.min(base, raw)) * 100);
}

export function couponDiscountLabel(
  coupon: Pick<Coupon, "discountType" | "discountValue">,
): string {
  return coupon.discountType === "percent"
    ? `${coupon.discountValue}%`
    : formatCurrency(Math.round(Number(coupon.discountValue) * 100));
}

export function isCouponAvailable(coupon: Coupon, today = new Date()): boolean {
  if (!coupon.active) return false;
  if (coupon.expiresAt && coupon.expiresAt < today.toISOString().slice(0, 10)) return false;
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return false;
  return true;
}

export function couponStatusLabel(coupon: Coupon): string {
  if (!coupon.active) return "Inativo";
  if (coupon.expiresAt && coupon.expiresAt < new Date().toISOString().slice(0, 10)) {
    return "Expirado";
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return "Esgotado";
  return "Disponível";
}
