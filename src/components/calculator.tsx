"use client";
import NumberFlow from "@number-flow/react";
import { useState } from "react";
import { monthlyOvertimeCost, ruleFor, splitWeek } from "@/lib/jornada";
import { num } from "@/lib/format";
import { HoursBar, HoursLegend } from "./hours-bar";
import { YearTabs } from "./year-tabs";

function Slider({ label, value, set, min, max, step = 1, show }: { label: string; value: number; set: (n: number) => void; min: number; max: number; step?: number; show: string }) {
  return (
    <label className="block">
      <span className="flex justify-between text-sm"><span className="text-soft">{label}</span><span className="font-medium tabular-nums">{show}</span></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} className="mt-2 h-6 w-full accent-ink" />
    </label>
  );
}
export function Calculator() {
  const [year, setYear] = useState(2027), [people, setPeople] = useState(60), [hours, setHours] = useState(48), [salary, setSalary] = useState(12000);
  const cost = people * monthlyOvertimeCost({ hours, salary, shift: "diurna" }, year);
  const s = splitWeek(hours, year), extra = hours - s.ordinary;
  return (
    <div className="card p-5 shadow-lift sm:p-7">
      <YearTabs year={year} onChange={setYear} />
      <p className="mt-6 text-[15px] text-soft">Costo mensual en horas extra si no cambias nada</p>
      <NumberFlow value={Math.round(cost)} locales="es-MX" format={{ style: "currency", currency: "MXN", maximumFractionDigits: 0 }} className="text-[44px] font-semibold leading-none tracking-tight tabular-nums sm:text-[56px]" />
      <p className="mt-1 min-h-11 text-[15px] text-soft" aria-live="polite">
        {s.illegal > 0 ? `${num(s.illegal)} h por persona rebasan el máximo que permite la ley, aunque se paguen.` : extra > 0 ? `${num(extra)} h extra por persona a la semana. El límite de ${year} es de ${ruleFor(year).weekly} h.` : `Tu semana ya cabe en el límite de ${ruleFor(year).weekly} h.`}
      </p>
      <div className="mt-3"><HoursBar hours={hours} year={year} tall /></div>
      <div className="mt-3"><HoursLegend /></div>
      <div className="mt-6 grid gap-4 border-t border-line pt-5">
        <Slider label="Personas" value={people} set={setPeople} min={5} max={500} step={5} show={String(people)} />
        <Slider label="Horas por semana" value={hours} set={setHours} min={36} max={64} show={`${hours} h`} />
        <Slider label="Salario mensual promedio" value={salary} set={setSalary} min={9000} max={50000} step={500} show={`$${num(salary, 0)}`} />
      </div>
    </div>
  );
}
