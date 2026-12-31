"use client";
import { X } from "lucide-react";
import type React from "react";
import type { ReactNode } from "react";
import { Drawer } from "vaul";

export function Sheet({ open, onOpenChange, title, trigger, children }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; trigger?: ReactNode; children: ReactNode }) {
  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} direction="right" handleOnly>
      {trigger}
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-ink/30" />
        <Drawer.Content aria-describedby={undefined} style={{ "--initial-transform": "calc(100% + 8px)" } as React.CSSProperties} className="sheet fixed inset-y-2 right-2 z-50 flex w-[calc(100%-16px)] max-w-[440px] flex-col rounded-2xl bg-card shadow-lift outline-none">
          <div className="flex items-center justify-between px-6 pb-2 pt-5"><Drawer.Title className="text-xl font-semibold tracking-tight">{title}</Drawer.Title><Drawer.Close aria-label="Cerrar" className="press -mr-2 grid size-10 place-items-center rounded-full text-soft hover:bg-wash"><X className="size-5" /></Drawer.Close></div>
          <div className="flex-1 overflow-y-auto px-6 pb-6 pt-3">{children}</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
