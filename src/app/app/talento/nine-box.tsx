"use client";
import { DndContext, DragOverlay, KeyboardSensor, MouseSensor, TouchSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { Flame } from "lucide-react";
import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { toast } from "sonner";
import { placeTalent } from "@/app/actions";
import { Sheet } from "@/components/sheet";
import { Avatar, LinkButton, Title } from "@/components/ui";
import type { Talent } from "@/lib/data";
import { num } from "@/lib/format";
import { BOX } from "@/lib/ninebox";

type P = { id: string; name: string; area: string; position: string; hours: number };
const tone: Record<number, string> = { 2: "bg-[#f1f3f7]", 3: "bg-[#eaeffb]", 4: "bg-[#dfe7fd]", 5: "bg-[#cfdbfd]", 6: "bg-[#bccdfc]" };

function Chip({ p, hot, onOpen, overlay }: { p: P; hot: boolean; onOpen?: () => void; overlay?: boolean }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: p.id, disabled: overlay });
  return <button ref={overlay ? undefined : setNodeRef} {...(overlay ? {} : { ...listeners, ...attributes })} type="button" onClick={onOpen} title={`${p.name}, ${p.position}`}
    className={`press flex max-w-full touch-manipulation items-center gap-1.5 rounded-full bg-card py-1 pl-1 pr-2.5 text-sm font-medium shadow-card ${overlay ? "scale-105 cursor-grabbing shadow-lift" : ""} ${isDragging ? "opacity-30" : ""}`}><Avatar name={p.name} size={24} /><span className="truncate">{p.name.split(" ").slice(0, 2).join(" ")}</span>{hot && <Flame className="size-3.5 shrink-0 text-triple" aria-label="Con sobrecarga" />}</button>;
}
function Cell({ id, children, count }: { id: string; children: React.ReactNode; count: number }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const [perf, pot] = id.split("-").map(Number);
  return <div ref={setNodeRef} className={`min-h-36 rounded-xl p-3 transition-shadow duration-150 ${tone[perf + pot]} ${isOver ? "shadow-[inset_0_0_0_2px_var(--color-brand)]" : ""}`}><div className="mb-2 flex justify-between gap-2 text-sm"><h3 className="font-semibold">{BOX[id].name}</h3><span className="tabular-nums text-soft">{count || ""}</span></div><div className="flex flex-wrap gap-1.5">{children}</div></div>;
}
export function NineBox({ people, talent, limit }: { people: P[]; talent: Talent[]; limit: number }) {
  const [, start] = useTransition(), [area, setArea] = useState(""), [active, setActive] = useState<P | null>(null), [sel, setSel] = useState<P | null>(null);
  const [placed, move] = useOptimistic(new Map(talent.map((t) => [t.employee_id, `${t.performance}-${t.potential}`])), (m, a: { id: string; box: string }) => new Map(m).set(a.id, a.box));
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }), useSensor(KeyboardSensor, { keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] } }));
  const list = useMemo(() => people.filter((p) => !area || p.area === area), [people, area]);
  const place = (id: string, box: string) => { if (placed.get(id) === box) return; start(async () => { move({ id, box }); const [a, b] = box.split("-").map(Number); const r = await placeTalent(id, a, b); if (r.error) toast.error(r.error); }); };
  const pending = list.filter((p) => !placed.has(p.id)), hot = (p: P) => p.hours > limit;
  const risk = list.filter((p) => hot(p) && ["3-3", "3-2", "2-3"].includes(placed.get(p.id) ?? ""));
  const chip = (p: P) => <Chip key={p.id} p={p} hot={hot(p)} onOpen={() => setSel(p)} />;
  return <>
    <Title sub="Arrastra a cada persona, o tócala para elegir su lugar. Los empleados no ven esta matriz." action={<select aria-label="Filtrar por área" value={area} onChange={(e) => setArea(e.target.value)} className="field w-auto pr-8"><option value="">Todas las áreas</option>{[...new Set(people.map((p) => p.area))].sort().map((a) => <option key={a}>{a}</option>)}</select>}>Matriz 9 box</Title>
    {risk.length > 0 && <p className="card mb-4 flex items-start gap-3 p-4 text-[15px]"><Flame className="mt-0.5 size-4.5 shrink-0 text-triple" aria-hidden /><span><span className="font-semibold">{risk.length} de tus mejores personas {risk.length === 1 ? "rebasa" : "rebasan"} las {limit} horas.</span> <span className="text-soft">Alivia primero su carga: {risk.slice(0, 3).map((p) => p.name).join(", ")}{risk.length > 3 && ` y ${risk.length - 3} más`}.</span></span></p>}
    <DndContext id="ninebox" sensors={sensors} onDragStart={(e) => setActive(people.find((p) => p.id === e.active.id) ?? null)} onDragCancel={() => setActive(null)} onDragEnd={(e: DragEndEvent) => { setActive(null); if (e.over) place(String(e.active.id), String(e.over.id)); }}>
      {pending.length > 0 && <section className="card mb-4 p-4"><h2 className="mb-2 text-sm font-semibold">Por ubicar <span className="font-normal text-soft">{pending.length}</span></h2><div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto p-px">{pending.map(chip)}</div></section>}
      <div className="card p-3 sm:p-5"><div className="grid grid-cols-[20px_1fr] gap-2"><span className="self-center text-sm text-soft [writing-mode:vertical-rl] rotate-180 justify-self-center">Potencial</span>
        <div className="overflow-x-auto"><div className="grid min-w-[640px] grid-cols-3 gap-2">{[3, 2, 1].flatMap((y) => [1, 2, 3].map((x) => { const id = `${x}-${y}`, inside = list.filter((p) => placed.get(p.id) === id); return <Cell key={id} id={id} count={inside.length}>{inside.map(chip)}</Cell>; }))}</div></div>
        <span /><span className="text-center text-sm text-soft">Desempeño</span></div></div>
      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }}>{active && <Chip p={active} hot={hot(active)} overlay />}</DragOverlay>
    </DndContext>
    <Sheet open={Boolean(sel)} onOpenChange={(o) => !o && setSel(null)} title={sel?.name ?? ""}>{sel && <><p className="text-[15px] text-soft">{sel.position}, {sel.area}. {num(sel.hours)} h por semana{hot(sel) && `, ${num(sel.hours - limit)} sobre el límite`}.</p>
      <h3 className="mb-2 mt-6 text-sm font-medium">Ubicación</h3><div className="grid grid-cols-3 gap-2">{[3, 2, 1].flatMap((y) => [1, 2, 3].map((x) => { const id = `${x}-${y}`, on = placed.get(sel.id) === id; return <button key={id} type="button" aria-pressed={on} onClick={() => place(sel.id, id)} className={`press min-h-16 rounded-xl p-2 text-sm font-medium ${on ? "bg-brand text-white" : tone[x + y]}`}>{BOX[id].name}</button>; }))}</div><p className="mt-2 text-sm text-soft">Hacia la derecha sube el desempeño; hacia arriba, el potencial.</p>
      {placed.has(sel.id) && <p className="mt-5 rounded-xl bg-canvas p-4 text-[15px]">{BOX[placed.get(sel.id)!].hint}</p>}<LinkButton href={`/app/personas/${sel.id}`} look="quiet" className="mt-5 w-full">Ver perfil</LinkButton></>}</Sheet></>;
}
