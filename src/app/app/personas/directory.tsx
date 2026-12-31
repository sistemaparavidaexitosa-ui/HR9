"use client";
import { Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ImportPeople } from "@/components/import-people";
import { PersonForm } from "@/components/person-form";
import { Sheet } from "@/components/sheet";
import { Avatar, Button, Title } from "@/components/ui";
import type { Employee } from "@/lib/data";
import { num } from "@/lib/format";

export function Directory({ people, joined }: { people: Employee[]; joined: string[] }) {
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), [many, setMany] = useState(false);
  const has = useMemo(() => new Set(joined), [joined]);
  const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const list = people.filter((p) => norm(`${p.name} ${p.position} ${p.area}`).includes(norm(q)));
  return <>
    <Title sub={`${people.length} personas activas, ${joined.length} con acceso a su portal`} action={<Button look="brand" onClick={() => setOpen(true)}><UserPlus className="size-4" />Agregar</Button>}>Personas</Title>
    <label className="relative block"><Search className="absolute left-3.5 top-3.5 size-4 text-soft" aria-hidden /><input aria-label="Buscar" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca por nombre, puesto o área" className="field pl-10" /></label>
    <ul className="card mt-4 divide-y divide-line overflow-hidden">{list.map((p) => <li key={p.id}><Link href={`/app/personas/${p.id}`} className="grid grid-cols-[36px_1fr_auto] items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-canvas sm:grid-cols-[36px_1.4fr_1fr_90px_150px]"><Avatar name={p.name} /><span className="min-w-0"><span className="block truncate font-medium">{p.name}</span><span className="block truncate text-sm text-soft">{p.position}</span></span><span className="hidden truncate text-[15px] text-soft sm:block">{p.area}</span><span className="text-right text-[15px] tabular-nums">{num(p.weekly_hours)} h</span><span className="hidden text-right text-sm text-soft sm:block">{has.has(p.id) ? "Con acceso" : "Falta invitar"}</span></Link></li>)}
      {!list.length && <li className="px-4 py-10 text-center text-soft">Nadie coincide con “{q}”</li>}</ul>
    <Sheet open={open} onOpenChange={setOpen} title={many ? "Agregar varias personas" : "Agregar persona"}>
      {many ? <ImportPeople onDone={() => setOpen(false)} /> : <PersonForm onDone={() => setOpen(false)} />}
      <Button look="ghost" className="mt-3 w-full" onClick={() => setMany(!many)}>{many ? "Agregar solo una" : "Pegar una lista de Excel"}</Button>
    </Sheet></>;
}
