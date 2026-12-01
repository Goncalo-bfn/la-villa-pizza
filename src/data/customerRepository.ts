import { requireSupabase } from "./supabase";
import type {
  AdminCouponInput,
  Coupon,
  CouponValidation,
  CustomerData,
  CustomerOrder,
  CustomerSession,
  PlaceOrderInput,
} from "../core/types";

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export async function customerRegister(
  name: string,
  phone: string,
  password: string,
): Promise<CustomerSession> {
  const { data, error } = await requireSupabase().rpc("customer_register", {
    p_name: name,
    p_whatsapp: phone,
    p_password: password,
  });
  fail(error);
  return data as CustomerSession;
}

export async function customerLogin(
  phone: string,
  password: string,
): Promise<CustomerSession> {
  const { data, error } = await requireSupabase().rpc("customer_login", {
    p_whatsapp: phone,
    p_password: password,
  });
  fail(error);
  return data as CustomerSession;
}

export async function customerLogout(token: string): Promise<void> {
  const { error } = await requireSupabase().rpc("customer_logout", { p_token: token });
  fail(error);
}

export async function loadCustomerData(token: string): Promise<CustomerData> {
  const { data, error } = await requireSupabase().rpc("customer_data", {
    p_token: token,
  });
  fail(error);
  return data as CustomerData;
}

export async function validateCoupon(
  code: string,
  phone: string,
  subtotal: number,
): Promise<CouponValidation> {
  const { data, error } = await requireSupabase().rpc("customer_validate_coupon", {
    p_code: code,
    p_phone: phone,
    p_subtotal: subtotal,
  });
  fail(error);
  return data as CouponValidation;
}

export async function placeCustomerOrder(
  token: string,
  order: PlaceOrderInput,
): Promise<CustomerOrder> {
  const { data, error } = await requireSupabase().rpc("customer_place_order", {
    p_token: token,
    p_order: order,
  });
  fail(error);
  return data as CustomerOrder;
}

/* -------------------------------------------------------------------------- */
/* Administração (valida o PIN no banco)                                      */
/* -------------------------------------------------------------------------- */

export async function adminListOrders(adminPin: string): Promise<CustomerOrder[]> {
  const { data, error } = await requireSupabase().rpc("admin_list_orders", {
    p_pin: adminPin,
  });
  fail(error);
  return Array.isArray(data) ? (data as CustomerOrder[]) : [];
}

export async function adminListCoupons(adminPin: string): Promise<Coupon[]> {
  const { data, error } = await requireSupabase().rpc("admin_list_coupons", {
    p_pin: adminPin,
  });
  fail(error);
  return Array.isArray(data) ? (data as Coupon[]) : [];
}

export async function adminCreateCoupon(
  adminPin: string,
  input: AdminCouponInput,
): Promise<Coupon> {
  const { data, error } = await requireSupabase().rpc("admin_create_coupon", {
    p_pin: adminPin,
    p_coupon: input,
  });
  fail(error);
  return data as Coupon;
}

export async function adminToggleCoupon(
  adminPin: string,
  id: string,
  active: boolean,
): Promise<void> {
  const { error } = await requireSupabase().rpc("admin_toggle_coupon", {
    p_pin: adminPin,
    p_id: id,
    p_active: active,
  });
  fail(error);
}

export async function adminDeleteCoupon(adminPin: string, id: string): Promise<void> {
  const { error } = await requireSupabase().rpc("admin_delete_coupon", {
    p_pin: adminPin,
    p_id: id,
  });
  fail(error);
}

export async function adminMarkOrderPaid(
  adminPin: string,
  orderId: string,
): Promise<{ points: number; alreadyPaid: boolean }> {
  const { data, error } = await requireSupabase().rpc("admin_mark_order_paid", {
    p_pin: adminPin,
    p_order_id: orderId,
  });
  fail(error);
  return data as { points: number; alreadyPaid: boolean };
}

export async function adminCancelOrder(adminPin: string, orderId: string): Promise<void> {
  const { error } = await requireSupabase().rpc("admin_cancel_order", {
    p_pin: adminPin,
    p_order_id: orderId,
  });
  fail(error);
}
