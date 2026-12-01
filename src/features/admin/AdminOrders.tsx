import { useCallback, useEffect, useState } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { formatDateTime, formatWhatsapp, orderStatusLabel } from "../../core/format";
import { formatCurrency } from "../../core/pricing";
import type { CustomerOrder } from "../../core/types";
import { errorMessage } from "../../core/validation";
import {
  adminCancelOrder,
  adminListOrders,
  adminMarkOrderPaid,
} from "../../data/customerRepository";

export function AdminOrders({ adminPin }: { adminPin: string }) {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setOrders(await adminListOrders(adminPin));
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar os pedidos."));
    } finally {
      setLoading(false);
    }
  }, [adminPin]);

  useEffect(() => {
    void load();
  }, [load]);

  async function markPaid(order: CustomerOrder) {
    setNotice("");
    try {
      const result = await adminMarkOrderPaid(adminPin, order.id);
      setNotice(
        result.alreadyPaid
          ? "Este pedido já estava pago."
          : `Pedido pago. ${result.points} ponto(s) creditado(s).`,
      );
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível marcar o pedido como pago."));
    }
  }

  async function cancel(order: CustomerOrder) {
    if (!window.confirm(`Cancelar o pedido ${order.orderCode}?`)) return;
    setNotice("");
    try {
      await adminCancelOrder(adminPin, order.id);
      setNotice("Pedido cancelado.");
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível cancelar o pedido."));
    }
  }

  return (
    <section className="admin-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Pedidos</p>
          <h2>Pedidos de clientes</h2>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
          Atualizar
        </Button>
      </div>

      <p className="settings-note">
        Marque um pedido como pago para creditar os pontos de fidelidade.
      </p>

      {notice ? <p className="notice notice-success">{notice}</p> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="empty-state">Carregando pedidos…</p>
      ) : orders.length === 0 ? (
        <EmptyState>Nenhum pedido registrado.</EmptyState>
      ) : (
        <div className="customer-list">
          {orders.map((order) => (
            <article className="admin-order-row" key={order.id}>
              <div className="admin-order-row-head">
                <strong>{order.orderCode || "Pedido"}</strong>
                <Badge className={`is-${order.status}`}>{orderStatusLabel(order.status)}</Badge>
              </div>
              <span>
                {order.customerName} · {formatWhatsapp(order.phone)} ·{" "}
                <strong>{formatCurrency(Math.round(order.total * 100))}</strong>
              </span>
              <span className="form-hint">
                {formatDateTime(order.createdAt)} · {order.deliveryType} ·{" "}
                {order.paymentMethod}
                {order.couponCode ? ` · cupom ${order.couponCode}` : ""}
              </span>
              {order.status === "pending" ? (
                <div className="admin-order-row-actions">
                  <Button size="sm" onClick={() => void markPaid(order)}>
                    Marcar pago
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => void cancel(order)}>
                    Cancelar
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
