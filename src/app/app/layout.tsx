import Link from "next/link";
import { CompanyMenu } from "@/components/company-menu";
import { Nav } from "@/components/nav";
import { Logo } from "@/components/ui";
import { admin } from "@/lib/data";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { supabase, company, employeeId } = await admin();
  const { count } = await supabase.from("corrections").select("id", { count: "exact", head: true }).eq("status", "pending").eq("company_id", company.id);
  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-line bg-canvas"><div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5"><Link href="/app" aria-label="Cuarenta"><Logo /></Link><Nav pending={count ?? 0} /><CompanyMenu company={company} hasProfile={Boolean(employeeId)} /></div></header>
      {company.is_sample && <p className="no-print border-b border-line bg-tint px-5 py-2 text-center text-sm text-[#2341b8]">Estás viendo personas ficticias. Bórralas desde el menú de tu empresa cuando quieras empezar.</p>}
      <main className="mx-auto max-w-6xl px-5 pb-28 pt-8 sm:pb-16">{children}</main>
    </>
  );
}
