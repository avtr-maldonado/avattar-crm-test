import { requireSession } from "@/lib/auth/session";
import { can, type Session } from "@/lib/auth/permissions";
import {
  configuracionDeCatalogos,
  configuracionDePermisos,
  configuracionDePipelines,
  configuracionDePolitica,
  usuariosPorRol,
} from "@/lib/scope/configuracion";
import { autenticadosSinPerfil, listUsuarios, type FiltrosDeUsuarios } from "@/lib/scope/usuarios";
import { administraUsuario, paisesQueAdministra, rolesQueAdministra } from "@/lib/domain/userAccess";
import type { Role } from "@/lib/dto";
import { formatPercent, toClient } from "@/lib/money";
import { ETIQUETA_ROL, iniciales, NOMBRE_PAIS } from "@/lib/etiquetas";
import { BarraSuperior } from "@/components/ui/BarraSuperior";
import { Avatar, Boton, EstadoVacio, Pastilla } from "@/components/ui/primitivas";
import { Pestanas, type Pestana } from "@/components/oportunidad/Pestanas";
import { FormularioDeUsuario } from "@/components/admin/FormularioDeUsuario";
import { MatrizDePermisos } from "@/components/admin/MatrizDePermisos";
import { FiltrosDeUsuarios as PastillasDeUsuarios } from "@/components/admin/FiltrosDeUsuarios";
import { PERMISOS_CON_TOPE } from "@/lib/domain/permisos";
import { CatalogoDeProspectos } from "@/components/admin/CatalogoDeProspectos";
import { catalogosDeProspectosParaAdministrar, rubricaParaAdministrar } from "@/lib/scope/leads";
import { RubricaDeCalificacion } from "@/components/admin/RubricaDeCalificacion";
import {
  activarCampanaAccion,
  activarCanalAccion,
  cambiarPermisoAccion,
  crearUsuarioAccion,
  darAccesoAccion,
  editarUsuarioAccion,
  guardarCampanaAccion,
  guardarCanalAccion,
  guardarRubricaAccion,
} from "./acciones";

/**
 * P-11 · Configuración.
 *
 * «Pipelines y etapas · Catálogos · Roles y permisos · Política comercial.»
 * Hasta el 29-oct-2026 era «Administración» y solo entraba Administración;
 * desde §55 es de todos y cada pestaña decide quién la ve: pipelines y
 * catálogos son el vocabulario del sistema y los consulta cualquier rol;
 * Usuarios, quien administra usuarios (Administración y Gerencia, por la
 * matriz); Roles y permisos, solo Administración (§40); la política, quien
 * tiene su permiso.
 *
 * ## Para qué sirve esta pantalla ahora mismo
 *
 * Es donde INV-05 se vuelve verificable: **todo umbral del sistema tiene que
 * aparecer aquí**. Si alguno no está, es que quedó escrito en el código, que es
 * exactamente lo que el invariante prohíbe.
 *
 * Y sirve a algo inmediato del proyecto: varias de estas cifras son supuestos
 * pendientes de que el negocio los confirme (Q-04, Q-08, Q-09). Los que lo son
 * están marcados, para que revisarlos sea leer una pantalla en vez de perseguir
 * un documento.
 *
 * ## Pipelines, catálogos y política siguen en lectura
 *
 * §17 asigna a E1 «P-11 pipelines y catálogos». Editarlos es una mutación con
 * bitácora en la misma transacción (INV-09) y llega con el resto de las
 * acciones. Mientras tanto, ver la configuración ya permite confirmarla.
 *
 * ## Usuarios sí se administran desde aquí
 *
 * El alta de usuarios es un acto administrativo (diseño §3.2): no hay
 * autoaprovisionamiento. La pestaña Usuarios es ese acto, con permiso propio
 * (`ADMINISTRAR_USUARIOS`): alta previa por correo, edición de rol y países, y
 * acceso para quien ya entró con Microsoft y cayó en «sin acceso». Gerencia
 * administra a su equipo —vendedores y preventas de sus países— y a nadie más
 * (`administraUsuario`, §55): el formulario solo le ofrece eso, y la fila de
 * quien no administra no trae «Editar».
 */
