import { z } from "zod";
export const transitionSchema = z.object({
  resumen: z.string(),
  acciones: z.array(z.object({ area: z.string(), titulo: z.string(), detalle: z.string(), horas: z.coerce.number().min(0), primer_paso: z.string() })).min(1).max(5),
});
export const growthSchema = z.object({
  lectura: z.string(),
  acciones: z.array(z.object({ plazo: z.string(), accion: z.string() })).min(1).max(4),
  pregunta: z.string(),
});
export type Transition = z.infer<typeof transitionSchema>;
export type Growth = z.infer<typeof growthSchema>;
