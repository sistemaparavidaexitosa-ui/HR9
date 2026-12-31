import { dayLabel, duration, hhmm } from "@/lib/format";
import type { Session } from "@/lib/time";

export function SessionList({ sessions, tz }: { sessions: Session[]; tz: string }) {
  if (!sessions.length) return <p className="py-4 text-[15px] text-soft">Todavía no hay registros en las últimas dos semanas.</p>;
  return <ul className="divide-y divide-line">{[...sessions].reverse().map((s) => <li key={s.start} className="flex items-center justify-between gap-3 py-2.5 text-[15px] tabular-nums"><span><span className="font-medium">{dayLabel(s.day)}</span>{s.corrected && <span className="ml-2 text-sm text-soft">Corregido</span>}<span className="block text-sm text-soft">{hhmm(s.start, tz)} a {s.end ? hhmm(s.end, tz) : s.missingOut ? "sin salida" : "ahora"}</span></span><span>{s.missingOut ? "Incompleto" : duration(s.workedMs / 36e5)}</span></li>)}</ul>;
}
