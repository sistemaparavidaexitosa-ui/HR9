import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { db } from "@/lib/supabase/server";
import { Setup } from "./setup";

export const metadata: Metadata = { title: "Configura tu empresa" };
export default async function Page() {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/entrar");
  const { data: m } = await supabase.from("memberships").select("role").eq("user_id", user.id).maybeSingle();
  if (m?.role === "employee") redirect("/yo");
  if (m) { const { count } = await supabase.from("employees").select("id", { count: "exact", head: true }); if (count) redirect("/app"); }
  return <main className="mx-auto max-w-[640px] px-5 py-10"><Logo /><Setup step={m ? 2 : 1} /></main>;
}
