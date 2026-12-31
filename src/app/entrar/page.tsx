import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/ui";
import { db } from "@/lib/supabase/server";
import { AuthForm } from "./form";

export const metadata: Metadata = { title: "Entrar" };
export default async function Page({ searchParams }: { searchParams: Promise<{ crear?: string; next?: string }> }) {
  const { crear, next } = await searchParams;
  const { data } = await (await db()).auth.getUser();
  if (data.user && !next) redirect("/app");
  return <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col justify-center gap-8 px-5 py-10"><Link href="/" className="self-center"><Logo /></Link><AuthForm create={Boolean(crear)} next={next ?? ""} /></main>;
}
