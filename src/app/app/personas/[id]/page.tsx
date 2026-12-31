import { ArrowLeft, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Growth } from "@/lib/ai-schemas";
import { HoursBar, HoursLegend } from "@/components/hours-bar";
import { CorrectionButton } from "@/components/correction";
import { SessionList } from "@/components/session-list";
import { Avatar } from "@/components/ui";
import { admin, events, type Employee, type Talent } from "@/lib/data";
import { aiReady } from "@/lib/deepseek";
import { money, num } from "@/lib/format";
import { monthlyOvertimeCost, ruleFor, YEARS } from "@/lib/jornada";
import { BOX } from "@/lib/ninebox";
import { eventOptions, localNow } from "@/lib/options";
import { addDays, buildSessions, localDay, monday, weekSummary, zonedToUtc } from "@/lib/time";
import { Access, EditPerson, GrowthPanel } from "./controls";

export const metadata = { title: "Perfil" };
export const maxDuration = 60;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, company } = await admin(), tz = company.timezone;
  const today = localDay(new Date(), tz), mon = monday(today), from = addDays(mon, -7);
  const [{ data: raw }, { data: talent }, { data: history }, { data: invite }, { data: member }, { data: report }, evs] = await Promise.all([
    supabase.from("employees").select("id,name,email,curp,position,area,shift,weekly_hours,monthly_salary,is_minor,registry_exempt,active").eq("id", id).maybeSingle(),
    supabase.from("talent").select("employee_id,performance,potential,note").eq("employee_id", id).maybeSingle(),
    supabase.from("talent_history").select("performance,potential,changed_at").eq("employee_id", id).order("changed_at", { ascending: false }).limit(6),
    supabase.from("invites").select("token,accepted_at,created_at").eq("employee_id", id).maybeSingle(),
    supabase.from("memberships").select("role,user_id").eq("employee_id", id).maybeSingle(),
    supabase.from("ai_reports").select("content").eq("employee_id", id).eq("kind", "growth").order("created_at", { ascending: false }).limit(1).maybeSingle(),
    events(zonedToUtc(from + "T00:00", tz).toISOString(), new Date(Date.now() + 6e4).toISOString(), id),
  ]);
  if (!raw) notFound();
  const p = { ...raw, weekly_hours: Number(raw.weekly_hours), monthly_salary: raw.monthly_salary === null ? null : Number(raw.monthly_salary) } as Employee;
  const sessions = buildSessions(evs, tz), week = weekSummary(sessions, mon, p.is_minor), t = talent as Talent | null;
  const moves = (history ?? []).filter((h, i, a) => !a[i + 1] || h.performance !== a[i + 1].performance || h.potential !== a[i + 1].potential);
  return <>
    <Link href="/app/personas" className="mb-5 inline-flex items-center gap-1.5 text-[15px] text-soft hover:text-ink"><ArrowLeft className="size-4" />Personas</Link>
    <header className="mb-6 flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-4"><Avatar name={p.name} size={56} /><div><h1 className="text-[26px] font-semibold leading-tight tracking-tight">{p.name}</h1><p className="text-[15px] text-soft">{p.position}, {p.area}{!p.active && ". Ya no está en la empresa"}</p></div></div><EditPerson person={p} /></header>
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <section className="card p-5 sm:p-6"><h2 className="text-lg font-semibold">Su jornada frente a la reducción</h2><p className="mb-5 mt-1 text-[15px] text-soft">{num(p.weekly_hours)} h por semana, turno {p.shift === "diurna" ? "diurno" : p.shift === "mixta" ? "mixto" : "nocturno"}</p><HoursLegend />
          <table className="mt-4 w-full text-[15px] tabular-nums"><thead className="sr-only"><tr><th>Año</th><th>Horas</th><th>Costo extra mensual</th></tr></thead><tbody>{YEARS.map((y) => { const c = monthlyOvertimeCost({ hours: p.weekly_hours, salary: p.monthly_salary, shift: p.shift }, y); return <tr key={y}><td className="w-14 py-2 font-medium">{y}</td><td className="py-2"><HoursBar hours={p.weekly_hours} year={y} /></td><td className="w-32 py-2 pl-4 text-right">{p.weekly_hours <= ruleFor(y).weekly ? <span className="text-soft">En límite</span> : c ? `${money(c)}/mes` : `+${num(p.weekly_hours - ruleFor(y).weekly)} h`}</td></tr>; })}</tbody></table></section>
        <section className="card p-5 sm:p-6"><div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="text-lg font-semibold">Registro</h2><p className="mt-0.5 text-[15px] text-soft">{num(week.hours)} h esta semana</p></div><CorrectionButton isAdmin employeeId={id} options={eventOptions(evs, tz)} now={localNow(tz)} /></div>
          {week.alerts.map((a) => <p key={a} className="mb-2 flex items-center gap-2 text-[15px]"><TriangleAlert className="size-4 text-triple" aria-hidden />{a}</p>)}<SessionList sessions={sessions} tz={tz} /></section>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <GrowthPanel id={id} talent={t} box={t ? BOX[`${t.performance}-${t.potential}`] : null} growth={(report?.content as Growth) ?? null} aiReady={aiReady()} />
        {moves.length > 1 && <section className="card p-5 sm:p-6"><h2 className="text-lg font-semibold">Evolución</h2><ol className="mt-3 grid gap-2">{moves.map((h) => <li key={h.changed_at} className="flex justify-between gap-3 text-[15px]"><span>{BOX[`${h.performance}-${h.potential}`].name}</span><time className="text-soft">{new Intl.DateTimeFormat("es-MX", { timeZone: tz, dateStyle: "medium" }).format(new Date(h.changed_at))}</time></li>)}</ol></section>}
        <Access id={id} name={p.name} company={company.name} token={invite?.token ?? null} expired={invite ? Date.now() - Date.parse(invite.created_at) > 30 * 864e5 : false} joined={Boolean(member)} role={member?.role ?? null} />
      </div>
    </div></>;
}
