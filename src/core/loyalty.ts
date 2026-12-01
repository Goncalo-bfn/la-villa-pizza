/** Regra padrão: 1 ponto por real pago. Ajuste aqui se a loja mudar. */
export const POINTS_PER_REAL = 1;

export function pointsForOrder(totalCents: number, pointsPerReal = POINTS_PER_REAL): number {
  const reais = Math.max(0, totalCents) / 100;
  return Math.floor(reais) * pointsPerReal;
}
