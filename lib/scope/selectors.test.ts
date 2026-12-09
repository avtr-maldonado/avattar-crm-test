import { describe, expect, it } from "vitest";
import type { Session } from "@/lib/auth/permissions";
import { opportunityCardSelect } from "./selectors";

/**
 * §85 · las banderas se calculan con lo que trae la tarjeta (INV-11). El selector es `Prisma.OpportunitySelect`
 * a secas —lleva partes condicionales—, así que su tipo de resultado dice que llegan todos los campos aunque no se
 * pidan: TypeScript no atrapa uno que falte. Faltó `createdAt` el 8-dic-2026 y el pipeline reventó en los tres
 * ambientes. Esta prueba es la que lo atrapa.
 */
const sesion = {
  userId: "u1",
  role: "VENDEDOR",
  countryCodes: ["MX"],
  permissions: new Set<string>(),
} as unknown as Session;

describe("opportunityCardSelect · los insumos de las banderas de riesgo", () => {
  it("trae todo lo que leen explainRiskFlags y umbralesDe", () => {
    const select = opportunityCardSelect(sesion);
    for (const campo of ["createdAt", "stageEnteredAt", "lastActivityAt", "nextActivityAt", "countryCode"] as const) {
      expect(select[campo], `falta ${campo} en la tarjeta`).toBe(true);
    }
    expect(select.stage).toMatchObject({ select: { staleAfterDays: true } });
  });
});
