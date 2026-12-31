"use client";
import { RULES, YEARS } from "@/lib/jornada";

export function YearTabs({ year, onChange }: { year: number; onChange: (y: number) => void }) {
  const i = YEARS.indexOf(year as (typeof YEARS)[number]);
  return (
    <div role="radiogroup" aria-label="Año" className="relative grid grid-cols-5 rounded-2xl bg-wash p-1">
      <span aria-hidden className="absolute inset-y-1 left-1 w-[calc((100%-8px)/5)] rounded-xl bg-card shadow-card transition-transform duration-250 ease-in-out-strong" style={{ transform: `translateX(${i * 100}%)` }} />
      {YEARS.map((y) => (
        <button key={y} type="button" role="radio" aria-checked={y === year} onClick={() => onChange(y)}
          className={`relative rounded-xl px-2 py-2 text-center transition-colors duration-150 sm:px-4 ${y === year ? "text-ink" : "text-soft hover:text-ink"}`}>
          <span className="block text-sm font-semibold tabular-nums">{y}</span><span className="block text-xs tabular-nums">{RULES[y].weekly} h</span>
        </button>
      ))}
    </div>
  );
}
