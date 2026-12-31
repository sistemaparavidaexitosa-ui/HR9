import { describe, expect, it } from "vitest";
import { capActions, monthlyOvertimeCost, planByArea, splitWeek } from "./jornada";
import { addDays, buildSessions, monday, registryRows, weekSummary, weekYear, zonedToUtc, type TimeEvent } from "./time";

const tz = "America/Mexico_City";
let n = 0;
const ev = (kind: TimeEvent["kind"], local: string, extra: Partial<TimeEvent> = {}): TimeEvent =>
  ({ id: String(++n), employee_id: "a", kind, at: zonedToUtc(local, tz).toISOString(), source: "clock", voids: null, ...extra });
const later = Date.parse("2027-03-01T00:00:00Z");

describe("límites legales", () => {
  it("48 h en 2027 son 2 h dobles", () => expect(splitWeek(48, 2027)).toEqual({ ordinary: 46, double: 2, triple: 0, illegal: 0 }));
  it("separa dobles, triples y no permitidas", () => expect(splitWeek(62, 2027)).toEqual({ ordinary: 46, double: 9, triple: 4, illegal: 3 }));
  it("en 2030 el tope doble es 12", () => expect(splitWeek(56, 2030)).toEqual({ ordinary: 40, double: 12, triple: 4, illegal: 0 }));
  it("costo mensual: 2 h dobles", () =>
    expect(monthlyOvertimeCost({ hours: 48, salary: 12000, shift: "diurna" }, 2027)).toBeCloseTo(50 * 4 * 52 / 12));
  it("la holgura del área cubre el exceso antes de contratar", () => {
    const base = { monthly_salary: 1, shift: "diurna" as const, area: "X" };
    const [a] = planByArea([{ ...base, id: "1", weekly_hours: 50 }, { ...base, id: "2", weekly_hours: 44 }], 2027);
    expect(a).toMatchObject({ excess: 4, slack: 2, uncovered: 2, fte: 2 / 46, over: 1 });
  });
});

describe("registro", () => {
  it("resta descansos y respeta zona horaria", () => {
    const [s] = buildSessions([ev("in", "2027-02-01T08:00"), ev("break_start", "2027-02-01T12:00"), ev("break_end", "2027-02-01T12:30"), ev("out", "2027-02-01T17:00")], tz, later);
    expect(s.day).toBe("2027-02-01"); expect(s.workedMs / 36e5).toBe(8.5);
  });
  it("un turno nocturno pertenece al día en que inicia", () => {
    const [s] = buildSessions([ev("in", "2027-02-01T21:00"), ev("out", "2027-02-02T04:00")], tz, later);
    expect(s.day).toBe("2027-02-01"); expect(s.workedMs / 36e5).toBe(7);
  });
  it("una corrección anula el evento original", () => {
    const out = ev("out", "2027-02-01T23:00");
    const [s] = buildSessions([ev("in", "2027-02-01T08:00"), out, ev("void", "2027-02-03T10:00", { voids: out.id }), ev("out", "2027-02-01T16:00", { source: "correction" })], tz, later);
    expect(s.workedMs / 36e5).toBe(8); expect(s.corrected).toBe(true);
  });
  it("una salida olvidada no inventa horas", () => {
    const [s] = buildSessions([ev("in", "2027-02-01T08:00")], tz, later);
    expect(s.missingOut).toBe(true); expect(s.workedMs).toBe(0);
  });
  it("reparte extras al final de la semana y avisa sin descanso", () => {
    const events = Array.from({ length: 7 }, (_, i) => addDays("2027-02-01", i)).flatMap((d) => [ev("in", d + "T08:00"), ev("out", d + "T16:00")]);
    const sessions = buildSessions(events, tz, later);
    expect(registryRows(sessions).map((r) => r.extra)).toEqual([0, 0, 0, 0, 0, 2, 8]);
    expect(weekSummary(sessions, "2027-02-01", false).alerts).toContain("Sin día de descanso");
  });
  it("la semana que cruza a 2027 usa 46 h", () => { expect(monday("2026-12-31")).toBe("2026-12-28"); expect(weekYear("2026-12-28")).toBe(2027); });
});

it("limita las horas que propone la IA al exceso real de cada área", () => {
  const p = (id: string, area: string, weekly_hours: number) => ({ id, area, weekly_hours, monthly_salary: 1, shift: "diurna" as const });
  const plan = planByArea([p("1", "Planta", 50), p("2", "TI", 40)], 2027);
  expect(capActions([{ area: "Planta", horas: 3 }, { area: "Planta", horas: 9 }, { area: "TI", horas: 6 }], plan)).toEqual([{ area: "Planta", horas: 3 }, { area: "Planta", horas: 1 }]);
});
