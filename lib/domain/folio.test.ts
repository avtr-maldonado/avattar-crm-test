import { describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { esFolioValido, formatFolio, nextFolio } from "./folio";

describe("formatFolio · decisiones §88 (RN-20 enmendada)", () => {
  it("el folio es el número, sin prefijo, año ni relleno", () => {
    expect(formatFolio(4000)).toBe("4000");
    expect(formatFolio(4417)).toBe("4417");
    expect(formatFolio(12345)).toBe("12345");
  });

  it("reconoce el folio numérico y rechaza el formato anterior", () => {
    expect(esFolioValido("4000")).toBe(true);
    expect(esFolioValido("OPP-2026-00001")).toBe(false);
    expect(esFolioValido("04000")).toBe(false);
    expect(esFolioValido("")).toBe(false);
    expect(esFolioValido("40a0")).toBe(false);
  });
});

/**
 * La atomicidad necesita base. Cada llamada quema un folio real del contador
 * global (§88): solo contra DEV, y por eso siguen apagadas.
 */
describe("nextFolio · RN-20 contra la base", () => {
  it.skip("dos llamadas seguidas dan números consecutivos", async () => {
    const a = await prisma.$transaction((tx) => nextFolio(tx));
    const b = await prisma.$transaction((tx) => nextFolio(tx));
    expect(Number(b)).toBe(Number(a) + 1);
    expect(Number(a)).toBeGreaterThanOrEqual(4000);
  });

  it.skip("altas concurrentes no colisionan", async () => {
    // Lo que count()+1 no soporta: diez altas al mismo tiempo.
    const folios = await Promise.all(
      Array.from({ length: 10 }, () => prisma.$transaction((tx) => nextFolio(tx))),
    );
    expect(new Set(folios).size).toBe(10);
  });
});
