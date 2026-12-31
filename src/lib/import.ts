import Papa from "papaparse";
import type { PersonInput } from "@/app/actions";

const clean = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const COLUMNS: [string, RegExp][] = [
  ["last", /^apellido/], ["name", /nombre|empleado|colaborador|trabajador|^name/], ["email", /correo|mail/], ["curp", /curp/],
  ["monthly_salary", /salario|sueldo|salary/], ["weekly_hours", /hora|jornada/], ["shift", /turno|shift/],
  ["area", /area|departamento|depto|equipo/], ["position", /puesto|cargo|posicion|rol/],
];
const number = (s?: string) => { const n = parseFloat((s ?? "").replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : null; };

/** Lee CSV o celdas pegadas de Excel y reconoce las columnas por su encabezado. */
export function parsePeople(text: string, defaultHours: number): { people: PersonInput[]; found: string[] } {
  const rows = Papa.parse<string[]>(text.trim(), { skipEmptyLines: "greedy" }).data.map((r) => r.map((c) => c.trim()));
  if (!rows.length) return { people: [], found: [] };
  const map: Record<string, number> = {};
  rows[0].forEach((h, i) => { const hit = COLUMNS.find(([k, re]) => !(k in map) && re.test(clean(h))); if (hit) map[hit[0]] = i; });
  const header = "name" in map;
  if (!header) { for (const k of Object.keys(map)) delete map[k]; ["name", "position", "area"].forEach((k, i) => { if (i < rows[0].length) map[k] = i; }); }
  const at = (r: string[], k: string) => (k in map ? r[map[k]] ?? "" : "");
  const people = rows.slice(header ? 1 : 0).filter((r) => at(r, "name")).map((r): PersonInput => {
    const s = clean(at(r, "shift"));
    return {
      name: [at(r, "name"), at(r, "last")].filter(Boolean).join(" "), position: at(r, "position"), area: at(r, "area"),
      email: at(r, "email") || null, curp: at(r, "curp") || null,
      shift: s.startsWith("noc") ? "nocturna" : s.startsWith("mix") || s.startsWith("ves") ? "mixta" : "diurna",
      weekly_hours: number(at(r, "weekly_hours")) ?? defaultHours, monthly_salary: number(at(r, "monthly_salary")),
    };
  });
  return { people, found: Object.keys(map).filter((k) => k !== "last") };
}
