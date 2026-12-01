import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { CustomerData, CustomerSession } from "../../core/types";
import { errorMessage } from "../../core/validation";
import {
  customerLogin,
  customerLogout,
  customerRegister,
  loadCustomerData,
} from "../../data/customerRepository";
import { readStored } from "../../data/storage";

const SESSION_KEY = "cardapio-base.customer-session.v1";

interface CustomerContextValue {
  session: CustomerSession | null;
  data: CustomerData | null;
  loading: boolean;
  error: string;
  isAdmin: boolean;
  login: (phone: string, password: string) => Promise<CustomerSession>;
  register: (name: string, phone: string, password: string) => Promise<CustomerSession>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  clearError: () => void;
}

const CustomerContext = createContext<CustomerContextValue | null>(null);

function readSession(): CustomerSession | null {
  try {
    return readStored<CustomerSession | null>(SESSION_KEY, null);
  } catch {
    return null;
  }
}

export function CustomerProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CustomerSession | null>(readSession);
  const [data, setData] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const persist = useCallback((next: CustomerSession | null) => {
    setSession(next);
    try {
      if (next) {
        window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // O carrinho e a sessão continuam em memória mesmo sem localStorage.
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!session) {
      setData(null);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const next = await loadCustomerData(session.token);
      setData(next);
      setSession((current) =>
        current ? { ...current, customer: next.customer } : current,
      );
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar sua conta."));
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) {
      setData(null);
      return;
    }
    void refresh();
    // Atualiza apenas quando o token muda; o refresh troca o objeto da sessão.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.token]);

  const login = useCallback(
    async (phone: string, password: string) => {
      const next = await customerLogin(phone, password);
      persist(next);
      setData(await loadCustomerData(next.token));
      return next;
    },
    [persist],
  );

  const register = useCallback(
    async (name: string, phone: string, password: string) => {
      const next = await customerRegister(name, phone, password);
      persist(next);
      setData(await loadCustomerData(next.token));
      return next;
    },
    [persist],
  );

  const logout = useCallback(async () => {
    if (session) {
      await customerLogout(session.token).catch(() => {});
    }
    persist(null);
    setData(null);
  }, [persist, session]);

  const value = useMemo<CustomerContextValue>(
    () => ({
      session,
      data,
      loading,
      error,
      isAdmin: data?.customer.role === "admin" || session?.customer.role === "admin",
      login,
      register,
      logout,
      refresh,
      clearError: () => setError(""),
    }),
    [data, error, loading, login, logout, refresh, register, session],
  );

  return <CustomerContext.Provider value={value}>{children}</CustomerContext.Provider>;
}

export function useCustomerSession(): CustomerContextValue {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error("useCustomerSession precisa estar dentro de CustomerProvider.");
  }
  return context;
}
