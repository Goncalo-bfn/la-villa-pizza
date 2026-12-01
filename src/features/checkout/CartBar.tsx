import { formatCurrency } from "../../core/pricing";

interface CartBarProps {
  count: number;
  totalCents: number;
  onClick: () => void;
}

export function CartBar({ count, totalCents, onClick }: CartBarProps) {
  if (count <= 0) return null;

  return (
    <button className="cart-bar" type="button" onClick={onClick}>
      <span>
        Ver pedido · {count} {count === 1 ? "item" : "itens"}
      </span>
      <strong>{formatCurrency(totalCents)}</strong>
    </button>
  );
}
