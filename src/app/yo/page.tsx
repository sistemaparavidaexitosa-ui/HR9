import type { Metadata } from "next";
import Link from "next/link";
import { CorrectionButton } from "@/components/correction";
import { HoursBar, HoursLegend } from "@/components/hours-bar";
import { SessionList } from "@/components/session-list";
import { Button, Logo } from "@/components/ui";
import { events, session, type Correction } from "@/lib/data";
import { KIND, num } from "@/lib/format";
import { ruleFor } from "@/lib/jornada";
import { eventOptions, localNow } from "@/lib/options";
import { activeEvents, addDays, buildSessions, localDay, monday, weekSummary, weekYear, zonedToUtc } from "@/lib/time";
import { signOut } from "../actions";
import { Clock } from "./clock";

export const metadata: Metadata = { title: "Mi jornada" };
const STATUS: Record<string, string> = { pending: "En revisión", approved: "Aprobada", rejected: "Rechazada" };
export default async function Page() {
  const { supabase, company, employeeId, role } = await session(), tz = company.timezone;
  const mon = monday(localDay(new Date(), tz));
  const shell = (c: React.ReactNode) => <div className="mx-auto max-w-[560px] px-5 pb-16"><header className="flex h-16 items-center justify-between"><Logo /><div className="flex items-center gap-1">{role === "admin" && <Link href="/app" className="press rounded-[10px] px-3 py-2 text-sm font-medium text-soft hover:bg-wash">Panel de RH</Link>}<form action={signOut}><Button type="submit" look="ghost" small>Salir</Button></form></div></header>{c}</div>;
  if (!employeeId) return shell(<p className="card p-6">Tu cuenta todavía no está vinculada a un perfil. Pide tu enlace a Recursos Humanos.</p>);
  const [{ data: me }, evs, { data: asks }] = await Promise.all([
    supabase.from("employees").select("name,position,area,curp,is_minor").eq("id", employeeId).single(),
    events(zonedToUtc(addDays(mon, -14) + "T00:00", tz).toISOString(), new Date(Date.now() + 6e4).toISOString(), employeeId),
    supabase.from("corrections").select("*").eq("employee_id", employeeId).order("requested_at", { ascending: false }).limit(5),
  ]);
  const sessions = buildSessions(evs, tz), week = weekSummary(sessions, mon, me?.is_minor ?? false), year = weekYear(mon), limit = ruleFor(year).weekly;
  const last = activeEvents(evs).at(-1), open = sessions.find((s) => !s.end && !s.missingOut);
  const state = !open ? "out" : last?.kind === "break_start" ? "break" : "in";
  return shell(<main className="grid gap-5 pt-4">
    <div><h1 className="text-[26px] font-semibold tracking-tight">Hola, {me?.name.split(" ")[0]}</h1><p className="text-[15px] text-soft">{me?.position}, {me?.area}. {company.name}</p></div>
    <Clock state={state} workedMs={open?.workedMs ?? 0} tz={tz} />
    <section className="card p-5"><div className="mb-3 flex items-baseline justify-between"><h2 className="font-semibold">Tu semana</h2><p className="text-[15px] tabular-nums"><span className="font-semibold">{num(week.hours)}</span> <span className="text-soft">de {limit} h</span></p></div><HoursBar hours={week.hours} year={year} tall /><div className="mt-3"><HoursLegend /></div>{week.extra > 0 && <p className="mt-3 text-[15px]">Llevas {num(week.extra)} horas extra esta semana.</p>}</section>
    <section className="card p-5"><div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Tus registros</h2><CorrectionButton employeeId={employeeId} options={eventOptions(evs, tz)} now={localNow(tz)} /></div><SessionList sessions={sessions} tz={tz} /></section>
    {asks && asks.length > 0 && <section className="card p-5"><h2 className="mb-1 font-semibold">Tus correcciones</h2><ul className="divide-y divide-line">{(asks as Correction[]).map((c) => <li key={c.id} className="flex justify-between gap-3 py-2.5 text-[15px]"><span>{KIND[c.kind]}<span className="block text-sm text-soft">{c.reason}</span></span><span className="text-soft">{STATUS[c.status]}</span></li>)}</ul></section>}
    <p className="text-sm text-soft">Tu ubicación no se guarda. {me?.curp ? "" : "Falta tu CURP en el perfil; compártela con RH."}</p>
  </main>);
}
