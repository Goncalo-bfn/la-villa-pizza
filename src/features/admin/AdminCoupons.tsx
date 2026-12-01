import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge } from "../../components/Badge";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import {
  couponDiscountLabel,
  couponStatusLabel,
  isCouponAvailable,
} from "../../core/coupons";
import { formatDateOnly, formatWhatsapp } from "../../core/format";
import { parsePrice } from "../../core/pricing";
import type { Coupon } from "../../core/types";
import { errorMessage } from "../../core/validation";
import {
  adminCreateCoupon,
  adminDeleteCoupon,
  adminListCoupons,
  adminToggleCoupon,
} from "../../data/customerRepository";

export function AdminCoupons({ adminPin }: { adminPin: string }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percent" | "value">("percent");
  const [discountValue, setDiscountValue] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxUses, setMaxUses] = useState("0");
  const [phone, setPhone] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCoupons(await adminListCoupons(adminPin));
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível carregar os cupons."));
    } finally {
      setLoading(false);
    }
  }, [adminPin]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setError("");
    const value = parsePrice(discountValue);
    if (!code.trim()) {
      setError("Informe o código do cupom.");
      return;
    }
    if (value === undefined || value <= 0) {
      setError("Informe um desconto maior que zero.");
      return;
    }

    setSaving(true);
    try {
      await adminCreateCoupon(adminPin, {
        code: code.trim().toUpperCase(),
        phone: phone.trim(),
        discountType,
        discountValue: value,
        expiresAt: expiresAt || null,
        maxUses: Math.max(0, Number(maxUses) || 0),
      });
      setNotice("Cupom criado.");
      setCode("");
      setDiscountValue("");
      setExpiresAt("");
      setMaxUses("0");
      setPhone("");
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível criar o cupom."));
    } finally {
      setSaving(false);
    }
  }

  async function toggle(coupon: Coupon) {
    setError("");
    try {
      await adminToggleCoupon(adminPin, coupon.id, !coupon.active);
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível alterar o cupom."));
    }
  }

  async function remove(coupon: Coupon) {
    if (!window.confirm(`Excluir o cupom ${coupon.code}?`)) return;
    setError("");
    try {
      await adminDeleteCoupon(adminPin, coupon.id);
      await load();
    } catch (cause) {
      setError(errorMessage(cause, "Não foi possível excluir o cupom."));
    }
  }

  return (
    <section className="admin-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Cupons</p>
          <h2>Cupons de desconto</h2>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void load()} disabled={loading}>
          Atualizar
        </Button>
      </div>

      <form className="admin-coupon-form" onSubmit={submit}>
        <div className="admin-coupon-grid">
          <label className="field">
            Código
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              maxLength={24}
              placeholder="Ex.: BEMVINDO10"
              required
            />
          </label>
          <label className="field">
            Tipo de desconto
            <select
              value={discountType}
              onChange={(event) => setDiscountType(event.target.value as "percent" | "value")}
            >
              <option value="percent">Percentual (%)</option>
              <option value="value">Valor fixo (R$)</option>
            </select>
          </label>
          <label className="field">
            Desconto
            <input
              value={discountValue}
              onChange={(event) => setDiscountValue(event.target.value)}
              inputMode="decimal"
              placeholder="10"
              required
            />
          </label>
          <label className="field">
            Validade (opcional)
            <input
              type="date"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
          </label>
          <label className="field">
            Máximo de usos (0 = ilimitado)
            <input
              type="number"
              min="0"
              value={maxUses}
              onChange={(event) => setMaxUses(event.target.value)}
            />
          </label>
          <label className="field">
            WhatsApp vinculado (opcional)
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              placeholder="Só este telefone usa"
            />
          </label>
        </div>
        <Button type="submit" disabled={saving}>
          {saving ? "Salvando…" : "Criar cupom"}
        </Button>
      </form>

      {notice ? <p className="notice notice-success">{notice}</p> : null}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="empty-state">Carregando cupons…</p>
      ) : coupons.length === 0 ? (
        <EmptyState>Nenhum cupom cadastrado.</EmptyState>
      ) : (
        <div className="admin-coupon-list">
          {coupons.map((coupon) => {
            const available = isCouponAvailable(coupon);
            return (
              <article className="admin-order-row" key={coupon.id}>
                <div className="admin-order-row-head">
                  <strong className="coupon-code">{coupon.code}</strong>
                  <Badge className={available ? "is-available" : "is-unavailable"}>
                    {couponStatusLabel(coupon)}
                  </Badge>
                </div>
                <span>
                  {couponDiscountLabel(coupon)} ·{" "}
                  {coupon.expiresAt ? `até ${formatDateOnly(coupon.expiresAt)}` : "sem validade"} ·{" "}
                  {coupon.maxUses > 0
                    ? `${coupon.usedCount}/${coupon.maxUses} usos`
                    : `${coupon.usedCount} usos`}
                  {coupon.phone ? ` · ${formatWhatsapp(coupon.phone)}` : ""}
                </span>
                <div className="admin-order-row-actions">
                  <Button variant="secondary" size="sm" onClick={() => void toggle(coupon)}>
                    {coupon.active ? "Desativar" : "Ativar"}
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => void remove(coupon)}>
                    Excluir
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
