/**
 * Lo que muestra «Conectar MCP» · decisiones §87.
 *
 * La URL y el nombre salen del ambiente donde corre la app, no de una constante: producción, DEV, QA y
 * local dan cada uno la suya, y el nombre distinto deja tener varios conectados a la vez en el mismo
 * cliente sin que uno pise al otro. Puro; lo importa el layout (servidor) y nada más.
 */
export type ConexionMcp = {
  url: string;
  nombre: string;
  claudeCode: string;
  codex: string;
};

/** El nombre del servidor en el cliente, según el host del ambiente. */
function nombreDeServidor(host: string): string {
  if (host === "localhost" || host === "127.0.0.1") return "avattar-crm-local";
  const etiqueta = host.split(".")[0]!;
  if (etiqueta === "crm") return "avattar-crm";
  if (etiqueta.startsWith("avattar-crm")) return etiqueta;
  return `avattar-crm-${etiqueta}`;
}

export function conexionMcp(origen: string): ConexionMcp {
  const base = origen.replace(/\/+$/, "");
  const url = `${base}/mcp`;
  const nombre = nombreDeServidor(new URL(base).hostname);
  return {
    url,
    nombre,
    claudeCode: `claude mcp add --transport http ${nombre} ${url}`,
    codex: `codex mcp add ${nombre} --url ${url}`,
  };
}

/**
 * El origen público visto desde un componente de servidor, que no tiene `Request`, en el mismo orden que
 * `origenDe` del servidor MCP: `MCP_RESOURCE_URL`, luego `APP_URL` (la VPS, detrás del proxy, §70), luego el
 * host y el protocolo del request. Aquí sí se lee `Host`: lo que se arma solo se le muestra a quien hizo el
 * request, no es una redirección (ver `origenPublico`).
 */
export function origenDeCabeceras(
  cabeceras: { host: string | null; proto: string | null },
  env: Record<string, string | undefined> = process.env,
): string | null {
  const fijo = env.MCP_RESOURCE_URL?.trim() || env.APP_URL?.trim();
  if (fijo) return fijo.replace(/\/+$/, "");
  if (!cabeceras.host) return null;
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(cabeceras.host);
  const proto = cabeceras.proto?.split(",")[0]?.trim() || (local ? "http" : "https");
  return `${proto}://${cabeceras.host}`;
}
