"use client";

import { useEffect, useState } from "react";
import type { ConexionMcp } from "@/lib/mcp/conexion";
import { Panel } from "./formulario";
import { Boton } from "./primitivas";

/**
 * «Conectar MCP» · decisiones §87. La URL del servidor MCP de este ambiente y cómo agregarlo en Claude
 * Code, en claude.ai o Desktop y en Codex, cada uno con su «Copiar». Solo muestra: no captura nada, así
 * que el clic en el fondo cierra. Lo que se copia llega armado del servidor (`conexionMcp`).
 */
export function PanelConectarMcp({
  conexion,
  abierto,
  alCerrar,
}: {
  conexion: ConexionMcp;
  abierto: boolean;
  alCerrar: () => void;
}) {
  return (
    <Panel
      titulo="Conectar MCP"
      abierto={abierto}
      alCerrar={alCerrar}
      ancho="lg"
      cerrarAlFondo
      pie={
        <div className="flex justify-end">
          <Boton onClick={alCerrar}>Listo</Boton>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <Fila etiqueta="Servidor MCP" texto={conexion.url} />
        <Fila etiqueta="Claude Code" texto={conexion.claudeCode} />
        <Fila
          etiqueta="Claude (claude.ai y Desktop)"
          ruta="Settings › Connectors › Add custom connector"
          texto={conexion.url}
        />
        <Fila etiqueta="Codex" texto={conexion.codex} />
      </div>
    </Panel>
  );
}

function Fila({ etiqueta, ruta, texto }: { etiqueta: string; ruta?: string; texto: string }) {
  return (
    <div className="grid gap-2 md:grid-cols-[11rem_1fr] md:items-start md:gap-4">
      <div className="md:pt-2.5">
        <p className="text-sm font-semibold text-texto-titulo">{etiqueta}</p>
        {ruta && <p className="mt-0.5 text-xs text-texto-tenue">{ruta}</p>}
      </div>
      <div className="flex items-start gap-2 rounded-md border border-borde bg-superficie-sutil p-2 pl-3">
        <code className="min-w-0 flex-1 break-all py-1.5 font-mono text-xs leading-relaxed text-texto-cuerpo">
          {texto}
        </code>
        <BotonCopiar texto={texto} etiqueta={etiqueta} />
      </div>
    </div>
  );
}

/** Copia al portapapeles y lo dice dos segundos; si el navegador no deja, lo dice también. */
function BotonCopiar({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [estado, setEstado] = useState<"listo" | "copiado" | "error">("listo");

  useEffect(() => {
    if (estado === "listo") return;
    const t = setTimeout(() => setEstado("listo"), 2000);
    return () => clearTimeout(t);
  }, [estado]);

  const copiar = () => {
    navigator.clipboard.writeText(texto).then(
      () => setEstado("copiado"),
      () => setEstado("error"),
    );
  };

  return (
    <Boton variante="secundario" onClick={copiar} className="shrink-0">
      <span aria-live="polite">{estado === "copiado" ? "Copiado" : estado === "error" ? "No se pudo" : "Copiar"}</span>
      <span className="sr-only"> {etiqueta}</span>
    </Boton>
  );
}
