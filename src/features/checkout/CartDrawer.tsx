import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { isPizzaItem, usableCrusts } from "../../core/cart";
import { formatCurrency, toCents } from "../../core/pricing";
import type {
  CartItem,
  Category,
  CrustOption,
  DeliveryZone,
  MenuProduct,
} from "../../core/types";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  products: MenuProduct[];
  categories: Category[];
  crusts: CrustOption[];
  subtotalCents: number;
  deliveryFeeCents: number;
  discountCents: number;
  totalCents: number;
  deliveryZone: DeliveryZone | null;
  unknownDeliveryZone: boolean;
  incompletePizza: boolean;
  onChangeQty: (item: CartItem, delta: number) => void;
  onRemove: (item: CartItem) => void;
  onChangeCrust: (item: CartItem, crustId: string) => void;
  onCheckout: () => void;
  onRequestClear: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  products,
  categories,
  crusts,
  subtotalCents,
  deliveryFeeCents,
  discountCents,
  totalCents,
  deliveryZone,
  unknownDeliveryZone,
  incompletePizza,
  onChangeQty,
  onRemove,
  onChangeCrust,
  onCheckout,
  onRequestClear,
}: CartDrawerProps) {
  const crustList = usableCrusts(crusts);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Carrinho"
      className="cart-dialog"
    >
      {cart.length === 0 ? (
        <p className="empty-state">Seu carrinho está vazio.</p>
      ) : (
        <>
          <div className="cart-items">
            {cart.map((item) => (
              <article className="cart-item" key={item.id}>
                <div className="cart-item-details">
                  <strong>{item.name}</strong>
                  {item.halves?.length === 1 ? (
                    <span className="missing-half">Falta escolher a segunda metade</span>
                  ) : null}
                  {item.halves?.length === 2 ? (
                    <span>
                      ½ {item.halves[0].name} + ½ {item.halves[1].name}
                    </span>
                  ) : null}
                  {isPizzaItem(item, products, categories) &&
                  item.halves?.length !== 1 &&
                  crustList.length > 1 ? (
                    <div className="cart-item-crust">
                      <label htmlFor={`cart-crust-${item.id}`}>Borda:</label>
                      <select
                        id={`cart-crust-${item.id}`}
                        value={item.bordaId}
                        onChange={(event) => onChangeCrust(item, event.target.value)}
                      >
                        {crustList.map((crust) => (
                          <option key={crust.id} value={crust.id}>
                            {crust.name}
                            {crust.price > 0
                              ? ` (+${formatCurrency(toCents(crust.price))})`
                              : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : item.bordaId !== "sem" ? (
                    <span>Borda: {item.bordaName}</span>
                  ) : null}
                  <span>{formatCurrency(item.unitPriceCents)} cada</span>
                </div>
                <div className="cart-item-actions">
                  <div className="quantity-control">
                    <button
                      type="button"
                      aria-label={`Diminuir ${item.name}`}
                      onClick={() => onChangeQty(item, -1)}
                    >
                      −
                    </button>
                    <span>{item.qty}</span>
                    <button
                      type="button"
                      aria-label={`Aumentar ${item.name}`}
                      disabled={item.halves?.length === 1}
                      onClick={() => onChangeQty(item, 1)}
                    >
                      +
                    </button>
                  </div>
                  <Button variant="ghost" onClick={() => onRemove(item)}>
                    Remover
                  </Button>
                </div>
              </article>
            ))}
          </div>

          {incompletePizza ? (
            <p className="cart-warning" role="alert">
              Escolha o segundo sabor da pizza meio a meio para continuar.
            </p>
          ) : null}

          <div className="totals">
            <div>
              <span>Subtotal</span>
              <strong>{formatCurrency(subtotalCents)}</strong>
            </div>
            {deliveryFeeCents > 0 || unknownDeliveryZone ? (
              <div>
                <span>
                  {deliveryZone
                    ? `Taxa de entrega · ${deliveryZone.bairro}`
                    : "Taxa de entrega"}
                </span>
                <strong>
                  {unknownDeliveryZone ? "A confirmar" : formatCurrency(deliveryFeeCents)}
                </strong>
              </div>
            ) : null}
            {discountCents > 0 ? (
              <div>
                <span>Desconto</span>
                <strong>- {formatCurrency(discountCents)}</strong>
              </div>
            ) : null}
            <div className="grand-total">
              <span>Total</span>
              <strong>{formatCurrency(totalCents)}</strong>
            </div>
          </div>

          <Button
            fullWidth
            disabled={incompletePizza || cart.length === 0}
            onClick={onCheckout}
          >
            Continuar para o pedido
          </Button>
          <button className="clear-cart-button" type="button" onClick={onRequestClear}>
            Limpar carrinho
          </button>
        </>
      )}
    </Modal>
  );
}
