import { useState } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Modal } from "../../components/Modal";
import {
  couponDiscountLabel,
  couponStatusLabel,
  isCouponAvailable,
} from "../../core/coupons";
import {
  formatDateOnly,
  formatDateTime,
  formatWhatsapp,
  orderStatusLabel,
} from "../../core/format";
import { formatCurrency } from "../../core/pricing";
import type { CustomerData } from "../../core/types";

type Tab = "orders" | "points" | "coupons";

interface CustomerAccountDialogProps {
  open: boolean;
  onClose: () => void;
  data: CustomerData | null;
  loading: boolean;
  error: string;
  onLogout: () => Promise<void>;
  onRefresh: () => Promise<void>;
}

const TABS: { id: Tab; label: string }[] = [
  { id: "orders", label: "Pedidos" },
  { id: "points", label: "Pontos" },
  { id: "coupons", label: "Cupons" },
];

export function CustomerAccountDialog({
  open,
  onClose,
  data,
  loading,
  error,
  onLogout,
  onRefresh,
}: CustomerAccountDialogProps) {
  const [tab, setTab] = useState<Tab>("orders");

  async function logout() {
    await onLogout();
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={data?.customer.name.split(" ")[0] || "Minha conta"}
      eyebrow="Minha conta"
      className="customer-dialog"
    >
      {loading && !data ? (
        <p className="empty-state">Carregando sua conta…</p>
      ) : error && !data ? (
        <div className="customer-empty">
          <p role="alert">{error}</p>
          <Button variant="secondary" onClick={() => void onRefresh()}>
            Tentar novamente
          </Button>
        </div>
      ) : data ? (
        <div className="customer-area">
          <div className="customer-hero">
            <div>
              <strong>{data.customer.name}</strong>
              <span>{formatWhatsapp(data.customer.whatsapp)}</span>
            </div>
            <div className="admin-tab-actions">
              <Button variant="secondary" size="sm" onClick={() => void onRefresh()}>
                Atualizar
              </Button>
              <Button variant="ghost" size="sm" onClick={() => void logout()}>
                Sair
              </Button>
            </div>
          </div>

          <div className="customer-tabs" role="tablist" aria-label="Área do cliente">
            {TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? "is-active" : ""}
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="customer-panel">
            {tab === "orders" ? <OrdersPanel data={data} /> : null}
            {tab === "points" ? <PointsPanel data={data} /> : null}
            {tab === "coupons" ? <CouponsPanel data={data} /> : null}
          </div>
        </div>
      ) : (
        <p className="empty-state">Entre na sua conta para ver seus pedidos.</p>
      )}
    </Modal>
  );
}

function OrdersPanel({ data }: { data: CustomerData }) {
  if (!data.orders.length) {
    return <EmptyState>Você ainda não tem pedidos registrados.</EmptyState>;
  }

  return (
    <div className="customer-list">
      {data.orders.map((order) => (
        <article className="customer-card" key={order.id}>
          <div className="customer-card-head">
            <strong>{order.orderCode || "Pedido"}</strong>
            <Badge className={`is-${order.status}`}>{orderStatusLabel(order.status)}</Badge>
          </div>
          <span className="form-hint">
            {formatDateTime(order.createdAt)} · {order.deliveryType} · {order.paymentMethod}
          </span>
          <div className="customer-order-items">
            {order.items.length
              ? order.items.map((item, index) => (
                  <span key={`${order.id}-${index}`}>
                    {item.quantity}x {item.name}
                    {item.size ? ` (${item.size})` : ""}
                    <br />
                  </span>
                ))
              : "Sem itens"}
          </div>
          {order.couponCode ? (
            <span className="form-hint">
              Cupom {order.couponCode} · desconto de {formatCurrency(Math.round(order.discount * 100))}
            </span>
          ) : null}
          <div className="customer-card-foot">
            <span className="form-hint">
              {order.status === "paid"
                ? "Pago"
                : order.status === "canceled"
                  ? "Cancelado"
                  : "Pagamento a confirmar"}
            </span>
            <strong>{formatCurrency(Math.round(order.total * 100))}</strong>
          </div>
        </article>
      ))}
    </div>
  );
}

function PointsPanel({ data }: { data: CustomerData }) {
  return (
    <>
      <div className="points-hero">
        <span>Saldo de pontos</span>
        <strong>{data.points_balance}</strong>
        <p className="form-hint">Você ganha 1 ponto por R$ 1 em pedidos pagos.</p>
      </div>
      {data.points.length ? (
        <div className="customer-list">
          {data.points.map((entry) => (
            <div className="customer-card" key={entry.id}>
              <div className="customer-card-head">
                <strong>+{Number(entry.points)} pontos</strong>
                <span className="form-hint">{formatDateTime(entry.createdAt)}</span>
              </div>
              <span className="form-hint">{entry.reason || "Pedido pago"}</span>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState>
          Nenhum ponto creditado ainda. Os pontos entram quando um pedido é marcado como pago.
        </EmptyState>
      )}
    </>
  );
}

function CouponsPanel({ data }: { data: CustomerData }) {
  if (!data.coupons.length) {
    return <EmptyState>Nenhum cupom disponível para o seu WhatsApp.</EmptyState>;
  }

  return (
    <div className="customer-list">
      {data.coupons.map((coupon) => {
        const available = isCouponAvailable(coupon);
        return (
          <article
            className={available ? "customer-card coupon-card" : "customer-card coupon-card is-unavailable"}
            key={coupon.id}
          >
            <div className="customer-card-head">
              <strong className="coupon-code">{coupon.code}</strong>
              <Badge className={available ? "is-available" : "is-unavailable"}>
                {couponStatusLabel(coupon)}
              </Badge>
            </div>
            <span>{couponDiscountLabel(coupon)}</span>
            <span className="form-hint">
              {coupon.expiresAt
                ? `Válido até ${formatDateOnly(coupon.expiresAt)}`
                : "Sem validade"}
              {" · "}
              {coupon.maxUses > 0
                ? `${coupon.usedCount}/${coupon.maxUses} usos`
                : "Usos ilimitados"}
              {coupon.phone ? " · Exclusivo do seu WhatsApp" : ""}
            </span>
          </article>
        );
      })}
    </div>
  );
}
