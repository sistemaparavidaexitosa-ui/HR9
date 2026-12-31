import { ArrowRight } from "lucide-react";
import { Calculator } from "@/components/calculator";
import { LinkButton, Logo } from "@/components/ui";

const parts = [
  ["Jornada", "Ve quién rebasa el límite de cada año, cuánto cuesta y cómo reorganizar cada área."],
  ["Registro", "Entrada, salida y descansos desde el celular. Sin GPS ni reloj que instalar, con historial inalterable y exportación en CSV, JSON y PDF."],
  ["Personas", "Un perfil por empleado. Pega tu lista de Excel y comparte su acceso por WhatsApp."],
  ["Talento", "Matriz 9 box que también mira la carga: te avisa si tu mejor gente trabaja de más."],
];
export default function Home() {
  return (
    <div className="mx-auto max-w-6xl px-5">
      <header className="flex h-18 items-center justify-between"><Logo /><LinkButton href="/entrar" look="ghost" small>Entrar</LinkButton></header>
      <main>
        <section className="grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1fr_480px] lg:gap-16 lg:pt-16">
          <div className="rise">
            <h1 className="text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-[60px]">De 48 a 40 horas, sin perder el control.</h1>
            <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-soft">El límite semanal baja a 46 horas en 2027 y llega a 40 en 2030, sin reducir salarios. Cuarenta te dice a quién afecta, cuánto cuesta y qué mover primero.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4"><LinkButton href="/entrar?crear=1" look="brand">Empezar hoy <ArrowRight className="size-4" /></LinkButton><span className="text-[15px] text-soft">Sin demo ni llamada de ventas.</span></div>
          </div>
          <div className="rise [animation-delay:70ms]"><Calculator /></div>
        </section>
        <section className="border-t border-line py-16">
          <h2 className="max-w-[22ch] text-3xl font-semibold tracking-tight">Cuatro pantallas. Lo demás te estorbaba.</h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {parts.map(([t, d]) => <div key={t}><dt className="text-lg font-semibold">{t}</dt><dd className="mt-1 max-w-[52ch] text-[15px] leading-relaxed text-soft">{d}</dd></div>)}
          </dl>
        </section>
      </main>
      <footer className="border-t border-line py-8 text-sm leading-relaxed text-soft">
        Estimaciones con base en los artículos 59, 61, 66 y 68 de la <a className="underline underline-offset-2" href="https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf">Ley Federal del Trabajo</a> y las <a className="underline underline-offset-2" href="https://dof.gob.mx/nota_detalle.php?codigo=5807804&fecha=16/12/2026">disposiciones del registro electrónico</a>. No sustituyen asesoría legal.
      </footer>
    </div>
  );
}
