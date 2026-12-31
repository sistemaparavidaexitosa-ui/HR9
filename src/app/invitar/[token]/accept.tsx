"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { acceptInvite, signOut } from "@/app/actions";
import { Button } from "@/components/ui";

export function Accept({ token, email }: { token: string; email: string }) {
  const [busy, start] = useTransition();
  return <><Button look="brand" disabled={busy} onClick={() => start(async () => { const r = await acceptInvite(token); if (r?.error) toast.error(r.error); })}>Aceptar invitación</Button><p className="text-center text-sm text-soft">Entraste como {email}. <button className="underline underline-offset-2" onClick={() => signOut()}>Salir</button></p></>;
}
