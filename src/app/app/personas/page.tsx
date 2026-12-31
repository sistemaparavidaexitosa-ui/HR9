import type { Metadata } from "next";
import { admin, all, employees } from "@/lib/data";
import { Directory } from "./directory";

export const metadata: Metadata = { title: "Personas" };
export default async function Page() {
  const { supabase, company } = await admin();
  const [people, invites] = await Promise.all([employees(), all<{ employee_id: string; accepted_at: string | null }>((a, b) => supabase.from("invites").select("employee_id,accepted_at").eq("company_id", company.id).order("employee_id").range(a, b))]);
  return <Directory people={people} joined={invites.filter((i) => i.accepted_at).map((i) => i.employee_id)} />;
}
