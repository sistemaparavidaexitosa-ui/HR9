import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const styles = {
  primary: "bg-ink text-white hover:bg-[#262b36]",
  brand: "bg-brand text-white hover:bg-[#2646cc]",
  quiet: "bg-card text-ink shadow-card hover:bg-wash",
  ghost: "text-soft hover:bg-wash hover:text-ink",
};
type Look = { look?: keyof typeof styles; small?: boolean };
export const btn = ({ look = "primary", small }: Look = {}) =>
  `press inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-medium disabled:opacity-50 ${small ? "h-9 rounded-[10px] px-3 text-sm" : "h-11 rounded-xl px-4.5 text-[15px]"} ${styles[look]}`;

export function Button({ look, small, className = "", ...p }: ComponentProps<"button"> & Look) {
  return <button type="button" {...p} className={`${btn({ look, small })} ${className}`} />;
}
export function LinkButton({ look, small, className = "", ...p }: ComponentProps<typeof Link> & Look) {
  return <Link {...p} className={`${btn({ look, small })} ${className}`} />;
}
export function Logo() {
  return (
    <span className="flex items-center gap-2 text-[17px] font-semibold tracking-tight">
      <svg viewBox="0 0 32 32" className="size-7" aria-hidden><rect width="32" height="32" rx="9" fill="#12151c" /><rect x="7" y="9" width="18" height="4" rx="2" fill="#fff" opacity=".45" /><rect x="7" y="17" width="13" height="4" rx="2" fill="#fff" /><rect x="21.5" y="6" width="2" height="20" rx="1" fill="#6f8cff" /></svg>
      Cuarenta
    </span>
  );
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-medium">{label}</span>{children}{hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}</label>;
}
export function Title({ children, sub, action }: { children: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-[26px] font-semibold leading-tight tracking-tight">{children}</h1>{sub && <p className="mt-1 max-w-[62ch] text-[15px] text-soft">{sub}</p>}</div>
      {action}
    </header>
  );
}
export function Avatar({ name, size = 36 }: { name: string; size?: number }) {
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.36 }} className="grid shrink-0 place-items-center rounded-full bg-tint font-semibold text-[#2341b8]">{initials}</span>;
}
