import type { StoreHours, Weekday } from "./types";

export const STORE_TIME_ZONE = "America/Sao_Paulo";

export const WEEKDAY_ORDER: Weekday[] = [
  "domingo",
  "segunda",
  "terca",
  "quarta",
  "quinta",
  "sexta",
  "sabado",
];

const INTL_WEEKDAY: Record<string, Weekday> = {
  Sun: "domingo",
  Mon: "segunda",
  Tue: "terca",
  Wed: "quarta",
  Thu: "quinta",
  Fri: "sexta",
  Sat: "sabado",
};

const TIME_RANGE = /(\d{1,2}):(\d{2})\s*(?:–|—|-|até)\s*(\d{1,2}):(\d{2})/i;

interface TimeRange {
  open: number;
  close: number;
  openLabel: string;
}

export interface NextOpening {
  day: Weekday;
  time: string;
}

const storeClockFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: STORE_TIME_ZONE,
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function parseRange(value: string | undefined): TimeRange | null {
  if (!value) return null;
  const match = value.match(TIME_RANGE);
  if (!match) return null;

  const openHour = Number(match[1]);
  const openMinute = Number(match[2]);
  const closeHour = Number(match[3]);
  const closeMinute = Number(match[4]);

  if (
    openHour > 23 ||
    openMinute > 59 ||
    closeHour > 24 ||
    closeMinute > 59 ||
    (closeHour === 24 && closeMinute !== 0)
  ) {
    return null;
  }

  return {
    open: openHour * 60 + openMinute,
    close: closeHour * 60 + closeMinute,
    openLabel: `${String(openHour).padStart(2, "0")}:${String(openMinute).padStart(2, "0")}`,
  };
}

function getStoreClock(now: Date): { weekday: Weekday; minutes: number } {
  const parts = storeClockFormatter.formatToParts(now);
  let weekday: Weekday = "domingo";
  let hour = 0;
  let minute = 0;

  for (const part of parts) {
    if (part.type === "weekday") {
      weekday = INTL_WEEKDAY[part.value] ?? "domingo";
    } else if (part.type === "hour") {
      hour = Number(part.value);
    } else if (part.type === "minute") {
      minute = Number(part.value);
    }
  }

  return { weekday, minutes: hour * 60 + minute };
}

/** Considera o horário de Brasília, independentemente do fuso do navegador. */
export function isStoreOpen(now: Date, horarios: StoreHours): boolean {
  if (Number.isNaN(now.getTime())) return false;

  const { weekday, minutes } = getStoreClock(now);
  const range = parseRange(horarios[weekday]);
  if (!range) return false;

  if (range.close === range.open) return false;

  if (range.close > range.open) {
    return minutes >= range.open && minutes < range.close;
  }

  // Intervalo que atravessa a meia-noite (ex.: 18:00 – 02:00).
  return minutes >= range.open || minutes < range.close;
}

/** Próximo horário de abertura a partir de `now`, inclusive no mesmo dia. */
export function getNextOpening(now: Date, horarios: StoreHours): NextOpening | null {
  if (Number.isNaN(now.getTime())) return null;

  const { weekday, minutes } = getStoreClock(now);
  const todayIndex = WEEKDAY_ORDER.indexOf(weekday);

  for (let offset = 0; offset < WEEKDAY_ORDER.length; offset += 1) {
    const day = WEEKDAY_ORDER[(todayIndex + offset) % WEEKDAY_ORDER.length];
    const range = parseRange(horarios[day]);
    if (!range || range.close === range.open) continue;

    if (offset === 0 && minutes >= range.open) continue;

    return { day, time: range.openLabel };
  }

  return null;
}
