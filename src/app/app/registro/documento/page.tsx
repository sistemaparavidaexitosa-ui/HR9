import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { num } from "@/lib/format";
import { registry } from "@/lib/registry";
import { Print } from "./print";

export const metadata: Metadata = { title: "Registro de jornada" };
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const q = await searchParams, d = await registry(q.desde, q.hasta, q.persona);
  if (!d) notFound();
  return <div><div className="mb-6 flex items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-tight">Registro de jornada</h1><p className="mt-1 text-[15px]">{d.empleador}{d.rfc && `, RFC ${d.rfc}`}. Del {d.desde} al {d.hasta}. Hora de {d.zona_horaria}.</p></div><Print /></div>
    {d.registros.length ? <div className="overflow-x-auto"><table className="w-full text-sm tabular-nums"><thead><tr className="border-b border-ink text-left">{["Trabajador", "CURP", "Puesto", "Fecha", "Inicio", "Fin", "Descanso", "Ordinarias", "Extra", "Incidencias"].map((h) => <th key={h} className="py-1.5 pr-3 font-medium">{h}</th>)}</tr></thead><tbody>{d.registros.map((r, i) => <tr key={i} className="break-inside-avoid border-b border-line">{[r.trabajador, r.curp, r.puesto, r.fecha, r.inicio, r.fin, r.descanso_min ? `${r.descanso_min} min` : "", num(r.horas_ordinarias, 2), num(r.horas_extraordinarias, 2), r.incidencias].map((c, j) => <td key={j} className="py-1.5 pr-3">{c}</td>)}</tr>)}</tbody></table></div> : <p>No hay registros en estas fechas.</p>}</div>;
}
