import { describe, expect, it } from "vitest";
import { computeRiskFlags, explainRiskFlags, umbralesDe, type RiskInputs } from "./riskFlags";

const HOY = new Date("2026-09-01T12:00:00Z");
const MANANA = new Date("2026-09-02T12:00:00Z");
const AYER = new Date("2026-08-31T12:00:00Z");

/** Hace `n` días exactos respecto de HOY. */
function hace(n: number): Date {
  return new Date(HOY.getTime() - n * 24 * 60 * 60 * 1000);
}

/** Estancada a los 21 días en la etapa; sin actividad a los 14 (decisiones §85). */
const umbrales = { staleAfterDays: 21, noActivityAfterDays: 14 };

/** Una oportunidad sana: vieja, con contacto ayer, con actividad futura y recién movida. */
function sana(p: Partial<RiskInputs> = {}): RiskInputs {
  return {
    createdAt: hace(90),
    stageEnteredAt: AYER,
    nextActivityAt: MANANA,
    lastActivityAt: AYER,
    ...p,
  };
}

describe("computeRiskFlags · RN-13, INV-11", () => {
  it("una oportunidad sana no tiene banderas", () => {
    expect(computeRiskFlags(sana(), umbrales, HOY)).toEqual([]);
  });

  it("el margen bajo NO es una bandera de riesgo (decisiones §27)", () => {
    // Antes lo era (RN-13). El negocio lo quitó el 24-sep-2026: el margen ya
    // se ve en la tarjeta, verde o coral (§13.1), y como bandera duplicaba la
    // señal y llenaba la cola de riesgo de cosas que no son de seguimiento.
    expect(computeRiskFlags(sana(), umbrales, HOY)).toEqual([]);
  });

  it("marca estancada al pasar los días de la etapa (RN-03)", () => {
    expect(computeRiskFlags(sana({ stageEnteredAt: hace(22) }), umbrales, HOY)).toContain("ESTANCADA");
  });

  it("no marca estancada justo en el límite de días", () => {
    expect(computeRiskFlags(sana({ stageEnteredAt: hace(21) }), umbrales, HOY)).not.toContain("ESTANCADA");
  });

  it("el contador de estancamiento mira la ETAPA, no la última actividad (RN-03)", () => {
    // «El contador se reinicia solo al cambiar de etapa, no al registrar
    // cualquier actividad.» Una oportunidad con actividad de ayer pero sin
    // moverse de etapa en 30 días sigue estancada.
    const banderas = computeRiskFlags(sana({ stageEnteredAt: hace(30) }), umbrales, HOY);
    expect(banderas).toContain("ESTANCADA");
    expect(banderas).not.toContain("SIN_ACTIVIDAD");
  });

  it("acumula las dos banderas cuando aplican las dos", () => {
    const banderas = computeRiskFlags(
      sana({ stageEnteredAt: hace(60), nextActivityAt: null, lastActivityAt: hace(40) }),
      umbrales,
      HOY,
    );
    expect(banderas.sort()).toEqual(["ESTANCADA", "SIN_ACTIVIDAD"]);
  });

  it("los días de estancamiento salen de la etapa, no de una constante (INV-05)", () => {
    // Cierre tiene 10 días; Propuesta, 30. La misma oportunidad, distinto veredicto.
    const entrada = sana({ stageEnteredAt: hace(12) });
    expect(computeRiskFlags(entrada, { ...umbrales, staleAfterDays: 10 }, HOY)).toContain("ESTANCADA");
    expect(computeRiskFlags(entrada, { ...umbrales, staleAfterDays: 30 }, HOY)).not.toContain("ESTANCADA");
  });
});

