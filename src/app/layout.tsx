import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Cuarenta: de 48 a 40 horas sin perder el control", template: "%s · Cuarenta" },
  description: "Calcula el impacto de la reducción de jornada, registra horas y desarrolla a tu equipo. Empieza hoy, sin hablar con ventas.",
};
export const viewport: Viewport = { themeColor: "#f7f8fa" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-MX" className={GeistSans.variable}>
      <body>{children}<Toaster position="top-center" toastOptions={{ style: { borderRadius: 14, fontFamily: "inherit" } }} /></body>
    </html>
  );
}
