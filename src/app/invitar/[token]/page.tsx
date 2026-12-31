import type { Metadata } from "next";
import { Logo, LinkButton } from "@/components/ui";
import { db } from "@/lib/supabase/server";
import { Accept } from "./accept";

export const metadata: Metadata = { title: "Tu invitación", robots: { index: false }, referrer: "no-referrer" };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await db();
  const [{ data: { user } }, { data }] = await Promise.all([supabase.auth.getUser(), supabase.rpc("invite_info", { p_token: token })]);
  const info = data?.[0] as { company: string; person: string } | undefined;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col items-center justify-center gap-8 px-5"><Logo />
      <div className="card w-full p-6">
        {info ? <>
          <h1 className="text-2xl font-semibold tracking-tight">Hola, {info.person}</h1>
          <p className="mt-2 text-[15px] text-soft">{info.company} te invita a registrar tu jornada y consultar tus horas.</p>
          <div className="mt-6 grid gap-2">{user ? <Accept token={token} email={user.email ?? ""} /> : <><LinkButton look="brand" href={`/entrar?crear=1&next=/invitar/${token}`}>Crear mi acceso</LinkButton><LinkButton look="ghost" href={`/entrar?next=/invitar/${token}`}>Ya tengo cuenta</LinkButton></>}</div>
        </> : <><h1 className="text-2xl font-semibold tracking-tight">Este enlace ya no sirve</h1><p className="mt-2 text-[15px] text-soft">Se usó antes o venció. Pide uno nuevo a Recursos Humanos.</p><LinkButton className="mt-6 w-full" look="quiet" href="/entrar">Entrar a mi cuenta</LinkButton></>}
      </div>
    </main>
  );
}
