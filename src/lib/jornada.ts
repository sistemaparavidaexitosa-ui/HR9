// Reglas de jornada. Fuente: LFT, última reforma DOF 14-05-2026
// (arts. 59, 61, 66, 68, 69, 178 y transitorios segundo y cuarto del decreto DOF 01-05-2026).

export type Shift = "diurna" | "mixta" | "nocturna";
export type YearRule = { weekly: number; double: number };

export const RULES: Record<number, YearRule> = {
  2026: { weekly: 48, double: 9 },
  2027: { weekly: 46, double: 9 },
  2028: { weekly: 44, double: 10 },
  2029: { weekly: 42, double: 11 },
  2030: { weekly: 40, double: 12 },
};
export const YEARS = [2026, 2027, 2028, 2029, 2030] as const;
export const MAX_TRIPLE = 4;
export const MAX_DAILY = 12;
export const DAILY: Record<Shift, number> = { diurna: 8, mixta: 7.5, nocturna: 7 };
const WEEKS_PER_MONTH = 52 / 12;

export const ruleFor = (year: number): YearRule => RULES[Math.min(2030, Math.max(2026, year))];

export type Split = { ordinary: number; double: number; triple: number; illegal: number };

/** Reparte las horas de una semana en ordinarias, dobles, triples y las que la ley no permite. */
export function splitWeek(hours: number, year: number): Split {
  const { weekly, double: cap } = ruleFor(year);
  const extra = Math.max(0, hours - weekly);
  const double = Math.min(extra, cap);
  const triple = Math.min(extra - double, MAX_TRIPLE);
  return { ordinary: Math.min(hours, weekly), double, triple, illegal: Math.max(0, extra - double - triple) };
}

/** Estimación: salario mensual / 30 / horas de la jornada diaria de su turno. */
export const hourlyRate = (monthly: number, shift: Shift) => monthly / 30 / DAILY[shift];

export function monthlyOvertimeCost(p: { hours: number; salary: number | null; shift: Shift }, year: number) {
  if (!p.salary) return 0;
  const s = splitWeek(p.hours, year);
  // Las horas no permitidas se valúan al triple para no subestimar el riesgo.
  return hourlyRate(p.salary, p.shift) * (s.double * 2 + (s.triple + s.illegal) * 3) * WEEKS_PER_MONTH;
}

export type Person = { id: string; area: string; weekly_hours: number; monthly_salary: number | null; shift: Shift; is_minor?: boolean };

export type AreaPlan = {
  area: string; people: number; over: number; excess: number; slack: number;
  uncovered: number; fte: number; cost: number;
};

export function planByArea(people: Person[], year: number): AreaPlan[] {
  const { weekly } = ruleFor(year);
  const groups = new Map<string, Person[]>();
  for (const p of people) groups.set(p.area, [...(groups.get(p.area) ?? []), p]);
  return [...groups].map(([area, list]) => {
    const excess = list.reduce((s, p) => s + Math.max(0, p.weekly_hours - weekly), 0);
    const slack = list.reduce((s, p) => s + Math.max(0, weekly - p.weekly_hours), 0);
    const uncovered = Math.max(0, excess - slack);
    return {
      area, people: list.length, over: list.filter((p) => p.weekly_hours > weekly).length,
      excess, slack, uncovered, fte: uncovered / weekly,
      cost: list.reduce((s, p) => s + monthlyOvertimeCost({ hours: p.weekly_hours, salary: p.monthly_salary, shift: p.shift }, year), 0),
    };
  }).sort((a, b) => b.excess - a.excess);
}

export function totals(plan: AreaPlan[]) {
  return plan.reduce((t, a) => ({
    people: t.people + a.people, over: t.over + a.over, excess: t.excess + a.excess, cost: t.cost + a.cost, fte: t.fte + a.fte,
  }), { people: 0, over: 0, excess: 0, cost: 0, fte: 0 });
}

/** Fecha desde la que el registro electrónico es obligatorio (DOF 16-12-2026, transitorio segundo). */
export const REGISTRY_START: Record<string, string | null> = {
  "1-10": null, "11-50": "1 de enero de 2030", "51-250": "1 de enero de 2029", "251+": "1 de mayo de 2027",
};

/** La IA puede exagerar: descarta áreas sin exceso y limita las horas a lo que realmente sobra en cada una. */
export function capActions<T extends { area: string; horas: number }>(actions: T[], plan: AreaPlan[]): T[] {
  const left = new Map(plan.filter((a) => a.excess > 0).map((a) => [a.area, a.excess]));
  return actions.filter((a) => left.has(a.area)).map((a) => {
    const horas = Math.min(a.horas, left.get(a.area)!);
    left.set(a.area, left.get(a.area)! - horas);
    return { ...a, horas };
  });
}
