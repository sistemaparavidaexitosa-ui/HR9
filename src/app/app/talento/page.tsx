import type { Metadata } from "next";
import { admin, all, employees, type Talent } from "@/lib/data";
import { ruleFor } from "@/lib/jornada";
import { addDays, localDay, monday, weekYear } from "@/lib/time";
import { NineBox } from "./nine-box";

export const metadata: Metadata = { title: "Talento" };
export default async function Page() {
  const { supabase, company } = await admin();
  const [people, talent] = await Promise.all([employees(), all<Talent>((a, b) => supabase.from("talent").select("employee_id,performance,potential,note").eq("company_id", company.id).order("employee_id").range(a, b))]);
  const limit = ruleFor(weekYear(monday(addDays(localDay(new Date(), company.timezone), 0)))).weekly;
  return <NineBox people={people.map(({ id, name, area, position, weekly_hours }) => ({ id, name, area, position, hours: weekly_hours }))} talent={talent} limit={limit} />;
}
