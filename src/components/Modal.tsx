import type { ReactNode } from "react";
import { IconButton } from "./IconButton";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  eyebrow?: string;
  children: ReactNode;
  className?: string;
  labelledBy?: string;
}

export function Modal({
  open,
  onClose,
  title,
  eyebrow,
  children,
  className = "",
  labelledBy = "modal-title",
}: ModalProps) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <section
        className={`dialog ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="dialog-heading">
          <div>
            {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
            <h2 id={labelledBy}>{title}</h2>
          </div>
          <IconButton aria-label="Fechar" onClick={onClose}>
            ×
          </IconButton>
        </div>
        {children}
      </section>
    </div>
  );
}
