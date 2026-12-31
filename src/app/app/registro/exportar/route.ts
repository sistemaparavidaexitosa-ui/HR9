import type { NextRequest } from "next/server";
import { registry } from "@/lib/registry";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const data = await registry(q.get("desde"), q.get("hasta"), q.get("persona"));
  if (!data) return new Response("Rango de fechas no válido", { status: 400 });
  const file = `registro-jornada-${data.desde}-${data.hasta}`;
  const headers = (type: string, ext: string) => ({ "Content-Type": type, "Content-Disposition": `attachment; filename="${file}.${ext}"`, "Cache-Control": "no-store" });
  if (q.get("formato") === "json") return new Response(JSON.stringify(data, null, 2), { headers: headers("application/json; charset=utf-8", "json") });
  // Prefijo contra fórmulas inyectadas al abrir en Excel.
  const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replaceAll('"', '""')}"`; };
  const rows = data.registros.map((r) => ({ empleador: data.empleador, rfc: data.rfc, ...r }));
  const cols = ["empleador", "rfc", "trabajador", "curp", "puesto", "fecha", "inicio", "fin", "descanso_min", "horas_ordinarias", "horas_extraordinarias", "incidencias"] as const;
  return new Response("\ufeff" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n"), { headers: headers("text/csv; charset=utf-8", "csv") });
}
