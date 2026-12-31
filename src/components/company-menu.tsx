"use client";
import { useState, useTransition } from "react";
import { Drawer } from "vaul";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { sample, signOut, updateCompany } from "@/app/actions";
import type { Company } from "@/lib/data";
import { Sheet } from "./sheet";
import { Button, Field } from "./ui";

export function CompanyMenu({ company, hasProfile }: { company: Company; hasProfile: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false), [busy, start] = useTransition();
  const [name, setName] = useState(company.name), [rfc, setRfc] = useState(company.rfc ?? ""), [size, setSize] = useState(company.size_band);
  return (
    <Sheet open={open} onOpenChange={setOpen} title="Empresa" trigger={<Drawer.Trigger className="press max-w-44 truncate rounded-[10px] px-3 py-2 text-[15px] font-medium hover:bg-wash">{company.name}</Drawer.Trigger>}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); start(async () => { const r = await updateCompany(name, rfc, size); if (r.error) toast.error(r.error); else { toast.success(r.ok); setOpen(false); } }); }}>
        <Field label="Nombre o razón social"><input className="field" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="RFC" hint="La autoridad lo pide en el registro de jornada"><input className="field uppercase" value={rfc} onChange={(e) => setRfc(e.target.value)} maxLength={13} /></Field>
        <Field label="Personas en el centro de trabajo"><select className="field" value={size} onChange={(e) => setSize(e.target.value)}>{["1-10", "11-50", "51-250", "251+"].map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Button type="submit" look="brand" disabled={busy}>Guardar</Button>
      </form>
      <div className="mt-6 grid gap-2 border-t border-line pt-5">
        {hasProfile && <Button look="quiet" onClick={() => router.push("/yo")}>Ver mi jornada</Button>}
        {company.is_sample && <Button look="quiet" disabled={busy} onClick={() => start(async () => { const r = await sample("clear"); if (r.error) toast.error(r.error); else router.push("/inicio"); })}>Borrar ejemplo y agregar mi equipo</Button>}
        <Button look="ghost" onClick={() => signOut()}>Cerrar sesión</Button>
      </div>
    </Sheet>
  );
}
