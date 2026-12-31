"use client";
import { Coffee, LogIn, LogOut, Play } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { clock } from "@/app/actions";
import { Button } from "@/components/ui";

export function Clock({ state, workedMs, tz }: { state: "in" | "out" | "break"; workedMs: number; tz: string }) {
  const [now, setNow] = useState<number | null>(null), [base, setBase] = useState<{ t: number; w: number } | null>(null), [busy, start] = useTransition();
  useEffect(() => { setBase({ t: Date.now(), w: workedMs }); setNow(Date.now()); const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, [workedMs, state]);
  const go = (k: string, msg: string) => start(async () => { const r = await clock(k); if (r.error) toast.error(r.error); else toast.success(msg); });
  const s = Math.floor(((base?.w ?? workedMs) + (state === "in" && base && now ? now - base.t : 0)) / 1000), two = (n: number) => String(n).padStart(2, "0");
  const time = now ? new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now) : "--:--";
  return <section className="card p-6 text-center shadow-lift"><p className="text-[15px] text-soft">{state === "out" ? "Hora actual" : state === "in" ? "Trabajando" : "En descanso"}</p>
    <p className="mt-1 text-[60px] font-semibold leading-none tracking-tight tabular-nums">{state === "out" ? time : `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`}</p>
    <div className="mt-6 grid gap-2">{state === "out" && <Button look="brand" className="h-14 text-lg" disabled={busy} onClick={() => go("in", "Entrada registrada")}><LogIn className="size-5" />Registrar entrada</Button>}
      {state === "in" && <div className="grid grid-cols-2 gap-2"><Button look="quiet" className="h-14" disabled={busy} onClick={() => go("break_start", "Buen descanso")}><Coffee className="size-5" />Descanso</Button><Button className="h-14" disabled={busy} onClick={() => go("out", "Salida registrada")}><LogOut className="size-5" />Salida</Button></div>}
      {state === "break" && <Button look="brand" className="h-14 text-lg" disabled={busy} onClick={() => go("break_end", "De vuelta")}><Play className="size-5" />Terminar descanso</Button>}</div></section>;
}