const PESTANAS_DE_TODOS = [
  { clave: "pipelines", etiqueta: "Pipelines y etapas" },
  { clave: "catalogos", etiqueta: "Catálogos" },
] as const;

const ROLES = ["VENDEDOR", "GERENTE_PAIS", "DIRECCION", "ADMINISTRADOR", "PREVENTA", "MARKETING"] as const;

export default async function ConfiguracionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [session, sp] = await Promise.all([requireSession(), searchParams]);

  // §55 · qué pestañas ve cada quien. Roles y permisos va por rol y no por
  // permiso: un permiso para editar permisos se podría quitar a sí mismo (§40).
  const puedeAdministrarUsuarios = can(session, "ADMINISTRAR_USUARIOS");
  const esAdministracion = session.role === "ADMINISTRADOR";
  const puedeVerPolitica = can(session, "EDITAR_POLITICA_COMERCIAL");
  // §68 · canales y campañas los administra quien gestiona prospectos.
  const puedeAdministrarProspectos = can(session, "GESTIONAR_PROSPECTOS");

  const pestanas: Pestana[] = [
    ...PESTANAS_DE_TODOS.map((p) => ({ ...p })),
    ...(puedeAdministrarProspectos ? [{ clave: "prospectos", etiqueta: "Prospectos" }] : []),
    ...(puedeAdministrarUsuarios ? [{ clave: "usuarios", etiqueta: "Usuarios" }] : []),
    ...(esAdministracion ? [{ clave: "permisos", etiqueta: "Roles y permisos" }] : []),
    ...(puedeVerPolitica ? [{ clave: "politica", etiqueta: "Política comercial" }] : []),
  ];
  const filtros = filtrosDeUsuariosDe(sp);

  const solicitada = typeof sp.p === "string" ? sp.p : null;
  const activa =
    solicitada && pestanas.some((p) => p.clave === solicitada)
      ? solicitada
      : pestanas[0].clave;

  return (
    <>
      <BarraSuperior
        titulo="Configuración"
        usuario={{
          nombre: session.name,
          correo: session.email,
          iniciales: iniciales(session.name),
          rol: session.role,
          paises: session.countryCodes,
        }}
      />

      <div className="flex-1 overflow-y-auto px-4 py-6 lg:px-8">
        {/* §83 · en el teléfono solo Usuarios; las demás pestañas son de escritorio. */}
        <Pestanas
          pestanas={pestanas.map((p) => ({ ...p, soloEscritorio: p.clave !== "usuarios" }))}
          activa={activa}
          hrefDe={(clave) => `/configuracion?p=${clave}`}
        />

        {activa !== "usuarios" && (
          <div className="mt-6 md:hidden">
            <EstadoVacio
              titulo="Esta sección es de escritorio"
              explicacion="En el teléfono, Configuración solo tiene Usuarios."
              accion={
                puedeAdministrarUsuarios ? (
                  <Boton href="/configuracion?p=usuarios">Ir a Usuarios</Boton>
                ) : (
                  <Boton href="/actividades" variante="secundario">Ir a Actividades</Boton>
                )
              }
            />
          </div>
        )}

        <div className={activa === "usuarios" ? "mt-6" : "mt-6 max-md:hidden"}>
          {activa === "pipelines" && <TabPipelines />}
          {activa === "catalogos" && <TabCatalogos />}
          {activa === "prospectos" && <TabProspectos />}
          {activa === "permisos" && <TabPermisos session={session} />}
          {activa === "usuarios" && <TabUsuarios session={session} filtros={filtros} />}
          {activa === "politica" && <TabPolitica />}
        </div>
      </div>
    </>
  );
}

