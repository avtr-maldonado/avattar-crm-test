"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { SeccionNavegacion } from "./BarraLateral";
import { RubrosNavegacion } from "./RubrosNavegacion";

/**
 * La navegación en pantallas angostas (bajo `lg`, donde la barra lateral no se muestra) · decisiones §78.
 *
 * Antes era una tira horizontal de rubros que se cortaba en el teléfono: se veían dos o tres y nada
 * decía que había más. Ahora es una barra con el botón de menú y la marca; el botón abre un panel
 * lateral con todas las secciones, agrupadas como en la barra lateral y con sus contadores. Se cierra
 * al elegir un rubro (cambia la ruta), con Escape o tocando fuera (es un `<dialog>` modal).
 */
export function NavegacionAngosta({ secciones }: { secciones: SeccionNavegacion[] }) {
  const ruta = usePathname();
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);

  // Navegar cierra el panel: el rubro elegido ya está en pantalla.
  useEffect(() => {
    dialogo.current?.close();
  }, [ruta]);

  // Tocar el fondo cierra: el clic cae en el propio <dialog>, no en su contenido. El oyente va al DOM,
  // como en Panel.cerrarAlFondo (§44).
  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    const alFondo = (e: MouseEvent) => {
      if (e.target === el) el.close();
    };
    el.addEventListener("click", alFondo);
    return () => el.removeEventListener("click", alFondo);
  }, []);

  function abrir() {
    dialogo.current?.showModal();
    setAbierto(true);
  }

  // §83 · el menú del teléfono no ofrece las pantallas de escritorio (Objetivos, Análisis…).
  const visibles = secciones.flatMap((s) => {
    const rubros = s.rubros.filter((r) => !r.soloEscritorio);
    return rubros.length > 0 ? [{ ...s, rubros }] : [];
  });

  return (
    <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-navy-800 bg-navy-900 px-3 py-2 lg:hidden">
      <button
        type="button"
        onClick={abrir}
        aria-label="Abrir el menú"
        aria-expanded={abierto}
        className="grid size-10 place-items-center rounded-sm text-white transition-colors duration-rapido hover:bg-navy-800"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <Image src="/pwa/icono-192.png" alt="" width={28} height={28} className="size-7 rounded-md" />
      <span className="text-sm font-extrabold tracking-tight text-white">CRM Avattar</span>

      <dialog
        ref={dialogo}
        aria-label="Menú"
        onClose={() => setAbierto(false)}
        className="m-0 h-dvh max-h-dvh w-[min(20rem,85vw)] max-w-none bg-navy-900 p-0 text-white backdrop:bg-navy-950/60"
      >
        <div className="flex items-center gap-3 px-4 py-4">
          <Image src="/pwa/icono-192.png" alt="" width={36} height={36} className="size-9 rounded-lg" />
          <div className="min-w-0 leading-tight">
            <p className="truncate font-extrabold tracking-tight">CRM Avattar</p>
            <p className="truncate text-xs text-navy-300">Avattar IT Solutions</p>
          </div>
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            aria-label="Cerrar el menú"
            className="ml-auto grid size-9 place-items-center rounded-sm text-navy-300 hover:bg-navy-800 hover:text-white"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <nav aria-label="Principal" className="px-3 pb-6">
          {visibles.map((s, i) => (
            <div key={s.titulo} className={i > 0 ? "mt-5" : "mt-1"}>
              <p className="mb-2 px-3 text-xs font-medium uppercase tracking-[0.14em] text-navy-300">{s.titulo}</p>
              <RubrosNavegacion rubros={s.rubros} movil />
            </div>
          ))}
        </nav>
      </dialog>
    </div>
  );
}
