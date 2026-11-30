import type { StoreHours, Weekday } from "./types";

export const FALLBACK_RESTAURANT_NAME = "La Villa Pizza";
export const FALLBACK_WHATSAPP_PHONE = "5598987020320";
export const FALLBACK_PLATFORM_FEE = 0;
export const FALLBACK_ADMIN_PIN = import.meta.env.VITE_ADMIN_PIN?.trim() || "1234";

export const FALLBACK_ADDRESS =
  "Rua Sandra Costa, 11, Vila Flamengo, São José de Ribamar - MA, 65119-496, Brasil";

export const FALLBACK_HORARIOS: StoreHours = {
  domingo: "18:00 – 22:00",
  segunda: "Fechado",
  terca: "18:30 – 22:00",
  quarta: "18:30 – 22:00",
  quinta: "18:30 – 22:00",
  sexta: "18:00 – 22:00",
  sabado: "18:00 – 23:00",
};

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  domingo: "Domingo",
  segunda: "Segunda-feira",
  terca: "Terça-feira",
  quarta: "Quarta-feira",
  quinta: "Quinta-feira",
  sexta: "Sexta-feira",
  sabado: "Sábado",
};

export const WEEKDAY_SHORT_LABELS: Record<Weekday, string> = {
  domingo: "domingo",
  segunda: "segunda",
  terca: "terça",
  quarta: "quarta",
  quinta: "quinta",
  sexta: "sexta",
  sabado: "sábado",
};

export const PRODUCT_IMAGE_BUCKET = "product-images";
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
