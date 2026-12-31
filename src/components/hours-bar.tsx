import { ruleFor, splitWeek } from "@/lib/jornada";
import { num } from "@/lib/format";

const SCALE = 64;
/** Horas de una semana contra el límite legal. La línea se mueve cuando cambia el año. */
export function HoursBar({ hours, year, tall }: { hours: number; year: number; tall?: boolean }) {
  const s = splitWeek(hours, year), limit = ruleFor(year).weekly;
  const pct = (h: number) => `${(Math.min(h, SCALE) / SCALE) * 100}%`;
  const over = s.triple + s.illegal;
  const tip = `${num(hours)} h: ${num(s.ordinary)} ordinarias${s.double ? `, ${num(s.double)} dobles` : ""}${s.triple ? `, ${num(s.triple)} triples` : ""}${s.illegal ? `, ${num(s.illegal)} sobre el máximo legal` : ""}. Límite ${limit} h`;
  const seg = "absolute inset-y-0 transition-[left,width] duration-300 ease-out-strong";
  return (
    <div role="img" aria-label={tip} title={tip} className={`relative w-full ${tall ? "h-5" : "h-3"}`}>
      <div className="absolute inset-0 rounded-[4px] bg-wash" />
      <div className={`${seg} left-0 rounded-[4px] bg-brand`} style={{ width: pct(s.ordinary) }} />
      <div className={`${seg} rounded-[4px] bg-double`} style={{ left: `calc(${pct(limit)} + 2px)`, width: s.double ? `calc(${pct(s.double)} - 2px)` : 0 }} />
      <div className={`${seg} rounded-[4px] bg-triple`} style={{ left: `calc(${pct(limit + s.double)} + 2px)`, width: over ? `calc(${pct(Math.min(over, SCALE - limit - s.double))} - 2px)` : 0 }} />
      <div className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-ink transition-[left] duration-300 ease-out-strong" style={{ left: pct(limit) }} />
    </div>
  );
}
export function HoursLegend() {
  const item = (c: string, t: string) => <span className="flex items-center gap-1.5"><i className={`size-2.5 rounded-[3px] ${c}`} />{t}</span>;
  return <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">{item("bg-brand", "Ordinarias")}{item("bg-double", "Dobles")}{item("bg-triple", "Triples o no permitidas")}<span className="flex items-center gap-1.5"><i className="h-3.5 w-0.5 bg-ink" />Límite legal</span></div>;
}
