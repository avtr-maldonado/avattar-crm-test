
/**
 * Las banderas de riesgo · RN-13, INV-11.
 *
 * **Se calculan, no se capturan.** No existe un campo editable «en riesgo»: la
 * bandera se deriva de actividad, etapa y margen cada vez que se pregunta. Un
 * campo capturado se desactualiza en cuanto alguien mueve la oportunidad y se
 * olvida de destildarlo, y entonces el panel de riesgo deja de ser confiable.
 *
 * Función pura. Todo umbral entra por parámetro (INV-05): los días de
 * estancamiento vienen de la etapa (`staleAfterDays`), dato del pipeline, y los
 * de sin actividad de la política comercial del país (`noActivityAfterDays`, §85).
 */
import type { CountryCode } from "@prisma/client";

export type RiskFlag = "SIN_ACTIVIDAD" | "ESTANCADA";

export type RiskInputs = {
  /** §85 · una recién creada tiene sus primeros N días antes de alertar. */
  createdAt: Date;
  /** RN-03 · se sella en cada transición, no en cada actividad. */
  stageEnteredAt: Date;
  nextActivityAt: Date | null;
  /** La última actividad HECHA: las agendadas no la mueven (decisiones §19). */
  lastActivityAt: Date | null;
};

/** Los dos umbrales: el de la etapa (RN-03) y el de la política del país (§85). */
export type RiskThresholds = {
  staleAfterDays: number;
  noActivityAfterDays: number;
};

/** §85 · los días de «sin actividad» de cada país, como los lee `getNoActivityDays`. */
export type DiasSinActividadPorPais = Partial<Record<CountryCode, number>>;

/**
 * Los umbrales de una oportunidad: los días de su etapa y los de la política de su país.
 * Un país sin política no opera con un umbral inventado (como `getCommercialPolicy`): falla.
 */
export function umbralesDe(
  oportunidad: { countryCode: CountryCode; stage: { staleAfterDays: number } },
  diasPorPais: DiasSinActividadPorPais,
): RiskThresholds {
  const dias = diasPorPais[oportunidad.countryCode];
  if (dias === undefined) {
    throw new Error(`${oportunidad.countryCode} no tiene política comercial: falta el umbral de «sin actividad».`);
  }
  return { staleAfterDays: oportunidad.stage.staleAfterDays, noActivityAfterDays: dias };
}

/**
 * La bandera con el número que la justifica.
 *
 * §13: «Los errores dicen qué falta con el dato concreto.» Una lista que dice
 * "Estancada" tres veces no ayuda a decidir cuál atender primero; una que dice
 * «Estancada 26 días en Negociación» o «Sin actividad desde hace 40 días»
 * ordena sola el trabajo del día.
 *
 * Devuelve datos, no frases: el texto visible se arma en `lib/etiquetas.ts`,
 * que es donde vive el español de la interfaz (INV-14). Así este módulo se
 * sigue probando sin nada de presentación.
 */
export type RiskEvidence =
  | { flag: "SIN_ACTIVIDAD"; diasSinContacto: number | null }
  | { flag: "ESTANCADA"; diasEnEtapa: number; limite: number };

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function diasEntre(desde: Date, hasta: Date): number {
  return Math.floor((hasta.getTime() - desde.getTime()) / MS_POR_DIA);
}

export function explainRiskFlags(
  oportunidad: RiskInputs,
  umbrales: RiskThresholds,
  ahora: Date,
): RiskEvidence[] {
  const evidencia: RiskEvidence[] = [];

  // §85 (enmienda la lectura estricta de RN-10) · «sin actividad» es abandonada: nada
  // agendado a futuro, ningún contacto HECHO en los últimos N días y más de N días de
  // vida. Una recién creada o una con contacto reciente no se marcan solo por no
  // tener todavía la siguiente cita. Una cita vencida sin marcar no es contacto.
  const sinProxima =
    oportunidad.nextActivityAt === null || oportunidad.nextActivityAt <= ahora;
  const desdeElUltimoContacto = oportunidad.lastActivityAt ?? oportunidad.createdAt;
  const abandonada =
    (ahora.getTime() - desdeElUltimoContacto.getTime()) / MS_POR_DIA > umbrales.noActivityAfterDays;
  if (sinProxima && abandonada) {
    evidencia.push({
      flag: "SIN_ACTIVIDAD",
      // Sin historia no se inventa un cero: una oportunidad recién creada no
      // lleva «0 días sin contacto», no ha habido ninguno.
      diasSinContacto: oportunidad.lastActivityAt
        ? diasEntre(oportunidad.lastActivityAt, ahora)
        : null,
    });
  }

  // RN-03 · el contador mira la ETAPA. Registrar una llamada no lo reinicia:
  // una oportunidad puede tener mucha actividad y no avanzar, y eso es
  // exactamente lo que esta bandera existe para mostrar.
  const diasEnEtapa = (ahora.getTime() - oportunidad.stageEnteredAt.getTime()) / MS_POR_DIA;
  if (diasEnEtapa > umbrales.staleAfterDays) {
    evidencia.push({
      flag: "ESTANCADA",
      diasEnEtapa: Math.floor(diasEnEtapa),
      limite: umbrales.staleAfterDays,
    });
  }

  // El margen bajo el piso ya no es bandera (decisiones §27, 24-sep-2026): se
  // ve en la tarjeta, verde o coral (§13.1), y como bandera duplicaba la señal
  // y llenaba la cola de riesgo de lo que no es seguimiento.

  return evidencia;
}

/**
 * Las banderas, sin la evidencia. Es lo que el kanban y la tarjeta necesitan.
 *
 * Se deriva de `explainRiskFlags` en vez de repetir las tres condiciones: dos
 * implementaciones de la misma regla divergen en cuanto alguien ajuste una.
 */
export function computeRiskFlags(
  oportunidad: RiskInputs,
  umbrales: RiskThresholds,
  ahora: Date,
): RiskFlag[] {
  return explainRiskFlags(oportunidad, umbrales, ahora).map((e) => e.flag);
}
