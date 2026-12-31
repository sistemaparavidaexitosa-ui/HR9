import "server-only";
import type { z } from "zod";

export const aiReady = () => Boolean(process.env.DEEPSEEK_API_KEY);

export async function askJson<T>(schema: z.ZodType<T>, system: string, payload: unknown): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const res = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
        thinking: { type: "disabled" },
        response_format: { type: "json_object" },
        max_tokens: 2500,
        messages: [{ role: "system", content: system }, { role: "user", content: JSON.stringify(payload) }],
      }),
      signal: AbortSignal.timeout(25_000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("DeepSeek", res.status, (await res.text()).slice(0, 300));
      throw new Error(res.status === 402 ? "La cuenta de DeepSeek no tiene saldo" : "La IA no respondió. Intenta de nuevo");
    }
    const text: string = (await res.json()).choices?.[0]?.message?.content ?? "";
    try { return schema.parse(JSON.parse(text)); } catch { /* DeepSeek puede devolver contenido vacío; se reintenta una vez. */ }
  }
  throw new Error("La IA devolvió una respuesta incompleta. Intenta de nuevo");
}
