import type { ReactNode } from "react";
import { CustomerProvider } from "../features/auth/useCustomerSession";
import { CartProvider } from "../features/checkout/useCart";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <CartProvider>
      <CustomerProvider>{children}</CustomerProvider>
    </CartProvider>
  );
}
