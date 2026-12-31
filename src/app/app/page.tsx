import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { Transition } from "@/lib/ai-schemas";
import { admin, employees } from "@/lib/data";
import { aiReady } from "@/lib/deepseek";
import { addDays, localDay, monday, weekYear } from "@/lib/time";
import { Radar } from "./radar";

export const metadata: Metadata = { title: "Jornada" };
export const maxDuration = 60;
export default async function Page() {
  const { supabase, company } = await admin();
  const people = await employees();
  if (!people.length) redirect("/inicio");
  const { data } = await supabase.from("ai_reports").select("content").eq("company_id", company.id).eq("kind", "transition").order("created_at", { ascending: false }).limit(20);
  const plans: Record<number, Transition> = {};
  for (const r of data ?? []) { const c = r.content as Transition & { year: number }; plans[c.year] ??= c; }
  const current = weekYear(monday(addDays(localDay(new Date(), company.timezone), 0)));
  return <Radar people={people} plans={plans} aiReady={aiReady()} initialYear={Math.min(2030, Math.max(2027, current))} />;
}
