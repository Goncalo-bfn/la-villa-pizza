import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { FALLBACK_CRUST } from "../../core/defaults";
import { formatCurrency, getCrustPrice, getProductPrice, toCents } from "../../core/pricing";
import type { CrustOption, MenuProduct, PizzaHalf } from "../../core/types";

export type PizzaConfig =
  | {
      type: "whole";
      product: MenuProduct;
      selectedCrustId: string;
    }
  | {
      type: "half";
      waitingIndex: number;
      firstHalf: PizzaHalf;
      secondProduct: MenuProduct;
      selectedCrustId: string;
    };

interface PizzaConfigDialogProps {
  config: PizzaConfig;
  crusts: CrustOption[];
  onClose: () => void;
  onSelectCrust: (id: string) => void;
  onConfirm: (crust: CrustOption) => void;
}

export function PizzaConfigDialog({
  config,
  crusts,
  onClose,
  onSelectCrust,
  onConfirm,
}: PizzaConfigDialogProps) {
  const list = crusts.length ? crusts : [FALLBACK_CRUST];
  const selectedCrust = list.find((crust) => crust.id === config.selectedCrustId) ?? list[0];
  const basePrice =
    config.type === "whole"
      ? toCents(getProductPrice(config.product) ?? 0)
      : Math.max(
          config.firstHalf.priceCents,
          toCents(getProductPrice(config.secondProduct) ?? 0),
        );
  const crustPrice = toCents(getCrustPrice(list, selectedCrust.id));
  const totalPrice = basePrice + crustPrice;

  return (
    <Modal
      open
      onClose={onClose}
      title={config.type === "whole" ? config.product.name : "Pizza Meio a Meio"}
      eyebrow="Personalizar pizza"
      className="pizza-config-dialog"
    >
      <p className="pizza-config-desc">
        {config.type === "whole"
          ? config.product.description
          : `½ ${config.firstHalf.name} + ½ ${config.secondProduct.name}`}
      </p>

      <div className="pizza-config-section">
        <label htmlFor="modal-crust-select" className="pizza-config-label">
          Borda recheada
        </label>
        <select
          id="modal-crust-select"
          value={selectedCrust.id}
          onChange={(event) => onSelectCrust(event.target.value)}
        >
          {list.map((crust) => (
            <option key={crust.id} value={crust.id}>
              {crust.name}
              {crust.price > 0 ? ` (+${formatCurrency(toCents(crust.price))})` : ""}
            </option>
          ))}
        </select>
      </div>

      <div className="pizza-config-footer">
        <div className="pizza-config-price">
          <span>Valor unitário</span>
          <strong>{formatCurrency(totalPrice)}</strong>
        </div>
        <Button fullWidth onClick={() => onConfirm(selectedCrust)}>
          Adicionar ao pedido · {formatCurrency(totalPrice)}
        </Button>
      </div>
    </Modal>
  );
}
