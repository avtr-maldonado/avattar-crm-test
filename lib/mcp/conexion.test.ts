import { describe, expect, it } from "vitest";
import { conexionMcp, origenDeCabeceras } from "./conexion";

describe("conexionMcp · lo que muestra «Conectar MCP» (decisiones §87)", () => {
  it("la URL es la del ambiente, con /mcp", () => {
    expect(conexionMcp("https://crm.avtr.solutions").url).toBe("https://crm.avtr.solutions/mcp");
    expect(conexionMcp("https://avattar-crm-qa.vercel.app/").url).toBe("https://avattar-crm-qa.vercel.app/mcp");
  });

  it("el nombre distingue el ambiente, para tener varios conectados sin choque", () => {
    expect(conexionMcp("https://crm.avtr.solutions").nombre).toBe("avattar-crm");
    expect(conexionMcp("https://avattar-crm-dev.vercel.app").nombre).toBe("avattar-crm-dev");
    expect(conexionMcp("https://avattar-crm-qa.vercel.app").nombre).toBe("avattar-crm-qa");
    expect(conexionMcp("http://localhost:3000").nombre).toBe("avattar-crm-local");
    expect(conexionMcp("https://pruebas.ejemplo.com").nombre).toBe("avattar-crm-pruebas");
  });

  it("los comandos de Claude Code y Codex llevan el nombre y la URL del ambiente", () => {
    const c = conexionMcp("https://avattar-crm-qa.vercel.app");
    expect(c.claudeCode).toBe("claude mcp add --transport http avattar-crm-qa https://avattar-crm-qa.vercel.app/mcp");
    expect(c.codex).toBe("codex mcp add avattar-crm-qa --url https://avattar-crm-qa.vercel.app/mcp");
  });
});

describe("origenDeCabeceras · el origen público en un componente de servidor", () => {
  it("APP_URL manda, sin barra final (como origenPublico, §70)", () => {
    expect(origenDeCabeceras({ host: "0.0.0.0:3132", proto: "http" }, { APP_URL: "https://crm.avtr.solutions/" })).toBe(
      "https://crm.avtr.solutions",
    );
  });

  it("MCP_RESOURCE_URL manda sobre APP_URL, como en origenDe del servidor: la URL mostrada es la que anuncia", () => {
    expect(
      origenDeCabeceras(
        { host: "crm.avtr.solutions", proto: "https" },
        { MCP_RESOURCE_URL: "https://mcp.avtr.solutions/", APP_URL: "https://crm.avtr.solutions" },
      ),
    ).toBe("https://mcp.avtr.solutions");
  });

  it("sin APP_URL, el host y el protocolo del request", () => {
    expect(origenDeCabeceras({ host: "avattar-crm-qa.vercel.app", proto: "https" }, {})).toBe(
      "https://avattar-crm-qa.vercel.app",
    );
  });

  it("sin protocolo reenviado: http en localhost, https en lo demás", () => {
    expect(origenDeCabeceras({ host: "localhost:3000", proto: null }, {})).toBe("http://localhost:3000");
    expect(origenDeCabeceras({ host: "crm.ejemplo.com", proto: null }, {})).toBe("https://crm.ejemplo.com");
  });

  it("sin host ni APP_URL no inventa una URL", () => {
    expect(origenDeCabeceras({ host: null, proto: null }, {})).toBeNull();
  });
});
