import { activeEvents, type TimeEvent } from "./time";
const local = (t: string | number, tz: string) => new Intl.DateTimeFormat("sv-SE", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(t)).replace(" ", "T");
export const localNow = (tz: string) => local(Date.now(), tz);
export const eventOptions = (events: TimeEvent[], tz: string) => activeEvents(events).reverse().slice(0, 60).map((e) => ({ id: e.id, kind: e.kind, local: local(e.at, tz) }));
