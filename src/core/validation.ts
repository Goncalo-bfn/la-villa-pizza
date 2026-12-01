import { parsePrice } from "./pricing";
import type { CartItem, CheckoutDetails } from "./types";

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

export function validateCheckout(
  details: CheckoutDetails,
  cart: CartItem[],
  incompletePizza: boolean,
): string | null {
  if (incompletePizza) {
    return "Escolha o segundo sabor da pizza meio a meio antes de continuar.";
  }
  if (!cart.length) return "Adicione pelo menos um produto ao pedido.";
  if (!details.name.trim()) return "Informe seu nome.";
  if (!details.phone.trim()) return "Informe seu telefone.";
  if (details.fulfillment === "entrega" && !details.address.trim()) {
    return "Informe o endereço de entrega.";
  }
  if (!details.paymentMethod) return "Selecione uma forma de pagamento.";
  if (details.paymentMethod === "cartao" && !details.cardType) {
    return "Selecione o tipo de cartão (Débito ou Crédito).";
  }
  if (details.paymentMethod === "dinheiro" && details.needsChange === "sim") {
    if (!details.changeFor.trim()) return "Informe o valor para troco.";
    const change = parsePrice(details.changeFor);
    if (change === undefined || change <= 0) {
      return "Informe um valor válido para troco.";
    }
  }
  return null;
}
