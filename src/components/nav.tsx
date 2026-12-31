"use client";
import { Clock3, Grid3x3, Scale, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [["/app", "Jornada", Scale], ["/app/registro", "Registro", Clock3], ["/app/personas", "Personas", UsersRound], ["/app/talento", "Talento", Grid3x3]] as const;
export function Nav({ pending }: { pending: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-line bg-card pb-[env(safe-area-inset-bottom)] sm:static sm:flex sm:gap-1 sm:border-0 sm:bg-transparent sm:pb-0">
      {items.map(([href, label, Icon]) => {
        const on = href === "/app" ? path === href : path.startsWith(href);
        return <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`press relative flex flex-col items-center gap-1 py-2 text-xs font-medium sm:flex-row sm:gap-2 sm:rounded-[10px] sm:px-3 sm:text-[15px] ${on ? "text-ink sm:bg-wash" : "text-soft hover:text-ink"}`}><Icon className="size-5 sm:size-4" aria-hidden />{label}{href === "/app/registro" && pending > 0 && <span className="absolute right-4 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-xs tabular-nums text-white sm:static" aria-label={`${pending} solicitudes`}>{pending}</span>}</Link>;
      })}
    </nav>
  );
}
