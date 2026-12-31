"use client";
import { Download, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addIncident, resolveCorrection } from "@/app/actions";
import { Sheet } from "@/components/sheet";
import { Button, Field, btn } from "@/components/ui";
import type { Correction } from "@/lib/data";
import { INCIDENT, KIND } from "@/lib/format";

export function ExportButton({ from: f, to: t, today, missing }: { from: string; to: string; today: string; missing: boolean }) {
  const [open, setOpen] = useState(false), [from, setFrom] = useState(f), [to, setTo] = useState(t);
  const q = `desde=${from}&hasta=${to}`, ok = from && to && from <= to;
  return <><Button onClick={() => { setFrom(f); setTo(t); setOpen(true); }}><Download className="size-4" />Exportar</Button>
    <Sheet open={open} onOpenChange={setOpen} title="Exportar registro"><div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3"><Field label="Desde"><input type="date" max={today} className="field" value={from} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="Hasta"><input type="date" max={today} className="field" value={to} onChange={(e) => setTo(e.target.value)} /></Field></div>
      {missing && <p className="rounded-xl bg-canvas p-3 text-sm text-soft">Falta el RFC de tu empresa y la autoridad lo pide. Agrégalo en el menú de tu empresa, arriba a la derecha.</p>}
      <div className={`grid gap-2 ${ok ? "" : "pointer-events-none opacity-50"}`}><a className={btn({ look: "brand" })} href={`/app/registro/documento?${q}`} target="_blank">Abrir para PDF</a><a className={btn({ look: "quiet" })} href={`/app/registro/exportar?${q}&formato=csv`}>Descargar CSV</a><a className={btn({ look: "quiet" })} href={`/app/registro/exportar?${q}&formato=json`}>Descargar JSON</a></div>
      <p className="text-sm text-soft">Son los formatos y campos que piden las disposiciones de la STPS del 16 de diciembre de 2026.</p>
    </div></Sheet></>;
}
export function IncidentButton({ people, today }: { people: { id: string; name: string }[]; today: string }) {
  const [open, setOpen] = useState(false), [who, setWho] = useState(""), [kind, setKind] = useState("vacaciones"), [a, setA] = useState(today), [b, setB] = useState(today), [busy, start] = useTransition();
  return <><Button look="quiet" onClick={() => setOpen(true)}><Plus className="size-4" />Incidencia</Button>
    <Sheet open={open} onOpenChange={setOpen} title="Agregar incidencia"><form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await addIncident(who, kind, a, b); if (r.error) toast.error(r.error); else { toast.success(r.ok); setOpen(false); } }); }}>
      <Field label="Persona"><select required className="field" value={who} onChange={(e) => setWho(e.target.value)}><option value="">Elige a alguien</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
      <Field label="Tipo"><select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(INCIDENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-3"><Field label="Desde"><input required type="date" className="field" value={a} onChange={(e) => { setA(e.target.value); if (e.target.value > b) setB(e.target.value); }} /></Field><Field label="Hasta"><input required type="date" min={a} className="field" value={b} onChange={(e) => setB(e.target.value)} /></Field></div>
      <Button type="submit" look="brand" disabled={busy}>Guardar incidencia</Button></form></Sheet></>;
}
export function Requests({ items, tz }: { items: (Correction & { name: string })[]; tz: string }) {
  const [busy, start] = useTransition();
  const act = (id: string, ok: boolean) => start(async () => { const r = await resolveCorrection(id, ok); if (r.error) toast.error(r.error); else toast.success(r.ok); });
  return <section className="card mb-6 p-5 sm:p-7"><h2 className="text-lg font-semibold">Correcciones por revisar</h2><ul className="mt-2">{items.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 last:border-0 last:pb-0"><div className="min-w-0"><p className="text-[15px]"><span className="font-medium">{c.name}</span> {c.event_id ? "cambia" : "agrega"} {KIND[c.kind].toLowerCase()} a {new Intl.DateTimeFormat("es-MX", { timeZone: tz, dateStyle: "medium", timeStyle: "short" }).format(new Date(c.at))}</p><p className="text-[15px] text-soft">{c.reason}</p></div><div className="flex gap-2"><Button small look="ghost" disabled={busy} onClick={() => act(c.id, false)}>Rechazar</Button><Button small look="brand" disabled={busy} onClick={() => act(c.id, true)}>Aprobar</Button></div></li>)}</ul></section>;
}
