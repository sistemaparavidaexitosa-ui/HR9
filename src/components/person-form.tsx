"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addPeople, updatePerson } from "@/app/actions";
import type { Employee } from "@/lib/data";
import { Button, Field } from "./ui";

export function PersonForm({ person, onDone }: { person?: Employee; onDone: () => void }) {
  const [busy, start] = useTransition();
  const [f, setF] = useState({ name: person?.name ?? "", position: person?.position ?? "", area: person?.area ?? "", email: person?.email ?? "", curp: person?.curp ?? "", shift: person?.shift ?? "diurna", hours: String(person?.weekly_hours ?? 48), salary: String(person?.monthly_salary ?? ""), minor: person?.is_minor ?? false, exempt: person?.registry_exempt ?? false, active: person?.active ?? true });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const check = (k: "minor" | "exempt" | "active", text: string) => <label className="flex items-center gap-3 text-[15px]"><input type="checkbox" className="size-4.5 accent-brand" checked={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />{text}</label>;
  return <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => {
    const data = { name: f.name, position: f.position, area: f.area, email: f.email, curp: f.curp, shift: f.shift as Employee["shift"], weekly_hours: Number(f.hours), monthly_salary: f.salary === "" ? null : Number(f.salary), is_minor: f.minor, registry_exempt: f.exempt };
    const r = person ? await updatePerson(person.id, { ...data, active: f.active }) : await addPeople([data]);
    if (r.error) toast.error(r.error); else { toast.success(r.ok); onDone(); } }); }}>
    <Field label="Nombre completo"><input required minLength={2} className="field" value={f.name} onChange={set("name")} /></Field>
    <div className="grid grid-cols-2 gap-3"><Field label="Puesto"><input className="field" value={f.position} onChange={set("position")} /></Field><Field label="Área"><input className="field" value={f.area} onChange={set("area")} /></Field></div>
    <div className="grid grid-cols-2 gap-3"><Field label="Horas por semana"><input required type="number" min={1} max={100} step={0.5} className="field" value={f.hours} onChange={set("hours")} /></Field><Field label="Turno"><select className="field" value={f.shift} onChange={set("shift")}><option value="diurna">Diurno</option><option value="mixta">Mixto</option><option value="nocturna">Nocturno</option></select></Field></div>
    <Field label="Salario mensual" hint="Solo se usa para estimar horas extra"><input type="number" min={0} step="0.01" className="field" value={f.salary} onChange={set("salary")} /></Field>
    <Field label="CURP" hint="El registro electrónico debe incluirla"><input minLength={18} maxLength={18} className="field uppercase" value={f.curp} onChange={set("curp")} /></Field>
    <Field label="Correo"><input type="email" className="field" value={f.email} onChange={set("email")} /></Field>
    <div className="grid gap-3 border-t border-line pt-4">{check("exempt", "Exento del registro electrónico (dirección o confianza)")}{check("minor", "Es menor de 18 años")}{person && check("active", "Sigue en la empresa")}</div>
    <Button type="submit" look="brand" disabled={busy}>{person ? "Guardar cambios" : "Agregar persona"}</Button></form>;
}