// ────────────────────────────────────────────────────── Pipelines y etapas

async function TabPipelines() {
  const pipelines = await configuracionDePipelines();

  return (
    <div className="space-y-6">
      {pipelines.map((p) => (
        <section
          key={p.id}
          className="rounded-md border border-borde bg-superficie-tarjeta p-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-texto-titulo">{p.name}</h2>
            <Pastilla>{NOMBRE_PAIS[p.countryCode]}</Pastilla>
            {p.isRenewal && <Pastilla tono="acento">Renovaciones</Pastilla>}
            {!p.active && <Pastilla tono="peligro">Inactivo</Pastilla>}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-borde text-left">
                  <Th>#</Th>
                  <Th>Etapa</Th>
                  <Th alineacion="derecha">Probabilidad</Th>
                  <Th alineacion="derecha">Días estancada</Th>
                  <Th>Compuerta</Th>
                  <Th>Requisitos de entrada</Th>
                  <Th alineacion="derecha">Oportunidades</Th>
                </tr>
              </thead>
              <tbody>
                {p.stages.map((e) => (
                  <tr key={e.id} className="border-b border-borde last:border-0">
                    <td className="tabular px-2 py-2 text-texto-tenue">{e.position}</td>
                    <td className="px-2 py-2 font-medium text-texto-titulo">
                      {e.name}
                      {e.isClosing && (
                        <span className="ml-2">
                          <Pastilla tono="exito">Cierre</Pastilla>
                        </span>
                      )}
                    </td>
                    <td className="tabular px-2 py-2 text-right">
                      {formatPercent(toClient(e.probability), 0)}
                    </td>
                    <td className="tabular px-2 py-2 text-right">{e.staleAfterDays}</td>
                    <td className="px-2 py-2">
                      <Pastilla tono={e.gateMode === "BLOQUEANTE" ? "peligro" : "alerta"}>
                        {e.gateMode === "BLOQUEANTE" ? "Bloquea" : "Advierte"}
                      </Pastilla>
                    </td>
                    <td className="px-2 py-2">
                      {e.gateRequires.length === 0 ? (
                        <span className="text-texto-tenue">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {e.gateRequires.map((r) => (
                            <code
                              key={r}
                              className="rounded-xs bg-superficie-sutil px-1.5 py-0.5 font-mono text-xs text-texto-cuerpo"
                            >
                              {r}
                            </code>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="tabular px-2 py-2 text-right text-texto-tenue">
                      {e._count.opportunities}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 border-t border-borde pt-4">
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="eyebrow">Pesos MEDDIC</p>
              <SupuestoPendiente q="Q-08" />
            </div>
            <div className="mt-2 flex flex-wrap gap-3">
              {p.meddicWeights.map((w) => (
                <span key={w.component} className="text-xs text-texto-cuerpo">
                  {NOMBRE_COMPONENTE[w.component] ?? w.component}{" "}
                  <span className="tabular font-semibold">{w.weight}</span>
                </span>
              ))}
              <span className="tabular text-xs text-texto-tenue">
                suma {p.meddicWeights.reduce((a, w) => a + w.weight, 0)}
              </span>
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

// ────────────────────────────────────────────────────────────── Catálogos

async function TabCatalogos() {
  const c = await configuracionDeCatalogos();

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Catalogo
        titulo="Tipos de actividad"
        nota="El catálogo que alimenta la agenda y la bitácora."
        filas={c.tiposActividad.map((t) => ({
          id: t.id,
          nombre: t.name,
          activo: t.active,
          usos: t._count.activities,
          marca: t.hasTranscript ? "Transcripción" : undefined,
        }))}
      />
      <Catalogo
        titulo="Tipos de documento"
        nota="Los marcados como contrato satisfacen la compuerta CONTRATO_O_OC_CARGADO."
        filas={c.tiposDocumento.map((t) => ({
          id: t.id,
          nombre: t.name,
          activo: t.active,
          usos: t._count.documents,
          marca: t.isContract ? "Contrato" : undefined,
        }))}
      />
      <Catalogo
        titulo="Motivos de pérdida"
        nota="Los marcados exigen nombrar al competidor."
        filas={c.motivosPerdida.map((m) => ({
          id: m.id,
          nombre: m.name,
          activo: m.active,
          usos: m._count.opportunities,
          marca: m.requiresCompetitor ? "Exige competidor" : undefined,
        }))}
      />
      <Catalogo
        titulo="Roles de comité"
        nota="Anclan el decisor económico y el campeón de MEDDIC a personas reales."
        filas={c.rolesComite.map((r) => ({
          id: r.id,
          nombre: r.name,
          activo: r.active,
          usos: r._count.people,
        }))}
      />
      <Catalogo
        titulo="Orígenes de oportunidad"
        filas={c.origenes.map((o) => ({
          id: o.id,
          nombre: o.name,
          activo: o.active,
          usos: o._count.opportunities,
        }))}
      />
      <Catalogo
        titulo="Familias de producto"
        filas={c.familias.map((f) => ({
          id: f.id,
          nombre: f.name,
          activo: f.active,
          usos: f._count.products,
        }))}
      />
    </div>
  );
}

function Catalogo({
  titulo,
  nota,
  filas,
}: {
  titulo: string;
  nota?: string;
  filas: { id: string; nombre: string; activo: boolean; usos: number; marca?: string }[];
}) {
  return (
    <section className="rounded-md border border-borde bg-superficie-tarjeta p-5">
      <h2 className="text-sm font-semibold text-texto-titulo">{titulo}</h2>
      {nota && <p className="mt-0.5 text-xs text-texto-tenue">{nota}</p>}

      <ul className="mt-3 divide-y divide-borde">
        {filas.map((f) => (
          <li key={f.id} className="flex items-center gap-2 py-1.5 text-sm">
            <span className={f.activo ? "text-texto-cuerpo" : "text-texto-tenue line-through"}>
              {f.nombre}
            </span>
            {f.marca && <Pastilla tono="acento">{f.marca}</Pastilla>}
            {!f.activo && <Pastilla>Inactivo</Pastilla>}
            <span
              className="tabular ml-auto text-xs text-texto-tenue"
              title="Veces que se usa. MD-05: los catálogos se desactivan, nunca se eliminan."
            >
              {f.usos}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ─────────────────────────────────────────── Canales y campañas · §68

async function TabProspectos() {
  const [{ canales, campanas }, rubrica] = await Promise.all([catalogosDeProspectosParaAdministrar(), rubricaParaAdministrar()]);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <CatalogoDeProspectos tipo="canal" filas={canales} guardar={guardarCanalAccion} activar={activarCanalAccion} />
      <CatalogoDeProspectos
        tipo="campana"
        filas={campanas}
        canales={canales.map(({ id, name, active }) => ({ id, name, active }))}
        guardar={guardarCampanaAccion}
        activar={activarCampanaAccion}
      />
      <RubricaDeCalificacion criterios={rubrica} guardar={guardarRubricaAccion} />
    </div>
  );
}

// ─────────────────────────────────────────────────────── Roles y permisos

async function TabPermisos({ session }: { session: Session }) {
  const [permisos, porRol] = await Promise.all([configuracionDePermisos(), usuariosPorRol()]);

  return (
    <MatrizDePermisos
      permisos={permisos}
      roles={ROLES}
      etiquetas={ETIQUETA_ROL}
      usuariosPorRol={porRol}
      conTope={[...PERMISOS_CON_TOPE]}
      // §40 · por rol, no por permiso: un permiso para editar permisos se
      // podría quitar a sí mismo. La edición se enciende con un botón (§43).
      puedeEditar={session.role === "ADMINISTRADOR"}
      accion={cambiarPermisoAccion}
    />
  );
}

// ─────────────────────────────────────────────────────────────── Usuarios

/**
 * Quién puede entrar y con qué alcance.
 *
 * Primero lo que pide acción: quienes ya entraron con Microsoft y no tienen
 * perfil. Cayeron en «sin acceso» y están esperando a que alguien los vea. Si
 * no hay ninguno, la sección no aparece: un bloque vacío que dice «no hay
 * pendientes» es ruido en una pantalla que se abre poco.
 */
async function TabUsuarios({ session, filtros }: { session: Session; filtros: FiltrosDeUsuarios }) {
  const [usuarios, pendientes] = await Promise.all([
    listUsuarios(session, filtros),
    autenticadosSinPerfil(session),
  ]);
  // §55 · lo que esta sesión puede asignar: todo para Administración, el
  // equipo para Gerencia. El formulario no ofrece lo que el servidor rechazaría.
  const roles = rolesQueAdministra(session);
  const paises = paisesQueAdministra(session);
  const hayFiltros = filtros.activos !== undefined || (filtros.roles?.length ?? 0) > 0;


  /** «Editar» de un usuario, igual en la tarjeta y en la fila; sin él para quien no se administra (§55). */
  function editorDe(u: (typeof usuarios)[number]) {
    if (!administraUsuario(session, u)) return null;
    return (
      <FormularioDeUsuario
        modo="edicion"
        usuario={{
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          countryCodes: u.countryCodes,
          active: u.active,
          esYo: u.id === session.userId,
        }}
        roles={roles}
        paises={paises}
        accion={editarUsuarioAccion}
        variante="fantasma"
      />
    );
  }
  return (
    <div className="space-y-6">
      {pendientes.length > 0 && (
        <section className="rounded-md border border-borde bg-superficie-tarjeta p-5">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-texto-titulo">
              Entraron con Microsoft y no tienen perfil
            </h2>
            <Pastilla tono="alerta">
              {pendientes.length} {pendientes.length === 1 ? "pendiente" : "pendientes"}
            </Pastilla>
          </div>
          <p className="mt-0.5 text-xs text-texto-tenue">
            Vieron la pantalla de «sin acceso». Al darles rol y país quedan vinculados y su
            siguiente ingreso ya entra.
          </p>

          <ul className="mt-3 divide-y divide-borde">
            {pendientes.map((p) => (
              <li key={p.authUserId} className="flex flex-wrap items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-texto-titulo">
                    {p.name ?? p.email}
                  </p>
                  <p className="truncate text-xs text-texto-tenue">
                    {p.email}
                    {p.lastSignInAt && ` · entró ${FECHA.format(p.lastSignInAt)}`}
                  </p>
                </div>
                <FormularioDeUsuario
                  modo="acceso"
                  pendiente={{ authUserId: p.authUserId, email: p.email, name: p.name }}
                  roles={roles}
                  paises={paises}
                  accion={darAccesoAccion}
                  variante="primario"
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-md border border-borde bg-superficie-tarjeta">
        <div className="flex flex-wrap items-center gap-3 border-b border-borde px-5 py-4">
          <h2 className="text-sm font-semibold text-texto-titulo">Usuarios</h2>
          <span className="tabular text-xs text-texto-tenue">{usuarios.length}</span>
          {/* Estado y rol viven en la URL (INV-10) y recortan después del alcance (§55). */}
          <PastillasDeUsuarios
            activos={{
              estado: filtros.activos === undefined ? null : filtros.activos ? "activos" : "inactivos",
              roles: [...(filtros.roles ?? [])],
            }}
            roles={ROLES.map((r) => ({ valor: r, etiqueta: ETIQUETA_ROL[r] }))}
          />
          <div className="ml-auto">
            <FormularioDeUsuario modo="alta" roles={roles} paises={paises} accion={crearUsuarioAccion} />
          </div>
        </div>

        {/* §83 · bajo 768 px, una tarjeta por usuario con su «Editar»; la tabla, desde 768 px. */}
        <ul className="divide-y divide-borde md:hidden">
          {usuarios.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-texto-tenue">
              {hayFiltros ? "Nadie con esos filtros." : "Todavía no hay usuarios a tu alcance."}
            </li>
          )}
          {usuarios.map((u) => (
            <li key={u.id} className="px-4 py-3">
              <div className="flex items-start gap-2">
                <Avatar iniciales={u.initials} titulo={u.name} />
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${u.active ? "text-texto-titulo" : "text-texto-tenue"}`}>
                    {u.name}
                    {u.id === session.userId && <span className="ml-2 text-xs font-normal text-texto-tenue">tú</span>}
                  </p>
                  <p className="truncate text-xs text-texto-tenue">{u.email}</p>
                </div>
                {editorDe(u)}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-texto-cuerpo">{ETIQUETA_ROL[u.role]}</span>
                {u.countryCodes.map((p) => (
                  <Pastilla key={p}>{p}</Pastilla>
                ))}
                {u.vinculado ? <Pastilla tono="exito">Vinculado</Pastilla> : <span className="text-texto-tenue">Pendiente de primer ingreso</span>}
                {!u.active && <Pastilla tono="peligro">Sin acceso</Pastilla>}
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-sm">
            <thead className="bg-superficie-sutil">
              <tr className="text-left">
                <Th>Usuario</Th>
                <Th>Rol</Th>
                <Th>Países</Th>
                <Th>Microsoft</Th>
                <Th>Estado</Th>
                <Th alineacion="derecha">&nbsp;</Th>
              </tr>
            </thead>
            <tbody>
              {usuarios.length === 0 && (
                <tr className="border-t border-borde">
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-texto-tenue">
                    {hayFiltros ? "Nadie con esos filtros." : "Todavía no hay usuarios a tu alcance."}
                  </td>
                </tr>
              )}
              {usuarios.map((u) => (
                <tr key={u.id} className="border-t border-borde">
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Avatar iniciales={u.initials} titulo={u.name} />
                      <div className="min-w-0">
                        <p className={`truncate font-medium ${u.active ? "text-texto-titulo" : "text-texto-tenue"}`}>
                          {u.name}
                          {u.id === session.userId && (
                            <span className="ml-2 text-xs font-normal text-texto-tenue">tú</span>
                          )}
                        </p>
                        <p className="truncate text-xs text-texto-tenue">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">{ETIQUETA_ROL[u.role]}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex flex-wrap gap-1">
                      {u.countryCodes.map((p) => (
                        <Pastilla key={p}>{p}</Pastilla>
                      ))}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    {u.vinculado ? (
                      <Pastilla tono="exito">Vinculado</Pastilla>
                    ) : (
                      <span className="text-xs text-texto-tenue">Pendiente de primer ingreso</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {u.active ? (
                      <span className="text-xs text-texto-cuerpo">Con acceso</span>
                    ) : (
                      <Pastilla tono="peligro">Sin acceso</Pastilla>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    {editorDe(u)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/** `estado=activos|inactivos` y `rol=` repetido, como los filtros del pipeline (INV-10). */
function filtrosDeUsuariosDe(sp: Record<string, string | string[] | undefined>): FiltrosDeUsuarios {
  const estado = typeof sp.estado === "string" ? sp.estado : undefined;
  const crudos = Array.isArray(sp.rol) ? sp.rol : typeof sp.rol === "string" ? [sp.rol] : [];
  const roles = crudos.filter((r): r is Role => (ROLES as readonly string[]).includes(r));
  return {
    activos: estado === "activos" ? true : estado === "inactivos" ? false : undefined,
    roles,
  };
}

const FECHA = new Intl.DateTimeFormat("es-MX", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// ─────────────────────────────────────────────────────── Política comercial

async function TabPolitica() {
  const paises = await configuracionDePolitica();

  return (
    <div className="space-y-6">

      {paises.map((pais) => (
        <section
          key={pais.code}
          className="rounded-md border border-borde bg-superficie-tarjeta p-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-texto-titulo">{pais.name}</h2>
            <Pastilla>{pais.code}</Pastilla>
            <Pastilla>{pais.currency}</Pastilla>
          </div>

          {!pais.commercialPolicy ? (
            <p className="mt-3 text-sm text-coral">
              Sin política comercial configurada. Este país no puede operar: las
              lecturas de umbral fallan a propósito en vez de inventar valores.
            </p>
          ) : (
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
              <Umbral
                etiqueta="MEDDIC para cierre"
                valor={String(pais.commercialPolicy.meddicMinToClosing)}
              />
              <Umbral
                etiqueta="MEDDIC para compromiso"
                valor={String(pais.commercialPolicy.meddicMinToCommit)}
              />
              <Umbral
                etiqueta="Oportunidad sin actividad"
                valor={`${pais.commercialPolicy.noActivityAfterDays} días`}
              />
              <Umbral
                etiqueta="Primer contacto de prospectos"
                valor={`${pais.commercialPolicy.leadFirstContactSlaHours} h`}
              />
              <Umbral
                etiqueta={pais.taxLabel}
                valor={formatPercent(toClient(pais.taxRate))}
                nota="Se copia a la cotización al crearla"
                pendiente={pais.code === "MX" ? undefined : "Q-04"}
              />
              <Umbral
                etiqueta="Inicio de año fiscal"
                valor={MES[pais.fiscalYearStartMonth - 1]}
                nota="Resuelve los preajustes de fecha"
                pendiente="Q-02"
              />
              <Umbral etiqueta="Zona horaria" valor={pais.timezone} />
            </dl>
          )}
        </section>
      ))}
    </div>
  );
}

function Umbral({
  etiqueta,
  valor,
  nota,
  pendiente,
}: {
  etiqueta: string;
  valor: string;
  nota?: string;
  pendiente?: string;
}) {
  return (
    <div>
      <dt className="eyebrow flex items-center gap-1.5">
        {etiqueta}
        {pendiente && <SupuestoPendiente q={pendiente} />}
      </dt>
      <dd className="tabular mt-0.5 text-sm font-semibold text-texto-titulo">{valor}</dd>
      {nota && <p className="mt-0.5 text-xs text-texto-tenue">{nota}</p>}
    </div>
  );
}

/**
 * Marca un valor que todavía es un supuesto.
 *
 * `docs/decisiones-pendientes.md` los lista, pero un documento no se consulta
 * mientras se mira una pantalla. Marcarlos aquí convierte «revisar los
 * supuestos» en leer P-11 con el cliente enfrente.
 */
function SupuestoPendiente({ q }: { q: string }) {
  return (
    <span title={`Valor asumido, pendiente de confirmar con el negocio (${q})`}>
      <Pastilla tono="alerta">{q}</Pastilla>
    </span>
  );
}

function Th({
  children,
  alineacion = "izquierda",
}: {
  children: React.ReactNode;
  alineacion?: "izquierda" | "derecha";
}) {
  return (
    <th
      className={`eyebrow px-2 py-2 font-medium ${alineacion === "derecha" ? "text-right" : ""}`}
    >
      {children}
    </th>
  );
}

const NOMBRE_COMPONENTE: Record<string, string> = {
  METRICAS: "Métricas",
  DECISOR_ECONOMICO: "Decisor económico",
  CRITERIOS_DECISION: "Criterios",
  PROCESO_DECISION: "Proceso",
  DOLOR_IDENTIFICADO: "Dolor",
  CAMPEON: "Campeón",
};

const MES = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];
