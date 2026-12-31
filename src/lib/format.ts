export const money = (n: number) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 }).format(n);
export const num = (n: number, d = 1) => new Intl.NumberFormat("es-MX", { maximumFractionDigits: d }).format(n);
export const hhmm = (at: string | null, tz: string) => at ? new Intl.DateTimeFormat("es-MX", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(at)) : "";
export const dayLabel = (day: string) => new Intl.DateTimeFormat("es-MX", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(day + "T12:00:00Z"));
export const duration = (h: number) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} min`; };
export const KIND: Record<string, string> = { in: "Entrada", out: "Salida", break_start: "Inicio de descanso", break_end: "Fin de descanso" };
export const INCIDENT: Record<string, string> = { vacaciones: "Vacaciones", incapacidad: "Incapacidad", permiso: "Permiso", comision: "Comisión de trabajo", falta_justificada: "Inasistencia justificada", falla_tecnica: "Falla técnica" };
