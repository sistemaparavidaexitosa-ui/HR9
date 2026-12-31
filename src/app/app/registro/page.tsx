import { ChevronLeft, ChevronRight, TriangleAlert } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Title } from "@/components/ui";
import { admin, employees, events, type Correction } from "@/lib/data";
import { dayLabel, INCIDENT, num } from "@/lib/format";
import { REGISTRY_START, ruleFor } from "@/lib/jornada";
import { incidents } from "@/lib/registry";
import { addDays, buildSessions, localDay, monday, weekSummary, weekYear, zonedToUtc } from "@/lib/time";
import { ExportButton, IncidentButton, Requests } from "./controls";

export const metadata: Metadata = { title: "Registro" };
export default async function Page({ searchParams }: { searchParams: Promise<{ semana?: string }> }) {
  const { supabase, company } = await admin(), tz = company.timezone;
  const today = localDay(new Date(), tz), thisWeek = monday(today), asked = (await searchParams).semana;
  const mon = asked && /^\d{4}-\d\d-\d\d$/.test(asked) && !Number.isNaN(Date.parse(asked)) && asked <= today ? monday(asked) : thisWeek;
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i));
  const [people, evs, incs, { data: pending }] = await Promise.all([
    employees(), events(zonedToUtc(mon + "T00:00", tz).toISOString(), zonedToUtc(addDays(mon, 8) + "T00:00", tz).toISOString()), incidents(days[0], days[6]),
    supabase.from("corrections").select("*").eq("company_id", company.id).eq("status", "pending").order("requested_at").limit(100),
  ]);
  const sessions = buildSessions(evs, tz), limit = ruleFor(weekYear(mon)).weekly;
  const mine = new Map<string, typeof sessions>();
  for (const s of sessions) mine.set(s.employee_id, [...(mine.get(s.employee_id) ?? []), s]);
  const rows = people.map((p) => ({ p, list: mine.get(p.id) ?? [], w: weekSummary(mine.get(p.id) ?? [], mon, p.is_minor) })).sort((a, b) => b.w.alerts.length - a.w.alerts.length || b.w.hours - a.w.hours);
  const working = rows.filter((r) => r.w.working).length, start = REGISTRY_START[company.size_band];
  const arrow = "press grid size-10 place-items-center rounded-xl bg-card shadow-card hover:bg-wash";
  return (
    <>
      <Title sub={start ? `Obligatorio para tu empresa desde el ${start}. Si empiezas antes, llegas con historial.` : "Tu empresa está exenta de llevarlo, pero te sirve para cuidar los límites de jornada."} action={<div className="flex gap-2"><IncidentButton people={people.map(({ id, name }) => ({ id, name }))} today={today} /><ExportButton from={mon} to={days[6] > today ? today : days[6]} today={today} missing={!company.rfc} /></div>}>Registro de jornada</Title>
      {pending && pending.length > 0 && <Requests items={(pending as Correction[]).map((c) => ({ ...c, name: people.find((p) => p.id === c.employee_id)?.name ?? "Persona inactiva" }))} tz={tz} />}
      <section className="card p-5 sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><Link aria-label="Semana anterior" className={arrow} href={`?semana=${addDays(mon, -7)}`}><ChevronLeft className="size-4" /></Link><h2 className="text-lg font-semibold tabular-nums">{dayLabel(days[0])} al {dayLabel(days[6])}</h2>{mon < thisWeek && <Link aria-label="Semana siguiente" className={arrow} href={`?semana=${addDays(mon, 7)}`}><ChevronRight className="size-4" /></Link>}</div>
          <p className="text-[15px] text-soft">Límite de la semana: {limit} h.{mon === thisWeek && ` ${working} trabajando ahora.`}</p>
        </div>
        <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-[15px] tabular-nums"><thead><tr className="border-b border-line text-sm text-soft"><th className="py-2 text-left font-medium">Persona</th>{days.map((d) => <th key={d} className={`px-2 text-right font-medium ${d === today ? "text-ink" : ""}`}>{dayLabel(d).split(",")[0].split(" ")[0]}</th>)}<th className="px-2 text-right font-medium">Total</th><th className="px-2 text-right font-medium">Extra</th></tr></thead>
          <tbody>{rows.map(({ p, list, w }) => <tr key={p.id} className="border-b border-line align-top last:border-0">
            <td className="py-2.5 pr-3"><Link href={`/app/personas/${p.id}`} className="font-medium hover:underline">{p.name}</Link>{w.working && <span className="ml-2 inline-flex items-center gap-1 text-sm text-good"><i className="size-1.5 rounded-full bg-good" />Trabajando</span>}{w.alerts.map((a) => <span key={a} className="mt-0.5 flex items-center gap-1.5 text-sm text-soft"><TriangleAlert className="size-3.5 shrink-0 text-triple" aria-hidden />{a}</span>)}</td>
            {days.map((d) => { const ss = list.filter((s) => s.day === d), h = ss.reduce((t, s) => t + s.workedMs, 0) / 36e5, inc = incs.find((i) => i.employee_id === p.id && i.starts_on <= d && i.ends_on >= d); return <td key={d} className="px-2 py-2.5 text-right">{ss.length ? num(h) : inc ? <span className="text-sm text-soft">{INCIDENT[inc.kind]}</span> : <span className="text-soft" aria-label="Sin registro">·</span>}</td>; })}
            <td className="px-2 py-2.5 text-right font-semibold">{num(w.hours)}</td><td className="px-2 py-2.5 text-right">{w.extra > 0 ? num(w.extra) : ""}</td></tr>)}</tbody></table></div>
      </section>
    </>
  );
}
