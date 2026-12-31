"use client";
import { FileUp } from "lucide-react";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { addPeople } from "@/app/actions";
import { money, num } from "@/lib/format";
import { parsePeople } from "@/lib/import";
import { Button, Field } from "./ui";

export function ImportPeople({ onDone, extra }: { onDone: () => void; extra?: ReactNode }) {
  const [text, setText] = useState(""), [hours, setHours] = useState(48);
  const [busy, start] = useTransition();
  const { people, found } = useMemo(() => parsePeople(text, hours || 48), [text, hours]);
  return (
    <div className="grid gap-4">
      <Field label="Pega tu lista desde Excel" hint="Reconoce nombre, puesto, área, correo, salario mensual, horas, turno y CURP. Solo el nombre es necesario.">
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={"Nombre\tPuesto\tÁrea\tSalario\tHoras\nAna Torres\tCajera\tTienda\t11000\t48"} className="field h-auto resize-y py-3 leading-relaxed" />
      </Field>
      <div className="flex flex-wrap items-end gap-3">
        <label className="press inline-flex h-11 items-center gap-2 rounded-xl bg-card px-4 text-[15px] font-medium shadow-card hover:bg-wash focus-within:outline-2 focus-within:outline-brand"><FileUp className="size-4" />Subir CSV
          <input type="file" accept=".csv,.tsv,.txt" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 2_000_000) return void toast.error("El archivo pasa de 2 MB"); const b = await f.arrayBuffer(); let t = new TextDecoder("utf-8").decode(b); if (t.includes("\ufffd")) t = new TextDecoder("windows-1252").decode(b); setText(t.replace(/^\ufeff/, "")); }} />
        </label>
        {!found.includes("weekly_hours") && <label className="flex h-11 items-center gap-2 text-[15px] text-soft">Todos trabajan<input type="number" min={1} max={100} value={hours} onChange={(e) => setHours(+e.target.value)} className="field w-20" />h por semana</label>}
      </div>
      {people.length > 0 && (
        <div className="rise overflow-x-auto rounded-xl shadow-card">
          <table className="w-full text-sm"><thead><tr className="border-b border-line text-left text-soft"><th className="px-3 py-2 font-medium">Nombre</th><th className="px-3 font-medium">Puesto</th><th className="px-3 font-medium">Área</th><th className="px-3 text-right font-medium">Horas</th><th className="px-3 text-right font-medium">Salario</th></tr></thead>
            <tbody>{people.slice(0, 4).map((p, i) => <tr key={i} className="border-b border-line last:border-0"><td className="px-3 py-2">{p.name}</td><td className="px-3">{p.position || "Sin puesto"}</td><td className="px-3">{p.area || "General"}</td><td className="px-3 text-right tabular-nums">{num(p.weekly_hours)}</td><td className="px-3 text-right tabular-nums">{p.monthly_salary ? money(p.monthly_salary) : "Sin dato"}</td></tr>)}</tbody></table>
          {people.length > 4 && <p className="border-t border-line px-3 py-2 text-sm text-soft">y {people.length - 4} más</p>}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button look="brand" disabled={busy || !people.length} onClick={() => start(async () => { const r = await addPeople(people); if (r.error) toast.error(r.error); else { toast.success(r.ok); onDone(); } })}>{busy ? "Agregando…" : people.length ? `Agregar ${people.length} ${people.length === 1 ? "persona" : "personas"}` : "Agregar personas"}</Button>
        {extra}
      </div>
    </div>
  );
}
