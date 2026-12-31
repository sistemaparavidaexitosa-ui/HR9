"use client";
import NumberFlow from "@number-flow/react";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { transitionPlan } from "@/app/actions";
import { HoursBar, HoursLegend } from "@/components/hours-bar";
import { Button } from "@/components/ui";
import { YearTabs } from "@/components/year-tabs";
import type { Transition } from "@/lib/ai-schemas";
import type { Employee } from "@/lib/data";
import { money, num } from "@/lib/format";
import { planByArea, ruleFor, totals } from "@/lib/jornada";

export function Radar({ people, plans, aiReady, initialYear }: { people: Employee[]; plans: Record<number, Transition>; aiReady: boolean; initialYear: number }) {
  const [year, setYear] = useState(initialYear), [area, setArea] = useState(""), [more, setMore] = useState(false), [busy, start] = useTransition();
  const plan = useMemo(() => planByArea(people, year), [people, year]);
  const t = totals(plan), limit = ruleFor(year).weekly, ai = plans[year];
  const noSalary = people.filter((p) => !p.monthly_salary).length;
  const list = useMemo(() => people.filter((p) => !area || p.area === area).sort((a, b) => b.weekly_hours - a.weekly_hours || a.name.localeCompare(b.name)), [people, area]);
  const shown = more ? list : list.slice(0, 12);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <h1 className="max-w-[20ch] text-[28px] font-semibold leading-tight tracking-tight sm:text-[34px]">{t.over ? <><NumberFlow value={t.over} /> de {t.people} personas rebasan las {limit} horas de {year}</> : <>Todo tu equipo cabe en las {limit} horas de {year}</>}</h1>
          <div className="w-full sm:w-[400px]"><YearTabs year={year} onChange={setYear} /></div>
        </div>
        <dl className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-3">
          <div><dt className="text-sm text-soft">Costo mensual si nada cambia</dt><dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums"><NumberFlow value={Math.round(t.cost)} locales="es-MX" format={{ style: "currency", currency: "MXN", maximumFractionDigits: 0 }} /></dd>{noSalary > 0 && <dd className="mt-1 text-sm text-soft">Falta el salario de {noSalary}, el costo real es mayor</dd>}</div>
          <div><dt className="text-sm text-soft">Horas por reorganizar a la semana</dt><dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums"><NumberFlow value={t.excess} locales="es-MX" format={{ maximumFractionDigits: 1 }} /></dd></div>
          <div><dt className="text-sm text-soft">Equivale a puestos completos</dt><dd className="mt-1 text-3xl font-semibold tracking-tight tabular-nums"><NumberFlow value={t.fte} locales="es-MX" format={{ maximumFractionDigits: 1 }} /></dd><dd className="mt-1 text-sm text-soft">Después de usar la holgura de cada área</dd></div>
        </dl>
      </section>

      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-semibold tracking-tight">Horas por persona</h2>
          <select aria-label="Filtrar por área" value={area} onChange={(e) => { setArea(e.target.value); setMore(false); }} className="field h-10 w-auto pr-8"><option value="">Todas las áreas</option>{plan.map((a) => a.area).sort().map((a) => <option key={a}>{a}</option>)}</select></div>
        <HoursLegend />
        <ul className="mt-5">{shown.map((p) => <li key={p.id}><Link href={`/app/personas/${p.id}`} className="-mx-2 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 rounded-xl px-2 py-2.5 transition-colors duration-150 hover:bg-canvas sm:grid-cols-[220px_1fr_56px]"><span className="min-w-0 truncate text-[15px]"><span className="font-medium">{p.name}</span> <span className="text-soft">{p.area}</span></span><span className="text-right text-[15px] font-medium tabular-nums sm:order-last">{num(p.weekly_hours)} h</span><span className="col-span-2 sm:col-span-1"><HoursBar hours={p.weekly_hours} year={year} /></span></Link></li>)}</ul>
        {list.length > 12 && <Button look="ghost" small className="mt-3" onClick={() => setMore(!more)}>{more ? "Ver menos" : `Ver las ${list.length} personas`}</Button>}
      </section>

      <section className="card p-5 sm:p-7">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-semibold tracking-tight">Plan para {year}</h2><p className="mt-1 text-[15px] text-soft">La ley prohíbe bajar salarios por reducir la jornada. Primero mueve horas, después contrata.</p></div>
          {t.over > 0 && aiReady && <Button look={ai ? "quiet" : "brand"} disabled={busy} onClick={() => start(async () => { const r = await transitionPlan(year); if (r.error) toast.error(r.error); else toast.success(r.ok); })}><Sparkles className="size-4" />{busy ? "Analizando áreas…" : ai ? "Volver a analizar" : "Proponer cambios con IA"}</Button>}</div>
        <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-[15px]"><thead><tr className="border-b border-line text-left text-sm text-soft"><th className="py-2 font-medium">Área</th><th className="px-3 text-right font-medium">Sobre el límite</th><th className="px-3 text-right font-medium">Exceso</th><th className="px-3 text-right font-medium">Holgura</th><th className="px-3 text-right font-medium">Por cubrir</th><th className="pl-3 text-right font-medium">Costo mensual</th></tr></thead>
          <tbody>{plan.map((a) => <tr key={a.area} className="border-b border-line tabular-nums last:border-0"><td className="py-3 font-medium">{a.area}</td><td className="px-3 text-right">{a.over} de {a.people}</td><td className="px-3 text-right">{num(a.excess)} h</td><td className="px-3 text-right">{num(a.slack)} h</td><td className="px-3 text-right font-medium">{num(a.uncovered)} h</td><td className="pl-3 text-right">{money(a.cost)}</td></tr>)}</tbody></table></div>
        {ai && <div className="rise mt-6 border-t border-line pt-6"><p className="max-w-[70ch] text-[17px] leading-relaxed">{ai.resumen}</p>
          <ol className="mt-5 grid gap-3 md:grid-cols-2">{ai.acciones.map((a, i) => <li key={i} className="rounded-xl bg-canvas p-4"><p className="text-sm text-soft">{a.area}{a.horas > 0 && ` · hasta ${num(a.horas)} h por semana`}</p><h3 className="mt-1 font-semibold">{a.titulo}</h3><p className="mt-1 text-[15px] leading-relaxed text-soft">{a.detalle}</p><p className="mt-3 text-[15px]"><span className="font-medium">Esta semana:</span> {a.primer_paso}</p></li>)}</ol>
          <p className="mt-4 text-sm text-soft">Propuesta de IA a partir de totales por área. No se enviaron nombres ni datos personales. Revísala antes de aplicarla.</p></div>}
      </section>
    </div>
  );
}
