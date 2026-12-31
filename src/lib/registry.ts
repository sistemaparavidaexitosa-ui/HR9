import "server-only";
import { all, admin, employees, events, type Employee } from "./data";
import { hhmm, INCIDENT } from "./format";
import { addDays, buildSessions, monday, registryRows, zonedToUtc } from "./time";

export type Incident = { employee_id: string; kind: string; starts_on: string; ends_on: string };
export async function incidents(from: string, to: string) {
  const { supabase, company } = await admin();
  return all<Incident>((a, b) => supabase.from("incidents").select("employee_id,kind,starts_on,ends_on").eq("company_id", company.id).lte("starts_on", to).gte("ends_on", from).order("starts_on").order("id").range(a, b));
}
const valid = (d: string | null | undefined) => Boolean(d && /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d)));

/** Campos de la disposición cuarta (DOF 16-12-2026). */
export async function registry(fromIn: string | null | undefined, toIn: string | null | undefined, person?: string | null) {
  if (!valid(fromIn) || !valid(toIn) || fromIn! > toIn! || Date.parse(toIn!) - Date.parse(fromIn!) > 366 * 864e5) return null;
  const from = fromIn!, to = toIn!;
  const { company } = await admin();
  const tz = company.timezone, mon = monday(from);
  // Se calcula desde el lunes para repartir bien las horas extra, y un día más por los turnos nocturnos.
  const [people, evs, incs] = await Promise.all([employees(false), events(zonedToUtc(mon + "T00:00", tz).toISOString(), zonedToUtc(addDays(to, 2) + "T00:00", tz).toISOString(), person ?? undefined), incidents(from, to)]);
  const byId = new Map(people.map((p) => [p.id, p]));
  const base = (p: Employee) => ({ trabajador: p.name, curp: p.curp ?? "", puesto: p.position });
  const rows = registryRows(buildSessions(evs, tz)).filter((s) => s.day >= from && s.day <= to && byId.has(s.employee_id)).map((s) => ({
    ...base(byId.get(s.employee_id)!), fecha: s.day, inicio: hhmm(s.start, tz), fin: hhmm(s.end, tz),
    descanso_min: Math.round(s.breakMs / 60000), horas_ordinarias: +s.ordinary.toFixed(2), horas_extraordinarias: +s.extra.toFixed(2),
    incidencias: [s.corrected && "Corrección", s.missingOut && "Omisión de salida"].filter(Boolean).join("; "),
  }));
  for (const i of incs) {
    const p = byId.get(i.employee_id);
    if (!p || (person && person !== p.id)) continue;
    for (let d = i.starts_on < from ? from : i.starts_on; d <= i.ends_on && d <= to; d = addDays(d, 1))
      rows.push({ ...base(p), fecha: d, inicio: "", fin: "", descanso_min: 0, horas_ordinarias: 0, horas_extraordinarias: 0, incidencias: INCIDENT[i.kind] });
  }
  rows.sort((a, b) => a.trabajador.localeCompare(b.trabajador) || a.fecha.localeCompare(b.fecha) || a.inicio.localeCompare(b.inicio));
  return { empleador: company.name, rfc: company.rfc ?? "", zona_horaria: tz, desde: from, hasta: to, registros: rows };
}
