"use client";
import { useActionState, useState } from "react";
import { signIn, type Result } from "@/app/actions";
import { Button, Field } from "@/components/ui";

export function AuthForm({ create, next }: { create: boolean; next: string }) {
  const [signup, setSignup] = useState(create);
  const [email, setEmail] = useState("");
  const [state, action, busy] = useActionState<Result, FormData>(signIn, {});
  return (
    <form action={action} className="card p-6">
      <h1 className="text-2xl font-semibold tracking-tight">{signup ? "Crea tu cuenta" : "Entra a tu cuenta"}</h1>
      <input type="hidden" name="mode" value={signup ? "signup" : "signin"} /><input type="hidden" name="next" value={next} />
      <div className="mt-6 grid gap-4">
        <Field label="Correo"><input name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="field" /></Field>
        <Field label="Contraseña" hint={signup ? "Mínimo 8 caracteres" : undefined}><input name="password" type="password" minLength={8} autoComplete={signup ? "new-password" : "current-password"} required className="field" /></Field>
        {state.error && <p role="alert" className="text-sm font-medium text-triple">{state.error}</p>}
        <Button type="submit" look="brand" disabled={busy}>{busy ? "Un momento…" : signup ? "Crear cuenta" : "Entrar"}</Button>
      </div>
      <button type="button" onClick={() => setSignup(!signup)} className="mt-5 w-full text-center text-[15px] text-soft hover:text-ink">{signup ? "Ya tengo cuenta" : "Crear una cuenta nueva"}</button>
    </form>
  );
}
