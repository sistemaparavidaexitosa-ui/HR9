import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { growthSchema } from "./ai-schemas";
import { askJson } from "./deepseek";

const reply = (content: string) => new Response(JSON.stringify({ choices: [{ message: { content } }] }));
const good = JSON.stringify({ lectura: "a", acciones: [{ plazo: "30 días", accion: "b" }], pregunta: "c" });
afterEach(() => vi.unstubAllGlobals());

it("reintenta cuando DeepSeek devuelve contenido vacío", async () => {
  const f = vi.fn().mockResolvedValueOnce(reply("   ")).mockResolvedValueOnce(reply(good));
  vi.stubGlobal("fetch", f);
  await expect(askJson(growthSchema, "json", {})).resolves.toMatchObject({ pregunta: "c" });
  expect(f).toHaveBeenCalledTimes(2);
});
it("explica cuando no hay saldo", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("", { status: 402 })));
  await expect(askJson(growthSchema, "json", {})).rejects.toThrow("saldo");
});
