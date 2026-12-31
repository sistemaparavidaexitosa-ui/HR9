"use client";
import { Copy, MessageCircle, Pencil, Sparkles } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { growthPlan, placeTalent, renewInvite, setRole, type Result } from "@/app/actions";
import { PersonForm } from "@/components/person-form";
import { Sheet } from "@/components/sheet";
import { Button } from "@/components/ui";
import type { Growth } from "@/lib/ai-schemas";
import type { Employee, Talent } from "@/lib/data";

const show = (r: Result) => (r.error ? toast.error(r.error) : toast.success(r.ok));
export function EditPerson({ person }: { person: Employee }) {
  const [open, setOpen] = useState(false);
  return <><Button look="quiet" onClick={() => setOpen(true)}><Pencil className="size-4" />Editar</Button><Sheet open={open} onOpenChange={setOpen} title="Editar perfil"><PersonForm person={person} onDone={() => setOpen(false)} /></Sheet></>;
}
export function GrowthPanel({ id, talent, box, growth, aiReady }: { id: string; talent: Talent | null; box: { name: string; hint: string } | null; growth: Growth | null; aiReady: boolean }) {
  const [busy, start] = useTransition(), [note, setNote] = useState(talent?.note ?? "");
  return <section className="card p-5 sm:p-6"><h2 className="text-lg font-semibold">Talento</h2>
    {!talent || !box ? <><p className="mt-1 text-[15px] text-soft">Aún no está en la matriz 9 box.</p><Link href="/app/talento" className="mt-3 inline-block text-[15px] font-medium text-brand hover:underline">Ubicar en la matriz</Link></> : <>
      <div className="mt-4 flex items-center gap-4"><MiniBox perf={talent.performance} pot={talent.potential} /><div><p className="font-semibold">{box.name}</p><p className="text-[15px] leading-snug text-soft">{box.hint}</p></div></div>
      <label className="mt-5 block"><span className="mb-1.5 block text-sm font-medium">Evidencia</span><textarea rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Hechos que respaldan esta posición" className="field h-auto py-3" /></label>
      {note !== (talent.note ?? "") && <Button small className="mt-2" disabled={busy} onClick={() => start(async () => { show(await placeTalent(id, talent.performance, talent.potential, note)); })}>Guardar evidencia</Button>}
      {growth && <div className="rise mt-5 border-t border-line pt-5"><p className="text-[15px] leading-relaxed">{growth.lectura}</p><ol className="mt-3 grid gap-3">{growth.acciones.map((a, i) => <li key={i} className="text-[15px]"><span className="block text-sm text-soft">{a.plazo}</span>{a.accion}</li>)}</ol><p className="mt-4 rounded-xl bg-canvas p-3 text-[15px]"><span className="font-medium">Para abrir la conversación:</span> {growth.pregunta}</p></div>}
      {aiReady && <Button look="quiet" className="mt-5 w-full" disabled={busy} onClick={() => start(async () => { show(await growthPlan(id)); })}><Sparkles className="size-4" />{busy ? "Preparando…" : growth ? "Preparar otro plan" : "Preparar plan con IA"}</Button>}
      <p className="mt-3 text-sm text-soft">Solo RH ve esta sección.</p></>}</section>;
}
function MiniBox({ perf, pot }: { perf: number; pot: number }) {
  return <div aria-hidden className="grid shrink-0 grid-cols-3 gap-0.5">{[3, 2, 1].flatMap((y) => [1, 2, 3].map((x) => <i key={`${x}${y}`} className={`size-4 rounded-[4px] ${x === perf && y === pot ? "bg-brand" : "bg-wash"}`} />))}</div>;
}
export function Access({ id, name, company, token, expired, joined, role }: { id: string; name: string; company: string; token: string | null; expired: boolean; joined: boolean; role: string | null }) {
  const [busy, start] = useTransition();
  const url = () => `${location.origin}/invitar/${token}`;
  return <section className="card p-5 sm:p-6"><h2 className="text-lg font-semibold">Acceso</h2>
    {joined ? <><p className="mt-1 text-[15px] text-soft">{role === "admin" ? "Ya entra a su portal y al panel de RH." : "Ya entra a su portal."}</p><Button look="quiet" small className="mt-4" disabled={busy} onClick={() => start(async () => { show(await setRole(id, role === "admin" ? "employee" : "admin")); })}>{role === "admin" ? "Quitar acceso de RH" : "Dar acceso de RH"}</Button></>
      : expired || !token ? <><p className="mt-1 text-[15px] text-soft">Su enlace venció.</p><Button look="quiet" small className="mt-4" disabled={busy} onClick={() => start(async () => { const r = await renewInvite(id); if (r.error) toast.error(r.error); else toast.success("Enlace nuevo listo"); })}>Crear enlace nuevo</Button></>
      : <><p className="mt-1 text-[15px] text-soft">Compártele su enlace personal. Vence a los 30 días.</p><div className="mt-4 flex flex-wrap gap-2"><Button small look="brand" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Hola, ${name.split(" ")[0]}. Este es tu acceso a ${company} para registrar tu jornada: ${url()}`)}`, "_blank", "noopener")}><MessageCircle className="size-4" />WhatsApp</Button><Button small look="quiet" onClick={async () => { try { await navigator.clipboard.writeText(url()); toast.success("Enlace copiado"); } catch { toast.error("No se pudo copiar"); } }}><Copy className="size-4" />Copiar enlace</Button></div></>}</section>;
}
