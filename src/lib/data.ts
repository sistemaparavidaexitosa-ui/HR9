import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./supabase/server";
import type { Shift } from "./jornada";
import type { TimeEvent } from "./time";

export type Company = { id: string; name: string; size_band: string; rfc: string | null; timezone: string; is_sample: boolean };
export type Employee = {
  id: string; name: string; email: string | null; curp: string | null; position: string; area: string; shift: Shift;
  weekly_hours: number; monthly_salary: number | null; is_minor: boolean; registry_exempt: boolean; active: boolean;
};
export type Correction = { id: string; employee_id: string; event_id: string | null; kind: string; at: string; reason: string; status: string; requested_at: string };
export type Talent = { employee_id: string; performance: number; potential: number; note: string | null };

export const session = cache(async () => {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: m, error } = await supabase.from("memberships").select("role, employee_id, company:companies(id,name,size_band,rfc,timezone,is_sample)").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  if (!m) redirect("/inicio");
  return { supabase, user, role: m.role as "admin" | "employee", employeeId: m.employee_id as string | null, company: m.company as unknown as Company };
});
export async function admin() {
  const s = await session();
  if (s.role !== "admin") redirect("/yo");
  return s;
}

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>;
/** PostgREST entrega máximo 1000 filas por consulta. */
export async function all<T>(query: (from: number, to: number) => Page<T>): Promise<T[]> {
  const out: T[] = [];
  for (let i = 0; ; i += 1000) {
    const { data, error } = await query(i, i + 999);
    if (error) throw error;
    out.push(...(data ?? []));
    if (!data || data.length < 1000) return out;
  }
}
export async function employees(activeOnly = true) {
  const { supabase, company } = await admin();
  const rows = await all<Employee>((a, b) => {
    const q = supabase.from("employees").select("id,name,email,curp,position,area,shift,weekly_hours,monthly_salary,is_minor,registry_exempt,active").eq("company_id", company.id);
    return (activeOnly ? q.eq("active", true) : q).order("name").order("id").range(a, b);
  });
  return rows.map((e) => ({ ...e, weekly_hours: Number(e.weekly_hours), monthly_salary: e.monthly_salary === null ? null : Number(e.monthly_salary) }));
}
export async function events(from: string, to: string, employeeId?: string) {
  const { supabase, company } = await session();
  return all<TimeEvent>((a, b) => {
    // Los eventos "void" se fechan al corregir, por eso se traen siempre además del rango.
    let q = supabase.from("time_events").select("id,employee_id,kind,at,source,voids").eq("company_id", company.id)
      .or(`and(at.gte.${from},at.lt.${to}),and(kind.eq.void,at.gte.${from})`);
    if (employeeId) q = q.eq("employee_id", employeeId);
    return q.order("at").order("id").range(a, b);
  });
}
