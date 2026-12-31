"use client";
import { Button } from "@/components/ui";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="card p-8"><h1 className="text-xl font-semibold">No pudimos cargar esta pantalla</h1><p className="mb-5 mt-1 text-soft">Tus datos están a salvo. Vuelve a intentarlo.</p><Button onClick={reset}>Reintentar</Button></div>;
}
