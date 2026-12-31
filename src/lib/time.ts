import { MAX_DAILY, ruleFor, splitWeek } from "./jornada";

export type TimeEvent = {
  id: string; employee_id: string; kind: "in" | "out" | "break_start" | "break_end" | "void";
  at: string; source: string; voids: string | null;
};
export type Session = { employee_id: string; day: string; start: string; end: string | null; workedMs: number; breakMs: number; corrected: boolean; missingOut: boolean };

const H = 3_600_000;
const STALE = 16 * H;

export function localDay(at: string | number | Date, tz: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(at));
}
export const addDays = (day: string, n: number) => {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const monday = (day: string) => addDays(day, -((new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7));
/** Una semana que cruza de año usa el límite del año nuevo: es el criterio más protector. */
export const weekYear = (mon: string) => Number(addDays(mon, 6).slice(0, 4));

/** Convierte una hora local "YYYY-MM-DDTHH:mm" de la empresa a instante UTC. */
export function zonedToUtc(local: string, tz: string) {
  const guess = Date.parse(local + ":00Z");
  const offset = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(t).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - t;
  };
  const first = guess - offset(guess);
  return new Date(guess - offset(first));
}

export function activeEvents(events: TimeEvent[]) {
  const voided = new Set(events.map((e) => e.voids).filter(Boolean));
  return events.filter((e) => e.kind !== "void" && !voided.has(e.id)).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

export function buildSessions(events: TimeEvent[], tz: string, now = Date.now()): Session[] {
  const byPerson = new Map<string, TimeEvent[]>();
  for (const e of activeEvents(events)) byPerson.set(e.employee_id, [...(byPerson.get(e.employee_id) ?? []), e]);
  const out: Session[] = [];
  for (const [employee_id, list] of byPerson) {
    let start: TimeEvent | null = null, brk: number | null = null, breakMs = 0, corrected = false;
    const close = (end: number | null) => {
      if (!start) return;
      const s = Date.parse(start.at);
      const missingOut = end === null && now - s > STALE;
      const stop = end ?? (missingOut ? s : now);
      const rest = missingOut ? 0 : breakMs + (brk !== null ? Math.max(0, stop - brk) : 0);
      out.push({ employee_id, day: localDay(s, tz), start: start.at, end: end === null ? null : new Date(end).toISOString(),
        workedMs: Math.max(0, stop - s - rest), breakMs: rest, corrected, missingOut });
      start = null; brk = null; breakMs = 0; corrected = false;
    };
    for (const e of list) {
      const t = Date.parse(e.at);
      if (e.kind === "in") {
        if (start) { // Entrada nueva sin salida previa: la sesión anterior queda incompleta.
          const s: TimeEvent = start;
          out.push({ employee_id, day: localDay(s.at, tz), start: s.at, end: null, workedMs: 0, breakMs: 0, corrected, missingOut: true });
          brk = null; breakMs = 0; corrected = false;
        }
        start = e;
      }
      if (!start) continue;
      if (e.source === "correction") corrected = true;
      if (e.kind === "break_start" && brk === null) brk = t;
      if (e.kind === "break_end" && brk !== null) { breakMs += t - brk; brk = null; }
      if (e.kind === "out") close(t);
    }
    close(null);
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

export type RegistryRow = Session & { ordinary: number; extra: number };

/** Asigna horas ordinarias y extraordinarias en orden cronológico dentro de cada semana. */
export function registryRows(sessions: Session[]): RegistryRow[] {
  const acc = new Map<string, number>();
  return sessions.map((s) => {
    const mon = monday(s.day), key = s.employee_id + mon, used = acc.get(key) ?? 0, h = s.workedMs / H;
    acc.set(key, used + h);
    const ordinary = Math.max(0, Math.min(h, ruleFor(weekYear(mon)).weekly - used));
    return { ...s, ordinary, extra: h - ordinary };
  });
}

export type WeekSummary = { hours: number; extra: number; alerts: string[]; working: boolean };

export function weekSummary(sessions: Session[], mon: string, minor: boolean): WeekSummary {
  const end = addDays(mon, 6);
  const mine = sessions.filter((s) => s.day >= mon && s.day <= end);
  const hours = mine.reduce((t, s) => t + s.workedMs, 0) / H;
  const split = splitWeek(hours, weekYear(mon));
  const extra = split.double + split.triple + split.illegal;
  const days = new Map<string, number>();
  for (const s of mine) days.set(s.day, (days.get(s.day) ?? 0) + s.workedMs / H);
  const alerts: string[] = [];
  if (split.illegal > 0) alerts.push("Rebasa el máximo legal de horas extra");
  else if (split.triple > 0) alerts.push("Tiene horas que se pagan al triple");
  if ([...days.values()].some((h) => h > MAX_DAILY)) alerts.push("Un día pasó de 12 horas");
  if (days.size >= 7) alerts.push("Sin día de descanso");
  if (minor && extra > 0) alerts.push("Menor de edad con horas extra");
  if (mine.some((s) => s.missingOut)) alerts.push("Falta marcar una salida");
  return { hours, extra, alerts, working: mine.some((s) => !s.end && !s.missingOut) };
}
