import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * §58 y §84 · el botón del pie de un Panel envía su formulario por `form="<id>"`. Si el panel se dibuja
 * dos veces en la misma página (barra y estado vacío, tarjeta y fila), dos formularios comparten el id y
 * el botón envía el primero, oculto y vacío: el navegador lo detiene sin aviso y «el botón no hace nada».
 * Pasó en producción el 1-dic-2026 con «Nueva oportunidad» y el pipeline vacío.
 *
 * Un id de formulario sale de `useId`. Los de abajo son fijos y solo se dibujan una vez, en la ficha de
 * la oportunidad; si alguno empieza a dibujarse dos veces, se quita de la lista y se pasa a `useId`.
 */
const FIJOS_DIBUJADOS_UNA_VEZ = new Set([
  "agregar-linea",
  "marcar-ganada",
  "marcar-perdida",
  "editar-oportunidad",
  "cargar-documento",
  "guardar-hito",
  "calificar-meddic",
  "reabrir-oportunidad",
]);

function archivosTsx(dir: string): string[] {
  return readdirSync(dir).flatMap((nombre) => {
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) return archivosTsx(ruta);
    return ruta.endsWith(".tsx") ? [ruta] : [];
  });
}

describe("formularios · el id que une el botón con su formulario", () => {
  it("ningún form=\"…\" fijo fuera de la lista: el id sale de useId", () => {
    const fijos = ["components", "app"].flatMap(archivosTsx).flatMap((ruta) =>
      [...readFileSync(ruta, "utf8").matchAll(/\bform="([^"]+)"/g)]
        .map((m) => m[1]!)
        .filter((id) => !FIJOS_DIBUJADOS_UNA_VEZ.has(id))
        .map((id) => `${ruta}: form="${id}"`),
    );
    expect(fijos).toEqual([]);
  });
});
