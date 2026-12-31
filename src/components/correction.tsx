"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { requestCorrection } from "@/app/actions";
import { KIND } from "@/lib/format";
import { Sheet } from "./sheet";
import { Button, Field } from "./ui";

export type EventOption = { id: string; kind: string; local: string };
export function CorrectionButton({ employeeId, options, now, isAdmin }: { employeeId: string; options: EventOption[]; now: string; isAdmin?: boolean }) {
  const [open, setOpen] = useState(false), [ev, setEv] = useState(""), [kind, setKind] = useState("in"), [at, setAt] = useState(now), [reason, setReason] = useState(""), [busy, start] = useTransition();
  return <><Button look="quiet" small onClick={() => { setAt(now); setOpen(true); }}>Corregir registro</Button>
    <Sheet open={open} onOpenChange={setOpen} title="Corregir registro">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await requestCorrection(employeeId, ev || null, kind, at, reason); if (r.error) toast.error(r.error); else { toast.success(r.ok); setOpen(false); setEv(""); setReason(""); } }); }}>
        <Field label="¿Qué quieres corregir?"><select className="field" value={ev} onChange={(e) => { setEv(e.target.value); const o = options.find((x) => x.id === e.target.value); if (o) { setAt(o.local); setKind(o.kind); } }}><option value="">Agregar un registro que faltó</option>{options.map((o) => <option key={o.id} value={o.id}>{KIND[o.kind]}, {o.local.replace("T", " ")}</option>)}</select></Field>
        {!ev && <Field label="Tipo"><select className="field" value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>}
        <Field label="Hora correcta"><input type="datetime-local" required max={now} className="field" value={at} onChange={(e) => setAt(e.target.value)} /></Field>
        <Field label="Motivo"><textarea required minLength={3} maxLength={400} rows={3} className="field h-auto py-3" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Olvidé marcar mi salida" /></Field>
        <Button type="submit" look="brand" disabled={busy}>{isAdmin ? "Aplicar corrección" : "Enviar a RH"}</Button>
        <p className="text-sm text-soft">{isAdmin ? "El registro original no se borra. Queda en el historial junto con tu corrección." : "Tienes 15 días desde el registro para pedir una corrección."}</p>
      </form></Sheet></>;
}
