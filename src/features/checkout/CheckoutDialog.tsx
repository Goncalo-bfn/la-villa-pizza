import type { FormEvent } from "react";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { formatCurrency, toCents } from "../../core/pricing";
import type {
  CheckoutDetails,
  CouponValidation,
  DeliveryZone,
  StoreSettings,
} from "../../core/types";

interface CheckoutDialogProps {
  open: boolean;
  onClose: () => void;
  details: CheckoutDetails;
  onDetailsChange: (next: CheckoutDetails) => void;
  subtotalCents: number;
  deliveryFeeCents: number;
  discountCents: number;
  totalCents: number;
  deliveryZone: DeliveryZone | null;
  unknownDeliveryZone: boolean;
  checkoutError: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  settings: StoreSettings;
  pixCopied: boolean;
  onCopyPix: () => void;
  appliedCoupon: CouponValidation | null;
  couponLoading: boolean;
  couponError: string;
  onApplyCoupon: () => void;
  onClearCoupon: () => void;
}

export function CheckoutDialog({
  open,
  onClose,
  details,
  onDetailsChange,
  subtotalCents,
  deliveryFeeCents,
  discountCents,
  totalCents,
  deliveryZone,
  unknownDeliveryZone,
  checkoutError,
  onSubmit,
  settings,
  pixCopied,
  onCopyPix,
  appliedCoupon,
  couponLoading,
  couponError,
  onApplyCoupon,
  onClearCoupon,
}: CheckoutDialogProps) {
  const update = (patch: Partial<CheckoutDetails>) =>
    onDetailsChange({ ...details, ...patch });

  const deliveryZoneClass = deliveryZone
    ? "delivery-zone-card"
    : unknownDeliveryZone
      ? "delivery-zone-card delivery-zone-card-unknown"
      : "delivery-zone-card delivery-zone-card-muted";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Finalizar Pedido"
      className="checkout-dialog"
    >
      <form className="checkout-form" onSubmit={onSubmit}>
        <label>
          Seu nome
          <input
            autoComplete="name"
            value={details.name}
            onChange={(event) => update({ name: event.target.value })}
            required
          />
        </label>
        <label>
          Telefone
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={details.phone}
            onChange={(event) => update({ phone: event.target.value })}
            required
          />
        </label>

        <fieldset>
          <legend>Como prefere receber?</legend>
          <label className="radio-row">
            <input
              type="radio"
              name="fulfillment"
              value="entrega"
              checked={details.fulfillment === "entrega"}
              onChange={() => update({ fulfillment: "entrega" })}
            />
            Entrega
          </label>
          <label className="radio-row">
            <input
              type="radio"
              name="fulfillment"
              value="retirada"
              checked={details.fulfillment === "retirada"}
              onChange={() => update({ fulfillment: "retirada" })}
            />
            Retirada no local
          </label>
        </fieldset>

        {details.fulfillment === "entrega" ? (
          <>
            <label>
              Bairro
              <input
                autoComplete="address-level3"
                value={details.neighborhood}
                onChange={(event) => update({ neighborhood: event.target.value })}
                placeholder="Ex.: Vila Flamengo"
              />
            </label>
            <label>
              Endereço de entrega
              <input
                autoComplete="street-address"
                value={details.address}
                onChange={(event) => update({ address: event.target.value })}
                required
              />
            </label>
            <label>
              Ponto de referência (opcional)
              <input
                value={details.reference}
                onChange={(event) => update({ reference: event.target.value })}
              />
            </label>
            <div className={deliveryZoneClass}>
              {deliveryZone ? (
                <p>
                  Bairro identificado: <strong>{deliveryZone.bairro}</strong> — Taxa:{" "}
                  <strong>{formatCurrency(toCents(deliveryZone.taxa))}</strong>
                </p>
              ) : unknownDeliveryZone ? (
                <>
                  <p>Consulte a loja para disponibilidade e taxa de entrega da sua região.</p>
                  <p>
                    Taxa de entrega: <strong>a confirmar</strong>
                  </p>
                </>
              ) : (
                <p>
                  Bairro não identificado — aplicando a taxa padrão de{" "}
                  <strong>{formatCurrency(toCents(settings.deliveryFee))}</strong>.
                </p>
              )}
            </div>
          </>
        ) : null}

        <fieldset>
          <legend>Forma de pagamento</legend>
          <label className="radio-row">
            <input
              type="radio"
              name="paymentMethod"
              value="pix"
              checked={details.paymentMethod === "pix"}
              onChange={() => update({ paymentMethod: "pix", cardType: "" })}
            />
            PIX
          </label>
          <label className="radio-row">
            <input
              type="radio"
              name="paymentMethod"
              value="cartao"
              checked={details.paymentMethod === "cartao"}
              onChange={() => update({ paymentMethod: "cartao" })}
            />
            Cartão
          </label>
          <label className="radio-row">
            <input
              type="radio"
              name="paymentMethod"
              value="dinheiro"
              checked={details.paymentMethod === "dinheiro"}
              onChange={() => update({ paymentMethod: "dinheiro", cardType: "" })}
            />
            Dinheiro
          </label>
        </fieldset>

        {details.paymentMethod === "pix" && settings.pixKey ? (
          <div className="pix-info-card">
            <span className="pix-info-label">Chave PIX da loja</span>
            <div className="pix-key-display">
              <code>{settings.pixKey}</code>
              <Button variant="secondary" size="sm" onClick={onCopyPix}>
                {pixCopied ? "Copiado!" : "Copiar"}
              </Button>
            </div>
          </div>
        ) : null}

        {details.paymentMethod === "cartao" ? (
          <fieldset className="sub-fieldset">
            <legend>Tipo de cartão</legend>
            <label className="radio-row">
              <input
                type="radio"
                name="cardType"
                value="debito"
                checked={details.cardType === "debito"}
                onChange={() => update({ cardType: "debito" })}
              />
              Débito
            </label>
            <label className="radio-row">
              <input
                type="radio"
                name="cardType"
                value="credito"
                checked={details.cardType === "credito"}
                onChange={() => update({ cardType: "credito" })}
              />
              Crédito
            </label>
          </fieldset>
        ) : null}

        {details.paymentMethod === "dinheiro" ? (
          <fieldset className="sub-fieldset">
            <legend>Precisa de troco?</legend>
            <label className="radio-row">
              <input
                type="radio"
                name="needsChange"
                value="nao"
                checked={details.needsChange === "nao"}
                onChange={() => update({ needsChange: "nao", changeFor: "" })}
              />
              Não
            </label>
            <label className="radio-row">
              <input
                type="radio"
                name="needsChange"
                value="sim"
                checked={details.needsChange === "sim"}
                onChange={() => update({ needsChange: "sim" })}
              />
              Sim
            </label>
            {details.needsChange === "sim" ? (
              <label className="sub-label">
                Valor para troco
                <input
                  inputMode="decimal"
                  placeholder="Ex.: 100"
                  value={details.changeFor}
                  onChange={(event) => update({ changeFor: event.target.value })}
                />
              </label>
            ) : null}
          </fieldset>
        ) : null}

        <label>
          Observação (opcional)
          <textarea
            rows={2}
            maxLength={180}
            value={details.note}
            onChange={(event) => update({ note: event.target.value })}
            placeholder="Ex.: sem cebola, ponto da carne..."
          />
        </label>

        <fieldset className="sub-fieldset">
          <legend>Cupom de desconto</legend>
          <div className="coupon-input-row">
            <input
              value={details.couponCode}
              onChange={(event) => update({ couponCode: event.target.value.toUpperCase() })}
              placeholder="Digite o código"
              maxLength={24}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={onApplyCoupon}
              disabled={couponLoading || !details.couponCode.trim()}
            >
              {couponLoading ? "Validando..." : "Aplicar"}
            </Button>
          </div>
          {appliedCoupon ? (
            <div className="coupon-applied">
              <span>
                Cupom <strong>{appliedCoupon.code}</strong> aplicado:{" "}
                <strong>- {formatCurrency(discountCents)}</strong>
              </span>
              <Button variant="ghost" size="sm" onClick={onClearCoupon}>
                Remover
              </Button>
            </div>
          ) : null}
          {couponError ? (
            <p className="form-error" role="alert">
              {couponError}
            </p>
          ) : null}
        </fieldset>

        {checkoutError ? (
          <p className="form-error" role="alert">
            {checkoutError}
          </p>
        ) : null}

        <div className="totals checkout-totals">
          <div>
            <span>Subtotal</span>
            <strong>{formatCurrency(subtotalCents)}</strong>
          </div>
          {deliveryFeeCents > 0 || unknownDeliveryZone ? (
            <div>
              <span>Entrega</span>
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
            <span>{unknownDeliveryZone ? "Total sem taxa de entrega" : "Total do pedido"}</span>
            <strong>{formatCurrency(totalCents)}</strong>
          </div>
        </div>

        <Button fullWidth type="submit">
          Finalizar Pedido
        </Button>
        <p className="checkout-note">
          O pedido será enviado para confirmação pela loja no WhatsApp.
        </p>
      </form>
    </Modal>
  );
}
