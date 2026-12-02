"use client";

import { useActionState, useEffect, useId, useReducer, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ResultadoAccion } from "@/lib/acciones";
import { Boton } from "@/components/ui/primitivas";
import {
  AvisosDeAccion,
  Campo,
  Entrada,
  Panel,
  useEnvioQueConserva,
  useProblemas,
  useResultadoVivo,
} from "@/components/ui/formulario";
import { avisar, avisarSiCorresponde } from "@/components/ui/avisos";
import type { Eleccion, Sugerencia } from "@/components/ui/Autocompletado";
import { CamposDeContacto } from "./CamposDeContacto";
import { CamposComerciales } from "./CamposComerciales";
import type { EtapaElegible } from "./SelectorDeEtapa";
import { estadoInicialCon, nombreEsSugerido, prefijoDe, reducir, type OrganizacionPuesta } from "./estadoDeAlta";

export type PipelineElegible = {
  id: string;
  name: string;
  countryCode: string;
  stages: EtapaElegible[];
};

type Resultado = ResultadoAccion<{ id: string; folio: string; gateOverride: boolean }>;

function primeraEtapaDe(pipeline: PipelineElegible | undefined): string {
  return pipeline?.stages[0]?.id ?? "";
}

/**
 * P-01 · alta de oportunidad.
 *
 * ## Las anotaciones a la derecha de cada campo
 *
 * `existente` · `nueva` · `sugerido` · `Q4 2026`. Cada una dice **qué hizo el
 * sistema con lo que se acaba de escribir**, y es lo que evita el error caro de
 * esta pantalla: crear una organización duplicada sin darse cuenta. Los
 * duplicados de organización no se limpian nunca.
 *
 * El estado acoplado —organización, persona y nombre— vive en `estadoDeAlta`,
 * que es puro y está probado aparte: la regla de «el prefijo se corrige sin
 * borrar lo que escribiste» es lo más sutil del formulario, y merece prueba
 * propia en vez de una verificación a ojo en el navegador.
 */
