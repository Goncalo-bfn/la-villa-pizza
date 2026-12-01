import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  addFirstHalf,
  addWholeProduct,
  changeItemCrust,
  changeQuantity,
  completeHalfPizza,
  isPizzaProduct,
  removeItem,
  usableCrusts,
} from "../../core/cart";
import { FALLBACK_CRUST } from "../../core/defaults";
import { findDeliveryFee } from "../../core/delivery";
import { formatWhatsapp } from "../../core/format";
import { buildOrderMessage, buildWhatsappUrl } from "../../core/orderMessage";
import { isBeverageCategory, toCents } from "../../core/pricing";
import { WEEKDAY_ORDER } from "../../core/storeHours";
import type {
  CartItem,
  CheckoutDetails,
  CouponValidation,
  CrustOption,
  MenuProduct,
} from "../../core/types";
import { errorMessage, validateCheckout } from "../../core/validation";
import { defaultSettings } from "../../data/catalogRepository";
import {
  ASSETS,
  FALLBACK_HERO_TEXT,
  FALLBACK_RESTAURANT_NAME,
  FALLBACK_WHATSAPP_PHONE,
  WEEKDAY_LABELS,
} from "../../data/config";
import {
  placeCustomerOrder,
  validateCoupon,
} from "../../data/customerRepository";
import { isSupabaseConfigured } from "../../data/supabase";
import { AuthDialog } from "../auth/AuthDialog";
import { CustomerAccountDialog } from "../auth/CustomerAccountDialog";
import { useCustomerSession } from "../auth/useCustomerSession";
import { CartBar } from "../checkout/CartBar";
import { CartDrawer } from "../checkout/CartDrawer";
import { CheckoutDialog } from "../checkout/CheckoutDialog";
import { useCart } from "../checkout/useCart";
import { CategoryNav } from "./CategoryNav";
import { Hero } from "./Hero";
import { PizzaConfigDialog, type PizzaConfig } from "./PizzaConfigDialog";
import { ProductGrid } from "./ProductGrid";
import { useCatalog } from "./useMenu";

function initialDetails(): CheckoutDetails {
  return {
    name: "",
    phone: "",
    fulfillment: "entrega",
    neighborhood: "",
    address: "",
    reference: "",
    paymentMethod: "",
    cardType: "",
    needsChange: "nao",
    changeFor: "",
    note: "",
    couponCode: "",
  };
}

