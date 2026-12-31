"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { createCompany, sample } from "@/app/actions";
import { ImportPeople } from "@/components/import-people";
import { Button, Field } from "@/components/ui";
import { REGISTRY_START } from "@/lib/jornada";

export function Setup({ step: initial }: { step: number }) {
  const router = useRouter();
  const [step, setStep] = useState(initial), [name, setName] = useState(""), [size, setSize] = useState("51-250");
  const [busy, start] = useTransition();
  if (step === 1) return (
    <form className="rise mt-12" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await createCompany(name, size); if (r.error) toast.error(r.error); else setStep(2); }); }}>
      <h1 className="text-3xl font-semibold tracking-tight">¿Cómo se llama tu empresa?</h1>
      <div className="mt-8 grid gap-6">
        <Field label="Nombre"><input autoFocus required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="field" /></Field>
        <fieldset><legend className="mb-1.5 text-sm font-medium">Personas en el centro de trabajo</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.keys(REGISTRY_START).map((s) => <label key={s} className={`press grid h-12 place-items-center rounded-xl text-[15px] font-medium tabular-nums focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand ${s === size ? "bg-ink text-white" : "bg-card shadow-card hover:bg-wash"}`}><input type="radio" name="size" className="sr-only" checked={s === size} onChange={() => setSize(s)} />{s === "251+" ? "251 o más" : s.replace("-", " a ")}</label>)}</div>
          <p className="mt-3 text-[15px] text-soft" aria-live="polite">{REGISTRY_START[size] ? `El registro electrónico será obligatorio para ti desde el ${REGISTRY_START[size]}.` : "Estás exento del registro electrónico, pero los límites de jornada sí te aplican."}</p>
        </fieldset>
        <Button type="submit" look="brand" className="justify-self-start" disabled={busy}>{busy ? "Creando…" : "Continuar"}</Button>
      </div>
    </form>
  );
  return (
    <div className="rise mt-12"><h1 className="text-3xl font-semibold tracking-tight">Agrega a tu equipo</h1><p className="mb-8 mt-2 text-[15px] text-soft">Las áreas y puestos se arman solos con tu lista.</p>
      <ImportPeople onDone={() => router.push("/app")} extra={<Button look="ghost" disabled={busy} onClick={() => start(async () => { const r = await sample("load"); if (r.error) toast.error(r.error); else router.push("/app"); })}>{busy ? "Cargando…" : "Explorar con datos de ejemplo"}</Button>} />
    </div>
  );
}
