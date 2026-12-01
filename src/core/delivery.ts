import { toCents } from "./pricing";
import type { DeliveryZone, Fulfillment } from "./types";

/**
 * Fonte da verdade das taxas de entrega por bairro de São José de Ribamar.
 */
export const DELIVERY_ZONES: DeliveryZone[] = [
  { bairro: "Vila Flamengo", taxa: 5 },
  { bairro: "Recanto dos Signos", taxa: 6 },
  { bairro: "Jardim Tropical", taxa: 6 },
  { bairro: "Cafeteira", taxa: 6 },
  { bairro: "Cidade Operária", taxa: 7 },
  { bairro: "Maiobinha", taxa: 7 },
  { bairro: "Santa Terezinha", taxa: 7 },
  { bairro: "Cidade Operária Unidade 201", taxa: 8 },
  { bairro: "Cidade Operária Unidade 203", taxa: 8 },
  { bairro: "Cidade Operária Unidade 205", taxa: 8 },
  { bairro: "Vila São Luís", taxa: 8 },
  { bairro: "Jardim América", taxa: 8 },
  { bairro: "Geniparana", taxa: 8 },
  { bairro: "Vila Operária", taxa: 8 },
  { bairro: "Vila Kiola", taxa: 9 },
  { bairro: "Sarney Filho", taxa: 9 },
];

/** minúsculas, sem acentos e com pontuação convertida em espaço. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const SORTED_ZONES = [...DELIVERY_ZONES].sort(
  (a, b) => normalizeText(b.bairro).length - normalizeText(a.bairro).length,
);

const UNIT_PATTERN = /unidade (201|203|205)/;

export function findDeliveryFee(addressOrNeighborhood: string): DeliveryZone | null {
  const normalized = normalizeText(addressOrNeighborhood);
  if (!normalized) return null;

  // Unidades específicas vêm antes do bairro genérico.
  const unit = normalized.match(UNIT_PATTERN);
  if (unit) {
    const canonical = normalizeText(`Cidade Operária Unidade ${unit[1]}`);
    const zone = DELIVERY_ZONES.find(
      (item) => normalizeText(item.bairro) === canonical,
    );
    if (zone) return zone;
  }

  for (const zone of SORTED_ZONES) {
    if (normalized.includes(normalizeText(zone.bairro))) return zone;
  }

  return null;
}

export interface DeliveryResolution {
  zone: DeliveryZone | null;
  unknown: boolean;
  feeCents: number;
}

export function resolveDelivery(
  fulfillment: Fulfillment,
  neighborhood: string,
  address: string,
  defaultFee: number,
): DeliveryResolution {
  if (fulfillment !== "entrega") {
    return { zone: null, unknown: false, feeCents: 0 };
  }

  const neighborhoodInput = neighborhood.trim();
  const addressInput = address.trim();
  const zone = findDeliveryFee(neighborhoodInput || addressInput);
  const unknown = neighborhoodInput.length > 0 && !findDeliveryFee(neighborhoodInput);

  if (zone) return { zone, unknown: false, feeCents: toCents(zone.taxa) };
  if (unknown) return { zone: null, unknown: true, feeCents: 0 };
  return { zone: null, unknown: false, feeCents: toCents(defaultFee) };
}
