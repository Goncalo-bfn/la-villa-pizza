import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  cartCount,
  cartSubtotalCents,
  hasIncompletePizza,
} from "../../core/cart";
import type { CartItem } from "../../core/types";
import { useStoredState } from "../../data/storage";

const CART_KEY = "cardapio-base.cart.v1";

interface CartContextValue {
  cart: CartItem[];
  setCart: Dispatch<SetStateAction<CartItem[]>>;
  subtotalCents: number;
  count: number;
  incompletePizza: boolean;
  clearCart: () => void;
  storageError: string;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [storageError, setStorageError] = useState("");
  const reportStorageError = useCallback((message: string) => setStorageError(message), []);
  const [cart, setCart] = useStoredState<CartItem[]>(CART_KEY, [], reportStorageError);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      setCart,
      subtotalCents: cartSubtotalCents(cart),
      count: cartCount(cart),
      incompletePizza: hasIncompletePizza(cart),
      clearCart: () => setCart([]),
      storageError,
    }),
    [cart, setCart, storageError],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart precisa estar dentro de CartProvider.");
  }
  return context;
}
