import { formatCurrency, parsePrice, toCents } from "./pricing";
import type { CartItem, CheckoutDetails, DeliveryZone } from "./types";

export function buildPaymentLines(details: CheckoutDetails): string[] {
  if (details.paymentMethod === "pix") {
    return ["Pagamento: PIX"];
  }
  if (details.paymentMethod === "cartao") {
    return [
      `Pagamento: Cartão de ${details.cardType === "credito" ? "Crédito" : "Débito"}`,
    ];
  }
  if (details.paymentMethod === "dinheiro") {
    const lines = ["Pagamento: Dinheiro"];
    if (details.needsChange === "sim") {
      const change = parsePrice(details.changeFor);
      const formatted =
        change !== undefined ? formatCurrency(toCents(change)) : details.changeFor.trim();
      lines.push(`Troco para: ${formatted}`);
    } else {
      lines.push("Sem necessidade de troco");
    }
    return lines;
  }
  return [];
}

export interface OrderMessageInput {
  restaurantName: string;
  cart: CartItem[];
  subtotalCents: number;
  deliveryFeeCents: number;
  discountCents: number;
  totalCents: number;
  deliveryZone: DeliveryZone | null;
  unknownDeliveryZone: boolean;
  details: CheckoutDetails;
  couponCode?: string;
}

export function buildOrderMessage(input: OrderMessageInput): string {
  const {
    restaurantName,
    cart,
    subtotalCents,
    deliveryFeeCents,
    discountCents,
    totalCents,
    deliveryZone,
    unknownDeliveryZone,
    details,
    couponCode,
  } = input;

  const lines = [
    `*Pedido — ${restaurantName}*`,
    "",
    ...cart.flatMap((item) => {
      const flavors =
        item.halves?.length === 2
          ? `\n   ½ ${item.halves[0].name}\n   ½ ${item.halves[1].name}`
          : item.halves?.length === 1
            ? `\n   ½ ${item.halves[0].name} (falta escolher a outra metade)`
            : [];
      return [
        `• ${item.qty}x ${item.name}${flavors}`,
        ...(item.bordaId !== "sem" ? [`   Borda: ${item.bordaName}`] : []),
        `   ${formatCurrency(item.unitPriceCents * item.qty)}`,
      ];
    }),
    "",
    `Subtotal: ${formatCurrency(subtotalCents)}`,
    ...(details.fulfillment === "entrega"
      ? unknownDeliveryZone
        ? ["Taxa de entrega: a confirmar (bairro não cadastrado)"]
        : deliveryFeeCents > 0
          ? [
              `Taxa de entrega${deliveryZone ? ` (${deliveryZone.bairro})` : " (taxa padrão)"}: ${formatCurrency(deliveryFeeCents)}`,
            ]
          : []
      : []),
    ...(discountCents > 0
      ? [`Desconto${couponCode ? ` (${couponCode})` : ""}: -${formatCurrency(discountCents)}`]
      : []),
    `*Total${unknownDeliveryZone ? " (sem taxa de entrega)" : ""}: ${formatCurrency(totalCents)}*`,
    "",
    `*Cliente:* ${details.name.trim()}`,
    `*Telefone:* ${details.phone.trim()}`,
    ...(details.fulfillment === "entrega"
      ? [
          ...(deliveryZone
            ? [`*Bairro:* ${deliveryZone.bairro}`]
            : details.neighborhood.trim()
              ? [`*Bairro:* ${details.neighborhood.trim()}`]
              : []),
          `*Entrega:* ${details.address.trim()}`,
          ...(details.reference.trim()
            ? [`*Referência:* ${details.reference.trim()}`]
            : []),
        ]
      : ["*Retirada no local*"]),
    ...(details.note.trim() ? ["", `*Observação:* ${details.note.trim()}`] : []),
    "",
    ...buildPaymentLines(details),
  ];

  return lines.join("\n");
}

export function buildWhatsappUrl(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
