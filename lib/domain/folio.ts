import type { Prisma } from "@prisma/client";

/**
 * El folio · RN-20 e INV-12, enmendados por decisiones §88 (15-dic-2026).
 *
 * Un número entero, consecutivo **global** (ya no reinicia por año), sin prefijo
 * ni relleno: `4000`, `4001`… Es el identificador que la organización ya usaba
 * en el CRM anterior, que llegó a ~3600; la serie del CRM nuevo empieza en 4000
 * para distinguirse. El punto de partida no vive aquí: lo fijó la migración
 * `folio_numerico` al crear el contador. Único e inmutable; no cambia al reabrir.
 *
 * ## Por qué no `count() + 1`
 *
 * Dos altas simultáneas leerían el mismo conteo y producirían el mismo folio.
 *
 * ## Por qué no una secuencia de Postgres
 *
 * `nextval` no es transaccional: un alta que falla quema su número y deja un
 * hueco. Con el contador en una fila, el `UPDATE … RETURNING` toma el candado de
 * fila (dos altas concurrentes se serializan) y se revierte con el alta.
 */

/**
 * Reserva el siguiente folio dentro de la transacción de alta.
 *
 * Debe llamarse con el cliente de transacción: si el alta falla, el consecutivo
 * se revierte con ella y no quedan huecos. Sin la fila del contador falla en
 * vez de inventar un punto de partida.
 */
export async function nextFolio(tx: Prisma.TransactionClient): Promise<string> {
  const filas = await tx.$queryRaw<{ last_number: number }[]>`
    UPDATE opportunity_folio_counter
       SET last_number = last_number + 1
     WHERE id = 1
    RETURNING last_number
  `;

  const consecutivo = filas[0]?.last_number;
  if (consecutivo === undefined) {
    throw new Error("No existe el contador de folios de oportunidad (migración folio_numerico).");
  }

  return formatFolio(consecutivo);
}

/** `4417`. Separado para poder probarlo sin base. */
export function formatFolio(consecutivo: number): string {
  return String(consecutivo);
}

/** Reconoce un folio bien formado: entero positivo sin ceros a la izquierda. */
export const PATRON_FOLIO = /^[1-9]\d*$/;

export function esFolioValido(folio: string): boolean {
  return PATRON_FOLIO.test(folio);
}
