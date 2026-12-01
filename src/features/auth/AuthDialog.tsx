import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../components/Button";
import { Modal } from "../../components/Modal";
import { errorMessage } from "../../core/validation";
import type { CustomerSession } from "../../core/types";

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
  onLogin: (phone: string, password: string) => Promise<CustomerSession>;
  onRegister: (name: string, phone: string, password: string) => Promise<CustomerSession>;
}

type Mode = "login" | "register";

export function AuthDialog({ open, onClose, onLogin, onRegister }: AuthDialogProps) {
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setFormError("");
    setSubmitting(false);
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setSubmitting(true);
    try {
      if (mode === "register") {
        await onRegister(name, phone, password);
      } else {
        await onLogin(phone, password);
      }
      setPassword("");
      onClose();
    } catch (error) {
      setFormError(errorMessage(error, "Não foi possível entrar."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === "register" ? "Criar conta" : "Entrar"}
      eyebrow="Acesso do cliente"
      className="customer-dialog"
    >
      <div className="auth-tabs" role="tablist" aria-label="Acesso do cliente">
        <button
          type="button"
          className={mode === "login" ? "is-active" : ""}
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => setMode("login")}
        >
          Entrar
        </button>
        <button
          type="button"
          className={mode === "register" ? "is-active" : ""}
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => setMode("register")}
        >
          Criar conta
        </button>
      </div>

      <form className="customer-form" onSubmit={submit}>
        {mode === "register" ? (
          <label className="field">
            Seu nome
            <input
              name="name"
              required
              maxLength={70}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
        ) : null}
        <label className="field">
          WhatsApp
          <input
            name="phone"
            required
            inputMode="tel"
            maxLength={20}
            autoComplete="tel"
            placeholder="(00) 00000-0000"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        </label>
        <label className="field">
          Senha
          <input
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            placeholder="Mínimo de 6 caracteres"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}

        <Button fullWidth type="submit" disabled={submitting}>
          {submitting ? "Aguarde..." : mode === "register" ? "Criar minha conta" : "Entrar"}
        </Button>
        <p className="form-hint">
          {mode === "register"
            ? "Seus pedidos, pontos e cupons ficam vinculados ao seu WhatsApp."
            : "Entre com o WhatsApp e a senha cadastrados."}
        </p>
      </form>
    </Modal>
  );
}
