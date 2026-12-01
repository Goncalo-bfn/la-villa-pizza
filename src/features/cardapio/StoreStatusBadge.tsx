import { useEffect, useState } from "react";
import { getNextOpening, isStoreOpen } from "../../core/storeHours";
import type { StoreHours } from "../../core/types";
import { WEEKDAY_SHORT_LABELS } from "../../data/config";

export function StoreStatusBadge({ horarios }: { horarios: StoreHours }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const open = isStoreOpen(now, horarios);
  const nextOpening = open ? null : getNextOpening(now, horarios);

  return (
    <>
      <span className={open ? "hero-badge" : "hero-badge hero-badge-closed"}>
        <span
          className={open ? "status-dot" : "status-dot status-dot-closed"}
          aria-hidden="true"
        />
        {open ? "Aberto para pedidos" : "Fechado agora"}
      </span>
      {!open && nextOpening && (
        <p className="hero-status-note">
          Abre {WEEKDAY_SHORT_LABELS[nextOpening.day]} às {nextOpening.time}
        </p>
      )}
    </>
  );
}