export function MenuPage() {
  const { catalog, loading, loadError, retry } = useCatalog();
  const {
    cart,
    setCart,
    subtotalCents,
    count: cartCount,
    incompletePizza,
    clearCart,
    storageError,
  } = useCart();
  const {
    session,
    data: customerData,
    loading: customerLoading,
    error: customerError,
    login,
    register,
    logout,
    refresh: refreshCustomer,
  } = useCustomerSession();

  const [activeCategory, setActiveCategory] = useState("todos");
  const [configuringPizza, setConfiguringPizza] = useState<PizzaConfig | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [pixCopied, setPixCopied] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidation | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [details, setDetails] = useState<CheckoutDetails>(initialDetails);

  const settings = catalog?.settings ?? defaultSettings();
  const categories = catalog?.categories ?? [];
  const products = catalog?.products ?? [];
  const crusts = catalog?.crusts ?? [];
  const usableCrustList = useMemo(() => usableCrusts(crusts), [crusts]);

  const activeCategories = useMemo(
    () => categories.filter((category) => category.active),
    [categories],
  );
  const activeCategoryIds = useMemo(
    () => new Set(activeCategories.map((category) => category.id)),
    [activeCategories],
  );
  const foodCategories = useMemo(
    () => activeCategories.filter((category) => !isBeverageCategory(category)),
    [activeCategories],
  );
  const beverageCategories = useMemo(
    () => activeCategories.filter((category) => isBeverageCategory(category)),
    [activeCategories],
  );
  const beverageCategoryIds = useMemo(
    () => new Set(beverageCategories.map((category) => category.id)),
    [beverageCategories],
  );

  const foodProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.available &&
          activeCategoryIds.has(product.categoryId) &&
          !beverageCategoryIds.has(product.categoryId) &&
          (activeCategory === "todos" || product.categoryId === activeCategory),
      ),
    [activeCategory, activeCategoryIds, beverageCategoryIds, products],
  );

  const beverageProducts = useMemo(
    () =>
      products.filter(
        (product) =>
          product.available &&
          activeCategoryIds.has(product.categoryId) &&
          beverageCategoryIds.has(product.categoryId),
      ),
    [activeCategoryIds, beverageCategoryIds, products],
  );

  useEffect(() => {
    if (
      activeCategory !== "todos" &&
      !foodCategories.some((item) => item.id === activeCategory)
    ) {
      setActiveCategory("todos");
    }
  }, [activeCategory, foodCategories]);

  useEffect(() => {
    const customer = customerData?.customer ?? session?.customer;
    if (!customer) return;
    setDetails((current) => ({
      ...current,
      name: current.name || customer.name,
      phone: current.phone || formatWhatsapp(customer.whatsapp),
    }));
  }, [customerData?.customer.id, session?.customer.id]);

  useEffect(() => {
    if (
      appliedCoupon &&
      appliedCoupon.code.toUpperCase() !== details.couponCode.trim().toUpperCase()
    ) {
      setAppliedCoupon(null);
    }
  }, [appliedCoupon, details.couponCode]);

  const restaurantName = settings.restaurantName || FALLBACK_RESTAURANT_NAME;
  const whatsappNumber = (settings.whatsappNumber || FALLBACK_WHATSAPP_PHONE).replace(
    /\D/g,
    "",
  );
  const deliveryZone =
    details.fulfillment === "entrega"
      ? findDeliveryFee(details.neighborhood.trim() || details.address.trim())
      : null;
  const unknownDeliveryZone =
    details.fulfillment === "entrega" &&
    details.neighborhood.trim().length > 0 &&
    !deliveryZone;
  const deliveryFeeCents =
    details.fulfillment === "entrega"
      ? deliveryZone
        ? toCents(deliveryZone.taxa)
        : unknownDeliveryZone
          ? 0
          : toCents(settings.deliveryFee)
      : 0;
  const discountCents = appliedCoupon ? toCents(appliedCoupon.discount) : 0;
  const totalCents = Math.max(0, subtotalCents + deliveryFeeCents - discountCents);
  const customerFirstName =
    customerData?.customer.name.split(" ")[0] || session?.customer.name.split(" ")[0] || "";

  function scrollToBeverages() {
    const element = document.getElementById("bebidas");
    if (element) element.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleAddProduct(product: MenuProduct) {
    const isPizza = isPizzaProduct(product, categories);
    if (isPizza && usableCrustList.length > 1) {
      setConfiguringPizza({
        type: "whole",
        product,
        selectedCrustId: "sem",
      });
      return;
    }
    setCart((current) =>
      addWholeProduct(
        current,
        product,
        usableCrustList[0] ?? FALLBACK_CRUST,
        categories,
        crusts,
      ),
    );
  }

  function handleAddHalf(product: MenuProduct) {
    const waitingIndex = cart.findIndex((item) => item.halves?.length === 1);
    if (waitingIndex >= 0) {
      const waitingItem = cart[waitingIndex];
      const firstHalf = waitingItem.halves![0];
      setConfiguringPizza({
        type: "half",
        waitingIndex,
        firstHalf,
        secondProduct: product,
        selectedCrustId: waitingItem.bordaId || "sem",
      });
      return;
    }
    setCart((current) => addFirstHalf(current, product));
  }

  function handleConfirmPizza(crust: CrustOption) {
    const config = configuringPizza;
    if (!config) return;
    setCart((current) =>
      config.type === "whole"
        ? addWholeProduct(current, config.product, crust, categories, crusts)
        : completeHalfPizza(
            current,
            config.waitingIndex,
            config.firstHalf,
            config.secondProduct,
            crust,
            crusts,
          ),
    );
    setConfiguringPizza(null);
  }

  function handleChangeCrust(item: CartItem, crustId: string) {
    setCart((current) => changeItemCrust(current, item.id, crustId, crusts));
  }

  function handleChangeQty(item: CartItem, delta: number) {
    setCart((current) => changeQuantity(current, item.id, delta));
  }

  function handleRemoveItem(item: CartItem) {
    setCart((current) => removeItem(current, item.id));
  }

  function handleClearCart() {
    clearCart();
    setCheckoutError("");
    setConfirmClearOpen(false);
    setCartOpen(false);
    setAppliedCoupon(null);
  }

  async function applyCoupon() {
    const code = details.couponCode.trim();
    if (!code) return;
    setCouponLoading(true);
    setCouponError("");
    try {
      const result = await validateCoupon(code, details.phone, subtotalCents / 100);
      setAppliedCoupon(result);
      setDetails((current) => ({ ...current, couponCode: result.code }));
    } catch (error) {
      setAppliedCoupon(null);
      setCouponError(errorMessage(error, "Não foi possível aplicar o cupom."));
    } finally {
      setCouponLoading(false);
    }
  }

  function clearCoupon() {
    setAppliedCoupon(null);
    setCouponError("");
    setDetails((current) => ({ ...current, couponCode: "" }));
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCheckoutError("");
    const validation = validateCheckout(details, cart, incompletePizza);
    if (validation) {
      setCheckoutError(validation);
      return;
    }
    if (!whatsappNumber) {
      setCheckoutError(
        "O WhatsApp da loja ainda não foi configurado. Ajuste em Configurações no painel admin.",
      );
      return;
    }

    let coupon = appliedCoupon;
    if (details.couponCode.trim() && !coupon) {
      try {
        coupon = await validateCoupon(
          details.couponCode,
          details.phone,
          subtotalCents / 100,
        );
        setAppliedCoupon(coupon);
      } catch (error) {
        setCheckoutError(errorMessage(error, "Cupom inválido."));
        return;
      }
    }

    const discount = coupon ? toCents(coupon.discount) : 0;
    const finalTotal = Math.max(0, subtotalCents + deliveryFeeCents - discount);
    const paymentMethod =
      details.paymentMethod === "pix"
        ? "PIX"
        : details.paymentMethod === "cartao"
          ? `Cartão de ${details.cardType === "credito" ? "Crédito" : "Débito"}`
          : details.paymentMethod === "dinheiro"
            ? "Dinheiro"
            : "";

    const message = buildOrderMessage({
      restaurantName,
      cart,
      subtotalCents,
      deliveryFeeCents,
      discountCents: discount,
      totalCents: finalTotal,
      deliveryZone,
      unknownDeliveryZone,
      details,
      couponCode: coupon?.code,
    });

    if (session) {
      try {
        await placeCustomerOrder(session.token, {
          phone: details.phone,
          items: cart.map((item) => ({
            id: item.productId,
            name: item.name,
            quantity: item.qty,
            size: item.sizeName,
            price: item.unitPriceCents / 100,
          })),
          subtotal: subtotalCents / 100,
          deliveryFee: deliveryFeeCents / 100,
          deliveryType: details.fulfillment === "entrega" ? "Entrega" : "Retirada",
          address:
            details.fulfillment === "entrega"
              ? [details.address, details.neighborhood, details.reference]
                  .filter(Boolean)
                  .join(" · ")
              : "",
          paymentMethod,
          note: details.note,
          couponCode: coupon?.code ?? "",
        });
        await refreshCustomer();
      } catch (error) {
        setCheckoutError(
          errorMessage(
            error,
            "O pedido foi preparado, mas não foi possível registrar na sua conta.",
          ),
        );
      }
    }

    window.open(buildWhatsappUrl(whatsappNumber, message), "_blank", "noopener,noreferrer");
  }

  function copyPix() {
    void navigator.clipboard?.writeText(settings.pixKey || "");
    setPixCopied(true);
    window.setTimeout(() => setPixCopied(false), 2000);
  }

  function openCustomer() {
    if (session) {
      setAccountOpen(true);
    } else {
      setAuthOpen(true);
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <main className="status-screen">
        <section className="status-card">
          <p className="eyebrow">Configuração necessária</p>
          <h1>Supabase não configurado</h1>
          <p>
            Defina <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> nas
            variáveis de ambiente e execute os arquivos de <code>supabase/</code> no
            Supabase.
          </p>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="status-screen">
        <p className="status-text" role="status">
          Carregando cardápio…
        </p>
      </main>
    );
  }

  if (loadError && !catalog) {
    return (
      <main className="status-screen">
        <section className="status-card">
          <p className="eyebrow">Não foi possível carregar</p>
          <h1>Cardápio indisponível</h1>
          <p role="alert">{loadError}</p>
          <button className="button button-primary" type="button" onClick={retry}>
            Tentar novamente
          </button>
        </section>
      </main>
    );
  }

  return (
    <div className="site-shell">
      <header className="site-header">
        <a className="brand" href="/" aria-label={`${restaurantName}, início`}>
          <img src={ASSETS.logo} alt="" />
          <span>
            <strong>{restaurantName}</strong>
            <small>Entrega e retirada</small>
          </span>
        </a>
        <div className="top-actions">
          <button
            className={session ? "text-button customer-button is-logged" : "text-button customer-button"}
            type="button"
            onClick={openCustomer}
            aria-label={session ? `Abrir conta de ${customerFirstName}` : "Entrar ou criar conta"}
          >
            {session ? customerFirstName || "Conta" : "Entrar"}
          </button>
          <button className="header-cart-link" type="button" onClick={() => setCartOpen(true)}>
            <svg
              className="header-cart-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M16 10a4 4 0 0 1-8 0" />
              <path d="M3.103 6.034h17.794" />
              <path d="M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z" />
            </svg>
            <span className="header-cart-label">Meu pedido</span>
            <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>

      {storageError ? (
        <p className="storage-warning" role="alert">
          {storageError}
        </p>
      ) : null}

      <Hero
        title={restaurantName}
        tagline={FALLBACK_HERO_TEXT}
        horarios={settings.horarios}
      />

      <main>
        <section className="menu-section" id="cardapio">
          <div className="menu-heading">
            <div>
              <h2>Cardápio</h2>
              <p>Pizzas e bebidas · Pedido pelo WhatsApp</p>
            </div>
            <span className="flag-bar" aria-hidden="true" />
          </div>

          <CategoryNav
            activeCategory={activeCategory}
            foodCategories={foodCategories}
            beverageCategories={beverageCategories}
            hasBeverages={beverageProducts.length > 0}
            onSelect={setActiveCategory}
            onBeverageClick={scrollToBeverages}
          />

          {foodProducts.length === 0 ? (
            <p className="empty-menu">
              Nenhum produto disponível nesta categoria no momento.
            </p>
          ) : (
            <ProductGrid
              products={foodProducts}
              categories={categories}
              onAdd={handleAddProduct}
              onAddHalf={handleAddHalf}
            />
          )}

          {beverageProducts.length > 0 ? (
            <section className="beverages-section" id="bebidas" aria-labelledby="beverages-heading">
              <div className="beverages-divider">
                <h3 id="beverages-heading" className="beverages-title">
                  Bebidas
                </h3>
              </div>
              <ProductGrid
                products={beverageProducts}
                categories={categories}
                beverage
                onAdd={handleAddProduct}
                onAddHalf={handleAddHalf}
              />
            </section>
          ) : null}
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <a className="footer-brand" href="/" aria-label={`${restaurantName}, início`}>
            <img src={ASSETS.logo} alt="" loading="lazy" />
            <span>
              <strong>{restaurantName}</strong>
              <small>{FALLBACK_HERO_TEXT}</small>
            </span>
          </a>

          <div className="footer-info">
            <h3 className="footer-block-title">Endereço</h3>
            <address className="footer-address">{settings.endereco}</address>
            <p className="footer-observation">
              Somente retirada e entrega (sem consumo no local).
            </p>
          </div>

          <div className="footer-hours">
            <h3 className="footer-block-title">Horários</h3>
            <dl>
              {WEEKDAY_ORDER.map((day) => (
                <div key={day}>
                  <dt>{WEEKDAY_LABELS[day]}</dt>
                  <dd className={settings.horarios[day] === "Fechado" ? "closed" : undefined}>
                    {settings.horarios[day]}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {whatsappNumber ? (
            <a
              className="footer-note"
              href={`https://wa.me/${whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.48-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.39 9.39 0 0 1-1.44-5.01c0-5.19 4.23-9.42 9.43-9.42 2.52 0 4.88.98 6.66 2.76a9.36 9.36 0 0 1 2.76 6.67c0 5.2-4.23 9.42-9.42 9.42m8.02-17.44A11.27 11.27 0 0 0 12.05.75C5.8.75.7 5.84.7 12.1c0 2 .52 3.95 1.52 5.67L.6 23.25l5.6-1.47a11.33 11.33 0 0 0 5.85 1.49c6.25 0 11.34-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.02" />
              </svg>
              WhatsApp {formatWhatsapp(whatsappNumber)}
            </a>
          ) : (
            <span className="footer-note">WhatsApp</span>
          )}
        </div>
        <div className="footer-flag" aria-hidden="true" />
      </footer>

      <CartBar count={cartCount} totalCents={totalCents} onClick={() => setCartOpen(true)} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        products={products}
        categories={categories}
        crusts={crusts}
        subtotalCents={subtotalCents}
        deliveryFeeCents={deliveryFeeCents}
        discountCents={discountCents}
        totalCents={totalCents}
        deliveryZone={deliveryZone}
        unknownDeliveryZone={unknownDeliveryZone}
        incompletePizza={incompletePizza}
        onChangeQty={handleChangeQty}
        onRemove={handleRemoveItem}
        onChangeCrust={handleChangeCrust}
        onCheckout={() => {
          setCheckoutError("");
          setCheckoutOpen(true);
        }}
        onRequestClear={() => setConfirmClearOpen(true)}
      />

      <CheckoutDialog
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        details={details}
        onDetailsChange={setDetails}
        subtotalCents={subtotalCents}
        deliveryFeeCents={deliveryFeeCents}
        discountCents={discountCents}
        totalCents={totalCents}
        deliveryZone={deliveryZone}
        unknownDeliveryZone={unknownDeliveryZone}
        checkoutError={checkoutError}
        onSubmit={submitOrder}
        settings={settings}
        pixCopied={pixCopied}
        onCopyPix={copyPix}
        appliedCoupon={appliedCoupon}
        couponLoading={couponLoading}
        couponError={couponError}
        onApplyCoupon={() => void applyCoupon()}
        onClearCoupon={clearCoupon}
      />

      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onLogin={login}
        onRegister={register}
      />

      <CustomerAccountDialog
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        data={customerData}
        loading={customerLoading}
        error={customerError}
        onLogout={logout}
        onRefresh={refreshCustomer}
      />

      {configuringPizza ? (
        <PizzaConfigDialog
          config={configuringPizza}
          crusts={usableCrustList}
          onClose={() => setConfiguringPizza(null)}
          onSelectCrust={(id) =>
            setConfiguringPizza((current) =>
              current ? { ...current, selectedCrustId: id } : current,
            )
          }
          onConfirm={handleConfirmPizza}
        />
      ) : null}

      <ConfirmClearDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleClearCart}
      />
    </div>
  );
}

function ConfirmClearDialog({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop confirm-modal-backdrop" onMouseDown={onClose}>
      <section
        className="confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-clear-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="dialog-heading">
          <div>
            <p className="eyebrow">Atenção</p>
            <h2 id="confirm-clear-title">Limpar carrinho</h2>
          </div>
          <button className="icon-button" type="button" aria-label="Fechar" onClick={onClose}>
            ×
          </button>
        </div>
        <p className="confirm-message">Tem certeza que deseja limpar o carrinho?</p>
        <div className="confirm-actions">
          <button className="button button-secondary" type="button" onClick={onClose}>
            Cancelar
          </button>
          <button className="button button-danger" type="button" onClick={onConfirm}>
            Limpar Carrinho
          </button>
        </div>
      </section>
    </div>
  );
}