export function NuevaOportunidad({
  pipelines,
  origenes,
  rolesDeComite,
  propietarios,
  preventas,
  usuarioActual,
  puedeAsignar,
  buscarOrganizaciones,
  cargarPersonas,
  accion,
  organizacionInicial,
}: {
  pipelines: PipelineElegible[];
  origenes: { id: string; name: string }[];
  rolesDeComite: { id: string; name: string }[];
  propietarios: { id: string; name: string }[];
  preventas: { id: string; name: string }[];
  usuarioActual: { id: string; name: string };
  puedeAsignar: boolean;
  buscarOrganizaciones: (texto: string) => Promise<Sugerencia[]>;
  cargarPersonas: (organizationId: string) => Promise<Sugerencia[]>;
  accion: (previo: Resultado | null, form: FormData) => Promise<Resultado>;
  /** Desde la ficha de una cuenta (§46): el alta abre con esa cuenta puesta y sus contactos cargados. */
  organizacionInicial?: OrganizacionPuesta;
}) {
  const router = useRouter();
  // §58 y §84 · con el pipeline vacío el alta se dibuja dos veces (barra y estado vacío): con un id fijo
  // el botón enviaba el formulario oculto y no pasaba nada.
  const idFormulario = `alta-oportunidad-${useId().replace(/:/g, "")}`;
  const [abierto, setAbierto] = useState(false);
  const [resultadoCrudo, enviar, enviando] = useActionState(accion, null);
  const [estado, despachar] = useReducer(reducir, organizacionInicial, estadoInicialCon);
  const yaAtendido = useRef<Resultado | null>(null);

  // El modal se cierra en cuanto la accion responde bien, y se cierra aqui,
  // derivado, no con un `setAbierto(false)` dentro del efecto. Importa por el
  // aviso: el `<dialog>` vive en la capa superior del navegador y los avisos
  // se pintan debajo de ella, asi que con el modal abierto «Oportunidad
  // creada» pasaba sus cuatro segundos detras del fondo oscurecido mientras la
  // navegacion al detalle tardaba en llegar. Creada, no hay nada que seguir
  // editando: la pantalla siguiente es el detalle.
  const panelAbierto = abierto && !resultadoCrudo?.ok;

  // Lo que se muestra: el resultado muere al cerrar el panel (§51). Cancelar y
  // volver a abrir ya no devuelve los avisos de los campos que faltaban.
  const resultado = useResultadoVivo(resultadoCrudo, panelAbierto);

  const problemas = useProblemas(resultado);
  const alEnviar = useEnvioQueConserva(enviar);
  const [cargandoContactos, iniciarCarga] = useTransition();

  const [pipelineId, setPipelineId] = useState(() => pipelines[0]?.id ?? "");
  const [stageId, setStageId] = useState(() => primeraEtapaDe(pipelines[0]));
  const [cierre, setCierre] = useState("");

  const pipeline = pipelines.find((p) => p.id === pipelineId) ?? pipelines[0];
  const etapas = pipeline?.stages ?? [];
  const etapaElegida = etapas.find((e) => e.id === stageId);
  const prefijo = prefijoDe(estado.organizacion);

  /**
   * Solo una compuerta en ADVERTENCIA se puede omitir. Ofrecer el botón sobre
   * una BLOQUEANTE sería prometer algo que el servidor va a rechazar: se
   * pulsaría, se vería el mismo error, y nada diría que ese camino no existe.
   */
  const puedeOmitir =
    resultado != null &&
    !resultado.ok &&
    resultado.motivo === "COMPUERTA" &&
    etapaElegida?.gateMode === "ADVERTENCIA";

  /**
   * Elegir cuenta trae sus contactos para el desplegable de persona principal.
   * La respuesta viaja etiquetada con la cuenta que la pidió y el reductor la
   * descarta si ya se eligió otra: quien cambia de empresa antes de que llegue
   * no ve los contactos de la anterior.
   */
  function elegirOrganizacion(eleccion: Eleccion) {
    despachar({ tipo: "ELEGIR_ORGANIZACION", eleccion });
    problemas.corregir("organizacionNombre");
    if (eleccion.tipo !== "EXISTENTE") return;

    const de = eleccion.id;
    iniciarCarga(async () => {
      const lista = await cargarPersonas(de);
      despachar({ tipo: "RECIBIR_CONTACTOS", de, lista });
    });
  }

  function cambiarPipeline(id: string) {
    setPipelineId(id);
    setStageId(primeraEtapaDe(pipelines.find((p) => p.id === id)));
  }

  /**
   * Lo que pasa cuando la acción responde.
   *
   * Los problemas de campo, compuerta y confirmación **no** se avisan aquí: ya
   * se pintan dentro del formulario, que es donde se corrigen (§13.5). Solo
   * salen en aviso los que no tienen nada que corregir en pantalla —no puedes,
   * o algo cambió—, y eso lo decide `avisarSiCorresponde` en un solo lugar para
   * que ningún problema se muestre dos veces.
   */
  useEffect(() => {
    if (!resultadoCrudo || yaAtendido.current === resultadoCrudo) return;
    yaAtendido.current = resultadoCrudo;

    if (!resultadoCrudo.ok) {
      avisarSiCorresponde(resultadoCrudo);
      return;
    }

    avisar.exito("Oportunidad creada", resultadoCrudo.datos.folio);

    // §8.3 · avanzar pese a una compuerta queda registrado y alimenta el reporte
    // semanal de incumplimiento. Enterarse por ese reporte, una semana después,
    // es enterarse tarde.
    if (resultadoCrudo.datos.gateOverride) {
      avisar.advertencia(
        "Nació sin cumplir los requisitos de la etapa",
        "Queda registrado en su historial y en el reporte semanal de incumplimiento.",
      );
    }

    router.push(`/oportunidades/${resultadoCrudo.datos.id}`);
  }, [resultadoCrudo, router]);

  function limpiar() {
    despachar({ tipo: "LIMPIAR", organizacion: organizacionInicial });
    setCierre("");
    setPipelineId(pipelines[0]?.id ?? "");
    setStageId(primeraEtapaDe(pipelines[0]));
    problemas.reiniciar();
    setAbierto(false);
  }

  /** Abrir con una cuenta puesta trae sus contactos, igual que si se hubiera elegido a mano. */
  function abrir() {
    setAbierto(true);
    if (organizacionInicial && estado.contactos === null) {
      const de = organizacionInicial.id;
      iniciarCarga(async () => {
        const lista = await cargarPersonas(de);
        despachar({ tipo: "RECIBIR_CONTACTOS", de, lista });
      });
    }
  }

  const nombreDeOrganizacion =
    estado.organizacion.tipo === "VACIA" ? "" : estado.organizacion.nombre;

  return (
    <>
      <Boton onClick={abrir}>Nueva oportunidad</Boton>

      <Panel
        titulo="Nueva oportunidad"
        abierto={panelAbierto}
        alCerrar={limpiar}
        ancho="lg"
        pie={
          <>
            <p className="max-w-sm text-xs leading-snug text-texto-tenue">
              La organización y la persona se crean aquí mismo, en la misma operación. Las líneas
              de producto llegan con el cotizador.
            </p>
            <div className="flex items-center gap-2">
              <Boton variante="fantasma" type="button" onClick={limpiar}>
                Cancelar
              </Boton>
              {puedeOmitir && (
                <Boton
                  variante="secundario"
                  type="submit"
                  form={idFormulario}
                  name="omitirCompuerta"
                  value="true"
                >
                  Crear de todos modos
                </Boton>
              )}
              <Boton type="submit" form={idFormulario} disabled={enviando}>
                {enviando ? "Creando…" : "Crear oportunidad"}
              </Boton>
            </div>
          </>
        }
      >
        {/* Se envía desde onSubmit y no con action=: ver useEnvioQueConserva. La key
            cambia al cancelar y remonta el formulario: así vuelven a su valor por
            omisión los campos no controlados —importe, tipo, cargo— que un envío
            rechazado, en cambio, conserva. */}
        <form
          key={estado.generacion}
          id={idFormulario}
          onSubmit={alEnviar}
          onChange={problemas.alCambiar}
          className="flex flex-col gap-5"
        >
          {/* Lo que el autocompletado y el desplegable resolvieron, para que viaje en el FormData. */}
          <input
            type="hidden"
            name="organizationId"
            value={estado.organizacion.tipo === "EXISTENTE" ? estado.organizacion.id : ""}
          />
          <input type="hidden" name="organizacionNombre" value={nombreDeOrganizacion} />
          <input
            type="hidden"
            name="primaryPersonId"
            value={estado.persona.tipo === "EXISTENTE" ? estado.persona.id : ""}
          />

          <CamposDeContacto
            organizacion={estado.organizacion}
            persona={estado.persona}
            rolesDeComite={rolesDeComite}
            contactos={estado.contactos}
            cargandoContactos={cargandoContactos}
            problema={problemas.problema}
            buscarOrganizaciones={buscarOrganizaciones}
            alElegirOrganizacion={elegirOrganizacion}
            alElegirPersona={(eleccion: Eleccion) => despachar({ tipo: "ELEGIR_PERSONA", eleccion })}
          />

          <Campo
            etiqueta="Nombre de la oportunidad"
            htmlFor="name"
            anotacion={nombreEsSugerido(estado) && prefijo ? "sugerido" : null}
            problema={problemas.problema("name")}
          >
            <Entrada
              id="name"
              name="name"
              value={estado.nombre}
              onChange={(e) => despachar({ tipo: "ESCRIBIR_NOMBRE", nombre: e.target.value })}
              placeholder="Servicio o proyecto que se va a vender"
              problema={problemas.problema("name")}
            />
          </Campo>

          <CamposComerciales
            pipelines={pipelines}
            pipelineId={pipelineId}
            etapas={etapas}
            stageId={stageId}
            cierre={cierre}
            origenes={origenes}
            propietarios={propietarios}
            preventas={preventas}
            usuarioActual={usuarioActual}
            puedeAsignar={puedeAsignar}
            problema={problemas.problema}
            alCambiarPipeline={cambiarPipeline}
            alCambiarEtapa={setStageId}
            alCambiarCierre={setCierre}
          />

          <AvisosDeAccion resultado={resultado} />
        </form>
      </Panel>
    </>
  );
}
