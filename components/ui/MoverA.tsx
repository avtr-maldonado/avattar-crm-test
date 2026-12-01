"use client";

/**
 * «Mover a…» bajo una tarjeta de Kanban, solo en pantallas táctiles · decisiones §78.
 *
 * El arrastre de los tableros usa el drag and drop del navegador, que en el teléfono no arranca con
 * el dedo. Este `<select>` nativo (en el teléfono abre el selector del sistema) hace el mismo
 * movimiento por el mismo camino que soltar: quien lo usa pasa por las mismas compuertas y avisos.
 * Se muestra con `pointer: coarse`; con mouse no aparece. Va fuera del enlace de la tarjeta, para no
 * anidar un control dentro de otro.
 */
export function MoverA({
  nombre,
  actual,
  opciones,
  alElegir,
  deshabilitado = false,
}: {
  /** El nombre de la tarjeta, para el lector de pantalla. */
  nombre: string;
  /** La etapa en la que está: no se ofrece. */
  actual: string;
  opciones: { valor: string; etiqueta: string }[];
  alElegir: (valor: string) => void;
  deshabilitado?: boolean;
}) {
  return (
    <select
      aria-label={`Mover «${nombre}» a otra etapa`}
      value=""
      disabled={deshabilitado}
      onChange={(e) => {
        if (e.target.value) alElegir(e.target.value);
      }}
      className="mt-1 hidden w-full rounded-sm border border-borde bg-superficie-tarjeta px-2 py-1.5 text-xs font-medium text-texto-cuerpo disabled:opacity-60 [@media(pointer:coarse)]:block"
    >
      <option value="" disabled>
        Mover a…
      </option>
      {opciones.map((o) =>
        o.valor === actual ? null : (
          <option key={o.valor} value={o.valor}>
            {o.etiqueta}
          </option>
        ),
      )}
    </select>
  );
}