describe("sin actividad · abandonada N días (decisiones §85)", () => {
  it("con algo agendado a futuro nunca alerta, aunque el último contacto sea viejo", () => {
    expect(
      computeRiskFlags(sana({ nextActivityAt: MANANA, lastActivityAt: hace(60) }), umbrales, HOY),
    ).not.toContain("SIN_ACTIVIDAD");
  });

  it("sin nada agendado pero con contacto reciente no alerta", () => {
    expect(
      computeRiskFlags(sana({ nextActivityAt: null, lastActivityAt: hace(5) }), umbrales, HOY),
    ).not.toContain("SIN_ACTIVIDAD");
  });

  it("sin nada agendado y sin contacto en más de N días alerta", () => {
    expect(
      computeRiskFlags(sana({ nextActivityAt: null, lastActivityAt: hace(15) }), umbrales, HOY),
    ).toContain("SIN_ACTIVIDAD");
  });

  it("justo en N días todavía no alerta, como la estancada en su límite", () => {
    expect(
      computeRiskFlags(sana({ nextActivityAt: null, lastActivityAt: hace(14) }), umbrales, HOY),
    ).not.toContain("SIN_ACTIVIDAD");
  });

  it("una recién creada sin actividades no alerta durante sus primeros N días", () => {
    expect(
      computeRiskFlags(
        sana({ createdAt: hace(10), nextActivityAt: null, lastActivityAt: null }),
        umbrales,
        HOY,
      ),
    ).not.toContain("SIN_ACTIVIDAD");
  });

  it("nunca contactada y con más de N días de creada alerta", () => {
    expect(
      computeRiskFlags(
        sana({ createdAt: hace(15), nextActivityAt: null, lastActivityAt: null }),
        umbrales,
        HOY,
      ),
    ).toContain("SIN_ACTIVIDAD");
  });

  it("una cita vencida sin marcar no cuenta como contacto", () => {
    // La próxima quedó en el pasado: no es futuro, y no está hecha.
    expect(
      computeRiskFlags(sana({ nextActivityAt: AYER, lastActivityAt: hace(20) }), umbrales, HOY),
    ).toContain("SIN_ACTIVIDAD");
    expect(
      computeRiskFlags(sana({ nextActivityAt: AYER, lastActivityAt: hace(3) }), umbrales, HOY),
    ).not.toContain("SIN_ACTIVIDAD");
  });

  it("N sale de la política, no de una constante (INV-05)", () => {
    const entrada = sana({ nextActivityAt: null, lastActivityAt: hace(10) });
    expect(computeRiskFlags(entrada, { ...umbrales, noActivityAfterDays: 7 }, HOY)).toContain("SIN_ACTIVIDAD");
    expect(computeRiskFlags(entrada, { ...umbrales, noActivityAfterDays: 30 }, HOY)).not.toContain(
      "SIN_ACTIVIDAD",
    );
  });
});

describe("explainRiskFlags · la bandera con el número que la justifica", () => {
  it("la evidencia trae los mismos veredictos que las banderas", () => {
    const entrada = sana({ nextActivityAt: null, lastActivityAt: hace(20) });
    expect(explainRiskFlags(entrada, umbrales, HOY).map((e) => e.flag)).toEqual(
      computeRiskFlags(entrada, umbrales, HOY),
    );
  });

  it("sin actividad dice cuántos días lleva sin contacto", () => {
    const [evidencia] = explainRiskFlags(sana({ nextActivityAt: null, lastActivityAt: hace(34) }), umbrales, HOY);
    expect(evidencia).toEqual({ flag: "SIN_ACTIVIDAD", diasSinContacto: 34 });
  });

  it("sin actividad y sin historia: los días no se inventan", () => {
    // Nunca contactada: no lleva «N días sin contacto», no ha habido ninguno.
    // Nulo, y la frase lo dice de otra manera.
    const [evidencia] = explainRiskFlags(
      sana({ createdAt: hace(30), nextActivityAt: null, lastActivityAt: null }),
      umbrales,
      HOY,
    );
    expect(evidencia).toEqual({ flag: "SIN_ACTIVIDAD", diasSinContacto: null });
  });

  it("estancada trae los días en la etapa y el límite que se pasó", () => {
    const evidencia = explainRiskFlags(sana({ stageEnteredAt: hace(26) }), umbrales, HOY);
    expect(evidencia).toContainEqual({ flag: "ESTANCADA", diasEnEtapa: 26, limite: 21 });
  });

  it("una oportunidad sana no trae evidencia de nada", () => {
    expect(explainRiskFlags(sana(), umbrales, HOY)).toEqual([]);
  });
});

describe("umbralesDe · la etapa y el país de la oportunidad (§85)", () => {
  it("toma los días de la etapa y los de la política del país de la oportunidad", () => {
    expect(umbralesDe({ countryCode: "CO", stage: { staleAfterDays: 21 } }, { MX: 14, CO: 7 })).toEqual({
      staleAfterDays: 21,
      noActivityAfterDays: 7,
    });
  });

  it("un país sin política no inventa umbral: falla", () => {
    expect(() => umbralesDe({ countryCode: "CL", stage: { staleAfterDays: 21 } }, { MX: 14 })).toThrow(/CL/);
  });
});
