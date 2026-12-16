import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

/**
 * La bitácora de auditoría · INV-09.
 *
 * El invariante dice: las acciones sensibles escriben en `AuditLog` **en la
 * misma transacción** que el cambio, y si el log falla, la operación falla.
 *
 * ## Por qué `auditedTransaction` y no solo `writeAudit(tx, …)`
 *
 * La idea original era que exigir un `Prisma.TransactionClient` como primer
 * argumento bastaba para impedir escribir fuera de la transacción. **No basta.**
 * `TransactionClient` es un `Omit<PrismaClient, …>`, y `PrismaClient` tiene
 * todos esos métodos y más, así que satisface el tipo estructuralmente:
 * `writeAudit(prisma, …)` compila sin queja. Lo detectó un `@ts-expect-error`
 * que quedó sin usar.
 *
 * `auditedTransaction` sí lo garantiza, porque no entrega un cliente: entrega
 * una función `audit` que ya tiene la transacción **capturada en su clausura**.
 * No hay forma de invocarla fuera, y no hay forma de hacer el cambio sin tener
 * la función a la mano.
 *
 * ```ts
 * await auditedTransaction(async (tx, audit) => {
 *   const antes = await tx.opportunity.findUniqueOrThrow({ where: { id } });
 *   const despues = await tx.opportunity.update({ where: { id }, data });
 *   await audit({
 *     entity: "Opportunity",
 *     entityId: id,
 *     action: "CAMBIAR_PROPIETARIO",
 *     byUserId: session.userId,
 *     before: { ownerId: antes.ownerId },
 *     after: { ownerId: despues.ownerId },
 *   });
 * });
 * ```
 */

/**
 * Las acciones que INV-09 enumera. Unión de literales para que una acción mal
 * escrita sea error de compilación: la bitácora se consulta filtrando por
 * `action`, y un typo la vuelve invisible justo cuando alguien la necesita.
 */
export type AuditAction =
  | "RECHAZAR_DESCUENTO"
  | "CAMBIAR_PRECIO_CONGELADO"
  | "REABRIR_OPORTUNIDAD"
  | "EDITAR_CATALOGO"
  | "CAMBIAR_PROPIETARIO"
  | "CAMBIAR_PREVENTA"
  | "EDITAR_PERMISO"
  | "EDITAR_POLITICA_COMERCIAL"
  | "MARCAR_GANADA"
  | "MARCAR_PERDIDA"
  // Módulo de usuarios: quién puede entrar y con qué rol es tan sensible como
  // cualquier otra de esta lista, aunque INV-09 no lo enumerara al escribirse.
  | "CREAR_USUARIO"
  | "EDITAR_USUARIO"
  // Objetivos: la cuota es contra lo que se mide a una persona y de lo que
  // puede depender su variable. Cambiarla a mitad del año sin rastro sería la
  // clase de cosa que INV-09 existe para impedir.
  | "FIJAR_OBJETIVO"
  // Bitácora de la oportunidad (decisiones §21): la cotización ya no se
  // versiona, así que cada cambio de línea deja aquí el neto antes y después;
  // y el cierre estimado se anota porque explica, meses después, por qué un
  // trimestre no cerró como se prometió.
  | "EDITAR_COTIZACION"
  | "CAMBIAR_CIERRE_ESTIMADO"
  /** La fecha ganada de una cerrada se corrige a mano (decisiones §55). */
  | "CAMBIAR_FECHA_GANADA"
  /** Persona compartida o descompartida (decisiones §29). Entidad `Person`. */
  | "COMPARTIR_CONTACTO"
  // Prospectos (decisiones §58). Entidad `Lead`. Cambiar de etapa no está aquí:
  // la transición es su propio registro, como en las oportunidades.
  | "CREAR_PROSPECTO"
  | "ASIGNAR_PROSPECTO"
  | "DESCARTAR_PROSPECTO"
  | "CONVERTIR_PROSPECTO"
  | "IMPORTAR_PROSPECTOS"
  /** Calificado con la rúbrica (§71): el puntaje antes y después. */
  | "CALIFICAR_PROSPECTO"
  /** Un cliente de IA guardó una recomendación por el MCP (decisiones §61). Entidad `Opportunity`. */
  | "GUARDAR_RECOMENDACION"
  // §62 · la ficha que escribe el agente de análisis.
  | "GENERAR_ANALISIS"
  /** §88 · el folio OPP-AAAA-NNNNN pasó a número. Solo lo escribe la migración `folio_numerico`, sin usuario. */
  | "CAMBIAR_FOLIO";

export type AuditEntry = {
  /** El modelo, en singular y como lo llama Prisma: "Opportunity", "Quote". */
  entity: string;
  entityId: string;
  action: AuditAction;
  /** Nulo solo cuando escribe el agente de análisis (§62). */
  byUserId: string | null;
  /** Solo los campos que cambiaron, no el registro entero. */
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  ip?: string;
};

/** La función que `auditedTransaction` entrega, con la transacción capturada. */
export type AuditFn = (entry: AuditEntry) => Promise<void>;

/**
 * Ejecuta una operación sensible y su bitácora en la misma transacción.
 *
 * **Esta es la API que las acciones de dominio deben usar.** La función `audit`
 * que recibe el callback tiene `tx` capturado en su clausura: es imposible
 * escribir la bitácora contra otra conexión, y si esa escritura falla, el
 * `$transaction` revierte también el cambio que se estaba auditando.
 */
export async function auditedTransaction<T>(
  fn: (tx: Prisma.TransactionClient, audit: AuditFn) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    return fn(tx, (entry) => writeAudit(tx, entry));
  });
}

/**
 * Primitiva de escritura. Preferir `auditedTransaction`.
 *
 * Recibe el cliente de transacción por convención, no por garantía: TypeScript
 * acepta también el cliente normal, porque `TransactionClient` es un `Omit` de
 * `PrismaClient` y este lo satisface estructuralmente. Se exporta para casos
 * donde la transacción ya viene de fuera.
 */
export async function writeAudit(
  tx: Prisma.TransactionClient,
  entry: AuditEntry,
): Promise<void> {
  await tx.auditLog.create({
    data: {
      entity: entry.entity,
      entityId: entry.entityId,
      action: entry.action,
      byUserId: entry.byUserId,
      before: entry.before,
      after: entry.after,
      ip: entry.ip,
    },
  });
}

/**
 * Lee la bitácora de un registro, de lo más reciente a lo más antiguo.
 *
 * No lleva alcance por rol: la bitácora es de administración y auditoría, y
 * quien llegue aquí ya pasó por `requirePermission`. Se deja explícito para
 * que no parezca un olvido de INV-01.
 */
export async function readAuditTrail(
  client: Prisma.TransactionClient,
  entity: string,
  entityId: string,
  take = 50,
) {
  return client.auditLog.findMany({
    where: { entity, entityId },
    select: {
      id: true,
      action: true,
      at: true,
      before: true,
      after: true,
      byUser: { select: { id: true, name: true, initials: true } },
    },
    orderBy: { at: "desc" },
    take,
  });
}
