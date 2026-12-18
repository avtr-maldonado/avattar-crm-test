# CRM Avattar · Contrato de trabajo

CRM de ventas para Avattar IT Solutions (consultoría de TI, opera en México, Colombia y Chile).
Reemplaza a Pipedrive. Lo que lo distingue: gobierna **margen** y **cobro**, no solo etapas.

**La especificación completa está en `docs/CRM-AVTR-SPEC.md`.** Este archivo es el resumen que
siempre debe estar en contexto. Cuando una tarea toque modelo de datos, reglas de negocio,
pantallas o criterios de aceptación, **lee la sección correspondiente del spec antes de escribir
código**. No deduzcas reglas de negocio: o están en el spec, o están en §18 como pregunta abierta.

Dos documentos más mandan sobre el spec cuando hay conflicto, porque son posteriores:

- `docs/superpowers/specs/2026-09-01-crm-avattar-e0-e1-design.md` — decisiones de construcción
  tomadas con el negocio, incluida la de monomoneda.
- `docs/decisiones-pendientes.md` — qué se asumió, dónde vive ese supuesto y qué cuesta cambiarlo.

Las preguntas abiertas van de `Q-01` a `Q-17` (§18 del spec). Las que nacieron construyendo —quién
reasigna, quién edita contactos, qué pasa al quitar un documento, el bucket en público— están
razonadas en `decisiones-pendientes.md` §10 a §13. **No se resuelven en el código: se anotan.**

## Stack

Next.js (App Router) · TypeScript · Prisma · PostgreSQL (Supabase) · Tailwind · Server Actions.
Recharts solo en Análisis de ventas, cargado con `next/dynamic` (decisiones §35).
Autenticación con Microsoft Entra ID vía Supabase Auth.

Supabase es **identidad y almacenamiento**, no la capa de datos: los datos de negocio pasan por
Prisma a través de `lib/scope`. RLS está en deny-all como respaldo, no como autorización — RLS
filtra filas, y el invariante más delicado del sistema (INV-02) es de columnas.

## Los quince invariantes

Nunca se violan. Si una tarea parece exigirlo, la tarea está mal planteada: dilo en lugar de
improvisar. Detalle en `docs/CRM-AVTR-SPEC.md` §3.

1. **INV-01** Toda lectura de oportunidades, organizaciones, actividades y objetivos pasa por
   `lib/scope`. Nunca `prisma.opportunity.findMany` directo en una ruta, componente o acción.
2. **INV-02** El costo y la utilidad **no se serializan** para quien no tiene `VER_COSTO`.
   Ocultarlos en el componente no cuenta. Selectores explícitos, nunca `select: *`.
3. **INV-03** El dinero es `Decimal(18,4)` y se opera con `Decimal`, nunca con `number`. Los
   porcentajes se guardan como fracción (`0.1500` = 15 %).
4. **INV-04** Todo importe viaja con su moneda. Bajo monomoneda (D-A) esa moneda es siempre `USD`.
5. **INV-05** Ningún umbral en el código. Umbrales de descuento, mínimos MEDDIC, días para
   estancada, tasa de impuesto y probabilidad de etapa se leen de la base. Un literal `0.15`,
   `0.16` o `0.30` en `lib/domain` es un defecto. **El piso de margen (RN-05, RN-08) salió del
   sistema el 29-sep-2026 (decisiones §33):** no hay umbral de margen ni precio mínimo por SKU.
6. **INV-06** ~~Una cotización congelada es inmutable. Editar = versión nueva.~~ **Enmendado el 22 de
   septiembre de 2026 (decisiones §21):** una cotización por oportunidad, editable mientras la
   oportunidad está abierta; **cada guardado que deje el total distinto del de la última
   anotación escribe en `AuditLog` el neto anotado antes, el de ahora y qué celdas cambiaron, en
   la misma transacción** (§26, 24-sep), y espeja `amount` y `grossMargin` al momento. Agregar o
   quitar líneas no anota por sí solo; un guardado que no mueve el total no escribe nada. No se
   renumera: la trazabilidad sigue siendo el invariante, solo cambió de forma.
7. **INV-07** No se gana sin cumplir todas las condiciones. La validación vive en el servicio de
   dominio, no en el formulario. **Las condiciones son las de decisiones §25** (24-sep-2026):
   cotización con líneas, hitos capturados y cuadrados con el neto. MEDDIC y documento no se
   exigen para ganar; §25 dice dónde volver a exigirlos.
8. **INV-08** ~~El tipo de cambio se congela al ganar.~~ **Sin efecto bajo monomoneda (D-A).**
   No se renumera: reintroducir multimoneda es reactivarlo.
9. **INV-09** Las acciones sensibles escriben `AuditLog` en la misma transacción. Si el log falla,
   la operación falla.
10. **INV-10** El estado de los filtros vive en la URL (`searchParams`). La **oficina activa** no es
    un filtro: vive en la cookie `crm-oficina` y recorta dentro del alcance, nunca lo amplía
    (`decisiones-pendientes.md` §16).
11. **INV-11** Las banderas de riesgo se calculan, no se capturan. Son dos: sin actividad y
    estancada; el margen bajo dejó de ser bandera (decisiones §27) y se ve en la tarjeta. **Sin
    actividad es abandonada** (§85): nada agendado a futuro, ninguna hecha en N días y más de N días
    de creada; N es `CommercialPolicy.noActivityAfterDays` (14).
12. **INV-12** El folio es inmutable, incluso al reabrir. ~~Consecutivo por año.~~ **Enmendado el 15-dic-2026
    (decisiones §88):** un número consecutivo **global** que empieza en 4000 (`4417`), compatible con el ID del CRM
    anterior; la migración `folio_numerico` renumeró las existentes con `CAMBIAR_FOLIO` en la bitácora. Los
    prospectos siguen con `PRO-AAAA-NNNNN`.
13. **INV-13** Las etapas son datos, no `enum`. Un `switch` por nombre de etapa es un defecto.
    **Excepción razonada (§58):** las nueve etapas de un prospecto (`LeadStage`) son valores fijos
    porque cada una tiene comportamiento propio, como `OpportunityStatus`; la tabla de transiciones
    es pura y con prueba (`lib/domain/leadStages.ts`).
14. **INV-14** La UI siempre en español. Identificadores en inglés.
15. **INV-15** Nada se borra en duro: `deletedAt`, y las consultas lo excluyen por omisión. Aplica a
    Organization, Person, Opportunity, Activity y User (§6). `Document` y `Milestone` se borran en
    duro a propósito; no lo «arregles» sin leer `Q-16`.

## Nomenclatura

Híbrido: **identificadores en inglés, valores de negocio en español.**

```
opportunities.stage_id · quotes.gross_margin        // tablas y campos en inglés
stage.name = "Negociación" · lossReason = "Precio"  // valores visibles en español
Role = VENDEDOR | GERENTE_PAIS | DIRECCION | ADMINISTRADOR | PREVENTA | MARKETING
rutas: /oportunidades /prospectos /contactos /objetivos   // visibles → español
componentes y funciones: OpportunityCard, computeMeddicScore   // inglés
```

`snake_case` en Postgres con `@map`, `camelCase` en el cliente Prisma, modelos `PascalCase`
singular.

## Dónde vive cada cosa

```
lib/db.ts           PrismaClient · SOLO lib/scope y lib/domain pueden importarlo
lib/scope/          alcance por rol → INV-01. Toda consulta empieza aquí. Un lector por pantalla.
                    **Una llave no se mezcla con una relación en la misma escritura de Prisma** (§52): o todo
                    escalar (ownerId, committeeRoleId) o todo anidado, o la operación revienta entera:
                    opportunities, opportunityDetail (el comité trae de cada persona su propietario y los países
                    de este: la página decide «Editar» con administraPersona → §47), organizations, people, productos,
                    cotizaciones, documentos, agenda (bandeja, semana y tablero: pendientes + hechas en 14 días → §42;
                    soloDe: el filtro «solo mías» recorta por responsable dentro del alcance → §52;
                    cada actividad dice si su oportunidad sigue al alcance: `accesible` → §46;
                    con `rango` el tablero lee lo que empieza dentro del lapso → §55;
                    oportunidadesParaAgendar: las abiertas al alcance y la oficina, para «Nueva actividad» → §55),
                    contadores (acotados a la oficina activa),
                    configuracion (la política expone solo lo que una regla lee → §67), pipelines (los de los países de la sesión, para todo rol → §48), busqueda (buscador global: todo el alcance, no la oficina),
                    funnel (historial de etapas para la tasa de paso), objetivos (cuotas + logrado + pipeline;
                    aniosConObjetivos ofrece siempre el año en curso y el siguiente → §55),
                    usuarios (perfiles y quienes entraron sin perfil; la puerta es ADMINISTRAR_USUARIOS y el alcance
                    por rol: Gerencia ve a quienes operan en sus países; filtros de estado y rol después → §55),
                    cotizaciones (getCotizacion y cotizacionVigente: una sola por oportunidad),
                    bitacora (la historia de una oportunidad: etapas, auditoría, actividades hechas y alta),
                    insights (listInsights: las fichas de una oportunidad al alcance, del MCP y del agente → §61, §62) ·
                    agente (§62, §63, sin sesión: expedienteDeOportunidad con select explícito y sin costo, estadoDeAnalisis
                    —último cambio, en curso, última ficha, error—, tomarParaAnalizar: el bloqueo condicionado,
                    ultimoAnalisisSelect) · mcp (los lectores del
                    servidor MCP: buscarOportunidades, actividadesDeOportunidad con cursor, actividadPorId, actividadesPorIds,
                    etapas y usuarios por nombre; nunca costo → §61),
                    analisis (P-09: ganadas con cotización vigente y actividades hechas dentro de un rango de fechas
                    —el lapso, §45—, abiertas con etapa y MEDDIC, objetivos de varios países; costo solo con VER_COSTO),
                    people (personScope: propietario, compartidas y cuentas con oportunidad → §29;
                    usuariosParaCompartir) · organizations (todas las cuentas para todos → §29) ·
                    leads (§58: leadScope —vendedor los asignados **y desde Asignado** (§59), Marketing y Gerencia sus
                    países, Dirección y Administración todo, Preventa nada—, listLeads, getLeadDetail, auditoriaDeProspecto,
                    catalogosDeProspectos (activos para alta; `*ParaFiltrar` con inactivos → §68),
                    catalogosDeProspectosParaAdministrar (Configuración › Prospectos, con usos → §68), vendedoresParaAsignar, contarProspectosPendientes, correosConProspectoAbierto,
                    coincidenciasParaConvertir: la cuenta homónima, sus contactos y la persona por correo → §59)
lib/domain/         reglas de negocio. Puras, con tests: quote, milestone, meddic, stageGate,
                    riskFlags (banderas + evidencia con su número), folio, funnel (embudo y tasa de
                    paso), forecast (columnas por periodo de cierre estimado, ventana fija que avanza,
                    vencidas aparte, lo que queda fuera se cuenta),
                    objectives (avance acumulado → decisiones §17), opportunityField (qué datos se
                    corrigen desde la ficha; lista cerrada, el nombre del campo llega del cliente),
                    bitacora (fusiona y ordena las fuentes de la historia; sin VER_COSTO el costo se
                    nombra pero no se cifra),
                    analisis (los ocho reportes de P-09 como agregaciones puras; cada fila dice qué ítems la suman:
                    aportes, ids, cierres → §43: agruparVentas,
                    completarTrimestres, historicoDeVentas, rentabilidad, embudoDeForecast, cicloDeVenta,
                    antiguedadYEstancamiento, actividadPorVendedor, saludMeddic → decisiones §28),
                    personAccess (administraPersona: quién edita, comparte y transfiere una persona → §29),
                    userAccess (administraUsuario, rolesQueAdministra, paisesQueAdministra: Gerencia administra a
                    vendedores y preventas de sus países, nada más; lo aplican crear, editar y dar acceso → §55),
                    opportunityAccess (veOportunidades: el menú por rol, todos menos Marketing → §66;
                    puedeEditarOportunidad: propietario u oficina, lo aplican los siete servicios que
                    mutan una oportunidad; preventaDe: el responsable de preventa → §39),
                    leadStages (las nueve etapas, su etiqueta y tono, puedeTransitar → §58) · leadSla (estadoDeSla: cumplido,
                    en tiempo, por vencer, vencido; venceEn → §58) · leadAccess (gestionaProspecto, decideComoVentas,
                    convierteProspecto → §58; etapasQueVe: el vendedor desde Asignado, lo aplican alcance, columnas y
                    filtro → §59) · leadMetrics (los cinco indicadores) · leadFolio (PRO-AAAA-NNNNN, contador
                    propio) · csv (parseCsv, aCsv: RFC 4180 sin librería) · xlsx (§69: leerXlsx da las mismas filas de texto que parseCsv;
                    plantillaXlsx con listas de país, canal y campaña activos; exceljs, solo servidor) · leadImport (validarFilas: la previsualización,
                    fila por fila, con cabeceras en español → §58),
                    agenda (estadoDeAgenda y agruparPorEstado: realizada, vencida por día, en progreso, por realizar → §42;
                    filtrarAgenda: estado, tipo y oportunidad recortan en memoria después del alcance → §55;
                    semanaElegida: el lunes que pide la URL, o el de hoy → §44; relojDeAgenda: «hoy» empieza a la
                    medianoche de la zona, lo usa también la pestaña Actividades del detalle → §49).
                    insightFuentes (validarFuentes y citaAparece: cada actividad citada existe al alcance, es de esa
                    oportunidad y contiene la cita → §61),
                    Servicios con transacción:
                    fichaDeAnalisis (§62, §63: marcaDeCambio y anotarCambio —lastChangedAt, la dejan los nueve servicios que mutan
                    una oportunidad—; solicitarAnalisis: permiso ANALIZAR_CON_IA, alcance, abierta, CONFIRMACION si nada cambió
                    desde la última ficha, CONFLICTO si ya está analizando, y el bloqueo; analizarOportunidad: expediente →
                    analista → Zod → validarFuentes con una corrección → fila AGENTE con tokens y GENERAR_ANALISIS con quien pulsó.
                    Nada corre solo. NO es lib/domain/analisis.ts, que son los reportes de P-09),
                    insight (guardarRecomendacion: esquema, alcance, propietario o Gerencia, fuentes; fila nueva por guardado
                    y GUARDAR_RECOMENDACION → §61),
                    opportunity (cambiarFechaGanada: la única corrección de una cerrada, con bitácora → §55),
                    leadScoring (§71: validarRubrica, puntajeDe, sePuedeCalificar; puro) ·
                    leadCatalog (§68: canales y campañas; alta, renombre y desactivar con GESTIONAR_PROSPECTOS,
                    homónimo sin mayúsculas, EDITAR_CATALOGO; conservandoActual para el `<select>` del prospecto),
                    lead (crear, editar, cambiarEtapa, asignar masivo, descartar con motivo, actividades del prospecto,
                    importar, convertir: cuenta y persona reutilizadas o creadas, oportunidad por crearOportunidad,
                    actividades re-apuntadas → §58),
                    activity (registrar y editar; responsable, duración y calendario por
                    parámetro; transcripcionValida: la transcripción solo en tipos con `hasTranscript`,
                    la comparte el prospecto → §60), contact (personas y cuentas; guardarAccesoDePersona comparte y transfiere → §29),
                    product, quoteService, milestoneService, meddicService, document (la lista blanca de formatos vive
                    en formatoDeArchivo, puro: el correo .msg o .eml se reconoce por extensión y baja con su nombre → §89),
                    usuario, objetivo (fijar cuota), permisos (cambiarPermiso: la matriz de §5.2 editable por
                    Administración, nunca su propia columna → §40; catorce permisos, ninguno con tope → §66; la tabla se abre en lectura y la edición
                    se enciende con un botón → §43)
lib/mcp/            el servidor MCP (§61): esquemas (Zod, fuente única: JSON Schema de entrada y salida estricta),
                    cursor (opaco; el corrupto se rechaza), dto (puro, nunca costo ni margen), resultado (ResultadoAccion →
                    respuesta de herramienta con qué hacer), auth (bearer → getClaims con JWKS → client_id obligatorio →
                    sesionDesdeClaims; a Supabase solo se le piden openid email porque rechaza crm:*; crm:read/crm:write se
                    exigen solo si el token los trajera, si no decide la matriz; desafío RFC 9728),
                    alcances (etiquetas del consentimiento), servidor (cinco herramientas, registro de cada llamada),
                    conexion (§87: la URL y el nombre del servidor según el ambiente, para «Conectar MCP»)
lib/agente/         el agente de análisis (§62, §63 a demanda): analista (la interfaz Analista y analistaClaude: SDK oficial,
                    claude-opus-5-5, esfuerzo medium, streaming, fallbacks por omisión, sistema cacheado; configurado() sin
                    ANTHROPIC_API_KEY apaga), expediente (puro: lo que lee el modelo, nunca costo), prompt (sistema, mensaje,
                    corrección), salida (Analisis derivado de GuardarRecomendacion y FORMATO_DE_SALIDA, el JSON Schema de la API),
                    espera (el bloqueo «analizando», enCurso), etiquetas (texto y tono de las cuatro etiquetas, puro, lo usan
                    tarjeta, tabla y pestaña), ficha (leerFicha: la ficha en sus dos formas, la de §64 —diagnóstico y cuatro
                    cuadrantes— y la anterior, que se traduce sin reescribir la base)
lib/acciones.ts     el contrato ResultadoAccion que devuelven TODAS las Server Actions · las reglas puras de qué
                    aviso se apaga y cuándo: corregir/problemaPendiente (al teclear) y darPorVisto (al cerrar el
                    panel → §51)
lib/auth/           session (getSessionResult con React.cache, requireSession; identidad con getClaims, sin red) ·
                    perfil (sesionDesdeClaims: de los claims al perfil y sus permisos, lo comparten la app y el MCP → §61;
                    permisos por rol en caché de proceso → invalidarPermisosEnCache al editar RolePermission;
                    oficinaActiva y menuColapsado leen las cookies de preferencia) · permissions (can)
lib/preferencias.ts nombres y valores de las cookies crm-oficina y crm-menu (puro; lo importa también el cliente)
lib/tiempo.ts       horas de pared ↔ instantes por zona (instanteEn, horaEn, fechaEn), duración, ciudadDe, fechas de
                    pared (sumarDias, lunesDe → §44). Puro;
                    lo importa también el cliente. La zona de una actividad es la del país de la oportunidad
lib/graph/          calendario de Microsoft 365 (F-605): token de aplicación con caché de proceso, evento (puro,
                    con tests) y el adaptador Calendario. Apagado sin AZURE_TENANT_ID/CLIENT_ID/CLIENT_SECRET.
                    Entra al dominio por parámetro; nunca hace fallar el guardado
lib/policy/         lectura de CommercialPolicy y Country → INV-05
lib/money/          Decimal y formateo → INV-03
lib/filters/        definición y parseo de filtros → INV-10 · analisis.ts: los de P-09 (pestaña, filtros y la
                    agrupación de cada reporte en la URL) y hrefDeAnalisis para los conmutadores · lapso.ts (§45: el
                    lapso de Análisis —año fiscal, trimestre fiscal, mes o rango— en la URL como anio=, q=, mes=,
                    desde=/hasta=; rangoDeLapso, etiquetaDeLapso, enElLapso, anioFiscalDeLapso, trimestresDelLapso:
                    la cuota solo se compara con un año o un trimestre fiscal completos)
lib/audit/          auditedTransaction → INV-09. AuditAction es una unión cerrada · mcp (registrarLlamadaMcp: el registro de
                    acceso de cada herramienta, fuera de la transacción, nunca tumba la respuesta → §61)
lib/supabase/       clientes: server (anon + cookies), client, service_role (solo Storage/admin)
components/ui/      primitivas del sistema de diseño · Notificaciones + avisos (el Toaster dentro de una capa `popover`;
                    `elevarCapaDeAvisos` la vuelve a mostrar dos frames después antes de cada aviso y al abrir un Panel, para
                    quedar encima del `<dialog>` en el top layer → §59) · formulario (Panel sobre <dialog>; `cerrarAlFondo` solo en los
                    paneles que muestran y no capturan → §44; **cada apertura remonta los hijos**, porque
                    cerrar un <dialog> oculta pero no desmonta → §51; useEnvioQueConserva envía
                    desde onSubmit para que React no reinicie el formulario cuando la acción devuelve VALIDACION;
                    useProblemas apaga el error de un campo al corregirlo; useResultadoVivo descarta al cerrar el
                    resultado que quedó en pantalla, que vive fuera del panel → §51) · avisos (Sileo)
                    · MenuDeUsuario (ficha, «Conectar MCP» y cierre de sesión desde la barra superior, <dialog> no modal; el panel de
                    ConectarMcp va fuera del menú → §87)
                    · Desplegable + ListaDeVarios/ListaDeUno (las pastillas de filtro con borrador, «Ninguno» y «Aplicar»;
                    salieron de BarraDeFiltros el 30-sep-2026 porque Análisis las usa igual)
                    · SelectorDeVarios (elegir varios de una lista corta buscando por nombre; fichas con «quitar» y
                    un hidden por elegido, la acción lo lee con form.getAll) · el Panel lleva text-left: el <dialog>
                    hereda la alineación del DOM donde se montó · **un panel que puede montarse dos veces en la misma
                    página toma el id de su formulario y de sus campos de `useId`** (§58): con ids fijos el botón del pie
                    envía el formulario equivocado y «no pasa nada»
                    · AyudaEmergente (<details> con un icono junto a la etiqueta; lo usa el campo «Pronóstico»)
                    · §78 teléfono: NavegacionAngosta (☰ y panel lateral con `secciones`) · BuscadorGlobal (lupa que cubre la barra bajo `lg`)
                    · MoverA («Mover a…» con `pointer: coarse` en los Kanban; mismo `mover` que soltar)
                    · BarraDeHerramientas (dos filas: vistas, el botón que muestra u oculta los filtros —cerrados al
                    entrar, §31, con un punto si hay alguno aplicado— y el alta; la usan el pipeline y Actividades → §57)
                    · PanelDeDesglose (el molde único de los popups de desglose: franja de resumen y tabla con la misma
                    anatomía; lo usan DetalleDeEtapa y PanelDeDetalle → §55; abre con `ancho="contenido"`: el Panel
                    crece con la tabla desde 48 rem hasta el viewport, y el scroll horizontal es solo respaldo → §56)
                    · iconos (SVG propios) · ContextoDeBarra (ProveedorDeBarra/useBarra: oficina activa y
                    acciones globales desde el layout) · SelectorDePais · BuscadorGlobal · BarraLateral (cliente,
                    contraíble; el ancho inicial llega del servidor por cookie, sin parpadeo) · FilaEnlazada (la fila
                    de cuentas lleva a la ficha al pulsar cualquier celda; el enlace del nombre sigue siendo el
                    control, el oyente va al DOM como en Panel.cerrarAlFondo → §49)
components/{pipeline,oportunidad,contactos,productos,cotizacion,admin,objetivos,analisis,actividades,prospectos}/   por pantalla
                    prospectos (§58): TablaDeProspectos (casillas, asignación masiva, menú «…» por fila con solo lo que la
                    sesión puede) · KanbanDeProspectos (seis columnas abiertas, arrastre nativo) · TarjetaProspecto ·
                    PastillaDeEtapa/PastillaDeSla/Puntaje · FiltrosDeProspectos (etapa, canal, campaña, vendedor, ingreso) ·
                    BuscadorDeProspectos (`q`) · NuevoProspecto · AsignarProspectos · DescartarProspecto · ConvertirProspecto
                    (§59: tres bloques en un envío —cuenta, contacto, oportunidad— prellenados con lo que el lector encontró;
                    estadoDeConversion es su reductor puro: cambiar de cuenta reinicia al contacto) · ImportarProspectos (dos pasos; `.xlsx` o `.csv` → §69) · MarcarActividad (el círculo de estado pulsable: hecha ↔ pendiente
                    sin abrir el panel, solo para quien edita → §69) · PopupDeProspecto + DetalleDeProspecto (popup en la URL, `p=<id>`, tres
                    pestañas; la fila entera y la tarjeta lo abren) · EditarProspecto (dentro del popup, para quien gestiona) · AccionesDeProspecto ·
                    MenuDeAcciones · formato (DatosDeProspecto, formateadoresDe por zona)
                    actividades: VistaLista · VistaKanban (cuatro columnas de estado, sin arrastre) · VistaSemana (verde
                    hecho, coral vencido, horas por día) · comun (ActividadDeTablero, formatos, PastillaDeEstado) → §42
                    · NavegacionDeSemana (flechas y «Hoy» como enlaces; la semana en la URL `semana=YYYY-MM-DD`) ·
                    formato (rangoDeSemana) → §44 · EnlaceAOportunidad: sin `accesible` no enlaza ni hay lápiz, ficha
                    «Sin acceso» → §46 · FiltrosDeActividades (estado, tipo, oportunidad y lapso como pastillas; sin
                    lapso en la semana → §55) · VistaLista acepta `mostrarOportunidad` para la pestaña del detalle
                    pipeline: TableroKanban · TablaOportunidades · Embudo · Forecast (tablero de columnas
                    por mes o trimestre fiscal de cierre estimado, ventana que avanza; RN-15 y RN-01) ·
                    BarraDeFiltros (§9; Estatus y Pronóstico como
                    desplegables de varios, solo abiertas por omisión → §25, §27; `conservar` mantiene vista y
                    agrupación al aplicar → §31) · DetalleDeEtapa (clic en la barra del embudo: qué
                    oportunidades la suman y cómo pondera) ·
                    TarjetaOportunidad (ganada verde, perdida coral; solo las abiertas se arrastran) ·
                    VacioDePipeline (§46: dos vacíos; sin nada al alcance no se ofrece «Limpiar filtros») ·
                    NuevaOportunidad (`organizacionInicial`: el mismo modal abre desde la ficha de cuenta con la
                    cuenta puesta → §46; estadoDeAlta.estadoInicialCon)
                    oportunidad: ComposerDeActividad (nueva o edición; «Transcripción» solo cuando el tipo elegido
                    la admite → §60; sin `opportunityId` nace con el campo «Oportunidad»
                    y toma zona y responsables del país de la elegida → §55; agendar por omisión, «marcar como hecha»
                    en el pie, tipos en botones con icono y el resto en «Otro…», fecha + inicio + fin en la zona
                    de la oportunidad, responsable; estadoDeActividad es su reductor puro) ·
                    DatoEditable (los cinco datos que se corrigen en la ficha sin abrir el panel, y la fecha ganada de
                    una cerrada → §55) ·
                    Bitacora (línea de tiempo con filtros en la URL) · PanelMeddic (descripción por
                    componente, evidencia en la tarjeta, calificación rápida; parcial sin evidencia se señala
                    «Sin evidencia», confirmar la exige; «Nueva persona…» crea a la del comité desde el panel →
                    RN-30 enmendada, decisiones §24 y §27) · CambioDeEtapa ·
                    EditarOportunidad (disparador «icono»: el lápiz en «Datos de la oportunidad») ·
                    FichaDeAnalisis (§62–§64: la pestaña «Análisis», primera y por omisión: diagnóstico y cuadrícula 2×2 en viñetas
                    —fortalezas, riesgos, siguientes pasos, recomendaciones— con cita y enlace, versiones plegadas, aviso de
                    analizando/falló/apagado) · AnalizarConIa (cliente: el botón, y «Analizar de todos
                    modos» cuando el servidor responde CONFIRMACION) · RefrescoPeriodico (router.refresh cada 5 s mientras analiza) ·
                    CerrarOportunidad (Ganada/Perdida desde cualquier etapa; requisitos con palomita, motivo
                    y competidor → §25) · PanelHitos (neto, asignado y por asignar a la vista; la suma no
                    supera el neto, el % se convierte en el servidor) · PanelDocumentos
                    cotizacion: TablaDeCotizacion (una sola; «Editar» abre las celdas de cantidad, precio,
                    descuento y costo, y agregar o quitar líneas solo vive ahí; «Guardar cambios» las manda en
                    un viaje: una entrada en la bitácora por guardado, solo si el total cambió (§26); sin
                    congelar ni versiones → INV-06 enmendado) · calculoEnVivo (la vista previa al teclear, con decimal.js
                    —la misma librería que Prisma— y una prueba de paridad contra lib/domain/quote; sin VER_COSTO
                    no anticipa margen) · estadoDeEdicion (reductor puro: modo, generación, borrador) ·
                    AbrirCotizacion
                    objetivos: TablaDeObjetivos (la cuadrícula por vendedor y Q1–Q4: se guarda en un viaje, una
                    entrada de bitácora por cuota que cambia → §34; un eslabón ata los cuatro trimestres de un
                    vendedor y cada Q se suelta por separado → §53, regla pura en vinculos.ts; el margen arriba del
                    100 % se evalúa en la hoja, nombra al vendedor y sus trimestres, marca la celda y apaga el
                    guardado → §54, regla pura en margen.ts · FilaDeLaHoja y AvisoDeLaHoja) · TiraDeTrimestres ·
                    TablaDeEquipo
                    admin: CatalogoDeProspectos (canales o campañas, panel por fila con useId → §68) · MatrizDePermisos · FormularioDeUsuario (solo ofrece los roles y países que la sesión administra) ·
                    FiltrosDeUsuarios (estado y rol en la URL → §55)
                    contactos: EditarOrganizacion (envía con useEnvioQueConserva: un error no borra lo tecleado → §48) ·
                    EditarPersona · AccesoDePersona (propietario y con quién se
                    comparte una persona; lo ve solo quien la administra → §29)
                    analisis: FiltrosDeAnalisis (cliente; país, vendedor y lapso como pastillas Desplegable, una navegación
                    por «Aplicar»; parte de la URL viva; producto y tipo dejaron de ser filtros → §36) · SelectorDeLapso
                    (los cuatro modos del lapso en la pastilla: año, trimestre y mes aplican al pulsar; el rango con
                    «Aplicar» → §45) · TablaDeAnalisis + Reporte (tabla de reporte con total, barras de proporción y
                    conmutador por enlaces; las usan Forecast y Actividad) · PestanaVentas · PestanaForecast ·
                    PestanaActividad (servidor; reciben datos acotados y llaman al dominio; sin costo no hay utilidad)
                    · graficas/ (§35: tipos, formato —$328.8K, puro—, datos —de filas con Decimal a puntos con número
                    y tooltip formateado; puro, con pruebas—, paleta, comun —useAgrupacion: la agrupación vive en la
                    URL vía replaceState y useSearchParams—, GraficaDeBarras · GraficaHistorica · GraficaApilada ·
                    GraficaHorizontal (Recharts, cliente) · TarjetasDeVentas (las cuatro tarjetas; Recharts entra con
                    next/dynamic sin SSR) · datosDeForecast (§37: embudo, distribución, ciclo, estado por vendedor,
                    antigüedad; estadoDeEtapa con la banda del 75 %) · GraficaDeEmbudo · GraficaDeLinea ·
                    GraficaAgrupada (series como datos) · GraficaDeDispersion · TarjetasDeForecast (las cinco tarjetas; g4 y g5 en
                    la URL) · datosDeActividad (§38: tipos como series, doce meses del año fiscal, sin dividir entre
                    cero, «sin datos» no es cero) · TarjetasDeActividad (cuatro tarjetas sin conmutadores) ·
                    §43: items (puro, servidor: itemDeVenta/itemDeAbierta/itemDeActividad, porId, resolver) ·
                    seleccion (puro: SeleccionDeGrafica, seleccionDe, seleccionDeSerie, indiceActivo) ·
                    PanelDeDetalle (<dialog>: los renglones del tooltip y los ítems con enlace) · useDetalle en comun;
                    cada punto lleva `items` y las agrupadas `itemsPorSerie`, resueltos por id contra la lista acotada)
app/(app)/          pantallas. Cada una trae sus Server Actions en un acciones.ts al lado; el acciones.ts
                    del grupo trae las globales: elegirOficinaAccion (cookie crm-oficina) y buscarGlobalAccion.
                    /configuracion es de todo rol y cada pestaña decide quién la ve; /admin redirige → §55.
                    /prospectos (VER_PROSPECTOS): page + acciones + datos.ts (aDatosDeProspecto, historiaDe) + loading;
                    /prospectos/exportar devuelve CSV y /prospectos/plantilla Excel (`?formato=csv` la de antes) → §58, §69
app/(auth)/         login, callback de Entra ID, sin-acceso, signout (POST; Route Handler, no acción),
                    oauth/consent (el consentimiento OAuth del MCP: cliente, alcances en español, Autorizar/Rechazar → §61)
app/mcp/            POST: el servidor MCP (bearer → sesión → McpServer por request, sin estado); GET y DELETE 405 → §61
app/.well-known/    oauth-protected-resource (y /mcp): metadatos RFC 9728, públicos y con CORS → §61
app/manifest.ts     la PWA (§72): manifiesto standalone con los íconos de public/pwa/; app/icon.png, apple-icon.png y
                    favicon.ico por convención; el middleware no intercepta /manifest.webmanifest; sin service worker
app/salud/          GET público de diagnóstico: ¿base alcanzable? ¿qué variables existen? (lib/domain/salud)
app/error.tsx       lo que ve el usuario ante una excepción no atrapada: en español y con el digest
middleware.ts       refresca la sesión de Supabase en cada request. NO autoriza. Deja pasar sin cookie /mcp, /.well-known/
                    y /oauth/consent (§61)
tests/arquitectura  verifica INV-01 leyendo el código · tests/integracion corre contra la base
```

`app/**` y `components/**` **no pueden importar** `lib/db` ni `@prisma/client`. Lo aplica
`eslint.config.mjs` y lo verifica `tests/arquitectura/`. Reciben funciones ya acotadas. Si una
acción necesita un dato que el detalle no trae, se agrega un lector a `lib/scope`, no un `prisma.`
en la acción — ya pasó y lo atraparon las dos defensas.

Las mutaciones son Server Actions que **validan con Zod, autorizan cargando el detalle por
`lib/scope`, y delegan** en un servicio de `lib/domain`. **Nunca lanzan:** devuelven
`ResultadoAccion` (`lib/acciones.ts`), `{ok:true, datos}` o `{ok:false, motivo, problemas[]}` con
motivo `VALIDACION | COMPUERTA | CONFIRMACION | AUTORIZACION | CONFLICTO`. Los tres primeros se
muestran dentro del formulario (`AvisosDeAccion`, `problemaDe`); los dos últimos van a un toast
(`avisarSiCorresponde`). Nada de lógica de negocio en un componente. Los cálculos de cotización,
puntaje MEDDIC y cuadre de hitos son funciones puras con tests unitarios.

## Las cinco reglas que más se rompen

- **Visibilidad del vendedor: por `ownerId`, no por `createdById`.** (`RN-31`. Pendiente de
  confirmar con el Director, `Q-01`.) Un vendedor solo ve sus oportunidades, sus actividades y su
  propio renglón de objetivos. Los indicadores de encabezado, para él, se calculan solo sobre su
  conjunto: nunca ve el total de la oficina, ni por agregación. **Preventa** ve las oportunidades donde
  es responsable de preventa (`OpportunitySupport`), les registra actividades y **no** las crea, edita,
  mueve, cotiza ni califica (`CREAR_OPORTUNIDAD` y `puedeEditarOportunidad`, §39).
- **MEDDIC gatea, no pondera.** El ponderado sigue siendo `amount × stage.probability` (`RN-01`).
  El puntaje MEDDIC bloquea el avance a cierre (≥70), el marcado como ganada (≥80, y `E`, `I`, `C`
  confirmados) y la categoría «Compromiso» (≥70). Mínimos configurables. **La evidencia solo
  bloquea al confirmar** (RN-30 enmendada, decisiones §24 y §27): parcial sin evidencia se guarda
  y la tarjeta lo señala; confirmado exige evidencia, y `E` y `C` además la persona ligada, que se
  puede crear desde el mismo panel.
- **Un rango de fechas siempre dice sobre qué campo aplica** (`CIERRE_ESTIMADO`, `CIERRE_REAL`,
  `CREACION`, `ULTIMA_ACTIVIDAD`). Sin eso, los reportes no se pueden reproducir.
- **Avance de cuota con `actualCloseDate`; cobertura con `expectedCloseDate`.** Mezclarlas produce
  coberturas absurdas a fin de trimestre.
- **Un filtro nunca amplía el alcance.** Primero el alcance por rol, después los filtros del
  usuario. La única excepción de forma —no de fondo— es `atRisk`, que se aplica en memoria porque
  las banderas se calculan (`INV-11`) y no hay columna que consultar; se recorta **después** del
  alcance, así que sigue sin ampliar nada.
- **Los objetivos se miden acumulados** (decisiones §17, regla nueva que no está en el spec): la
  cuota del Q1 al trimestre en curso contra lo ganado en ese mismo tramo. Los trimestres se
  nombran **Q** en la interfaz (§34). Un trimestre bueno paga
  la deuda del anterior. `computeCumulativeTrack` en `lib/domain/objectives.ts`.
- **Una actividad agendada ya es el siguiente paso** (decisiones §19, regla nueva que no está en el
  spec): el `DEBE` de §12.4 —preguntar antes de cerrar sin seguimiento— solo se dispara cuando la
  oportunidad **se queda sin ningún pendiente**. Si la actividad queda por hacer, o si ya había otra
  agendada, no hay nada que preguntar. `lastActivityAt` solo avanza con actividades hechas. **Al editar
  una actividad y marcarla hecha tampoco se pregunta** (§49): la pregunta solo vive al registrar una
  hecha nueva.
- **La transcripción la admite el tipo, no el nombre** (decisiones §60, regla nueva que no está en el
  spec): `ActivityType.hasTranscript` (Llamada y Videollamada) decide si el composer la ofrece y si el
  servicio la acepta; en otro tipo es `VALIDACION` con el campo. Se guarda tal cual, para que un MCP la
  lea después, y nunca viaja al calendario.
- **Las horas de una actividad son de pared en la zona del país de la oportunidad** (decisiones
  §20): `startsAt` es instante, la zona sale de `Country.timezone`, y con ella se captura, se lee
  (pestaña y agenda) y se manda al calendario. Nunca la zona del servidor ni la del navegador. El
  responsable de una actividad es cualquier activo del país, sin puerta por rol; solo lo **por
  hacer** va al calendario de Microsoft 365, y si Graph falla la actividad se guarda igual.
- **Un producto puede no tener lista, y los hitos no rebasan el neto** (decisiones §22, reglas
  nuevas que no están en el spec): precio de lista y costo estándar **van juntos o no van**; sin
  ellos el producto existe y se fija precio y costo en cada cotización. La suma de
  hitos **no supera el neto** al guardar, con las cifras; sin cotización con líneas no hay tope.
- **Marketing capta; ventas convierte** (decisiones §58, módulo nuevo que no está en el spec): el rol
  `MARKETING` gestiona prospectos y **no ve oportunidades ni objetivos** (alcance vacío explícito en cada
  `switch` por rol); su menú es Prospectos (sección **Marketing**), Actividades y Configuración (§59).
  `GESTIONAR_PROSPECTOS` crea, valida, asigna, descarta e importa; `CONVERTIR_PROSPECTO` abre la oportunidad
  con la cuenta y la persona que quien convierte eligió o completó en el panel —prellenadas con lo que existe
  (§59)—, re-apuntando las actividades; una cuenta nueva homónima se rechaza. **El vendedor ve sus prospectos
  desde Asignado** (`etapasQueVe`, §59). El SLA de primer contacto es de la política comercial
  (`leadFirstContactSlaHours`) y su estado se calcula. Descartar exige motivo del catálogo. **El puntaje sale de una rúbrica** (§71): checklist con pesos en
  Configuración (los activos suman 100), se califica en En validación o Contactado, solo informa, y un puntaje dado no se
  mueve al cambiar la rúbrica (`LeadScoreItem` guarda nombre y peso). **Una actividad del prospecto se marca hecha con un clic, y si estaba agendada
  para después queda hecha ahora** (`realizadaEn`, §69). **Canales y campañas los administra quien gestiona, en Configuración › Prospectos;
  eliminar es desactivar**, y lo inactivo sigue en los filtros y en el prospecto que ya lo tenía (§68). Convertido y
  Descartado son terminales.
- **El MCP corre con la identidad del token, no con RLS ni con service_role** (decisiones §61, módulo
  nuevo que no está en el spec): no hay políticas RLS (deny-all de respaldo), así que el bearer OAuth de
  Supabase Auth se convierte en la `Session` de siempre (`sesionDesdeClaims`) y cada herramienta lee por
  `lib/scope`. **Costo, utilidad y margen nunca salen por el MCP**, ni con `VER_COSTO`. Escribe solo
  `guardar_recomendacion`: propietario o Gerencia, cada fuente citada es de esa oportunidad y la cita
  aparece textual; cada guardado es una fila nueva con `GUARDAR_RECOMENDACION`. Toda llamada queda en
  `mcp_tool_calls`. Los esquemas Zod de `lib/mcp/esquemas.ts` son la fuente única y la salida es estricta.
- **El agente analiza solo cuando alguien lo pide, y el servidor valida lo que devuelve** (decisiones §62 y §63, módulo
  nuevo que no está en el spec): nada corre solo. «Analizar con IA» es del permiso `ANALIZAR_CON_IA` de la matriz (no del
  propietario), solo en abiertas; si la última ficha es posterior a `lastChangedAt` la acción pide `CONFIRMACION` antes de
  gastar tokens; el bloqueo `analysisStartedAt` evita dos llamadas. Cada servicio que muta una oportunidad deja
  `lastChangedAt` (`marcaDeCambio` o `anotarCambio`): **un servicio nuevo que mute una oportunidad debe dejarla**. El
  modelo recibe el expediente **sin costo, utilidad ni margen** y devuelve el mismo esquema que `guardar_recomendacion`
  (§64: `estado { etiqueta, diagnostico }`, `fortalezas`, `riesgos` y `siguientes_pasos` con cita obligatoria, `recomendaciones`
  con cita opcional; las fichas viejas se leen con `leerFicha`);
  pasa por Zod y `validarFuentes` con una sola corrección, y se guarda como fila `AGENTE` con tokens y `GENERAR_ANALISIS`
  con quien pulsó (`AuditLog.byUserId` es opcional). Sin el permiso queda el MCP, que guarda igual y se ve igual.
  `lib/domain/analisis.ts` son los reportes de P-09; el agente vive en `fichaDeAnalisis.ts`.
- **Gerencia administra a su equipo, y nada más** (decisiones §55, regla nueva que no está en el spec):
  `ADMINISTRAR_USUARIOS` lo tiene también `GERENTE_PAIS`, y `administraUsuario` lo acota a vendedores y
  preventas de sus países. Ni otro rol ni otro país, ni al editar: se comprueba a quien es hoy y a quien
  quedaría. **La fecha ganada es la única corrección de una cerrada**: `cambiarFechaGanada`, no futura, con
  `CAMBIAR_FECHA_GANADA` en la bitácora.
- **Las cuentas se ven todas; las personas tienen propietario** (decisiones §18 y §29): toda
  cuenta se ve desde toda la operación, sin importar rol ni oficina. Cada persona es de quien la
  captura —transferible— y la ve su propietario, quien la administra (el gerente de su país,
  dirección, administración), a quien se la compartan (solo lectura) y quien tenga una
  oportunidad en la cuenta (`personScope`). Editar, compartir y transferir es de quien la
  administra (`administraPersona`). Reasignar una oportunidad comparte la gente de la cuenta con
  el nuevo propietario. El país vive en la **oportunidad** y sale del **pipeline** elegido;
  `Organization.countryCode` es la sede, opcional e informativa. El homónimo se rechaza en
  cualquier país. `AC-05` sigue para oportunidades, actividades y objetivos; no para cuentas ni
  personas.

## Sistema de diseño

Tokens del manual de normas gráficas de Avattar, en `docs/CRM-AVTR-SPEC.md` §13. Se copian
textualmente; no se sustituyen por la paleta por omisión de ninguna librería.

- **Los valores de color son los de AVATTAR v4** (§74): azul `#5DA7E6` domina, marino `#365072` acompaña,
  fondo oscuro `#0E1D35` (barra lateral, inicio de sesión, PWA). Las copias en hex (gráficas, manifiesto) las amarra
  `tests/arquitectura/marca.test.ts` a `globals.css`. Magenta, lima y coral solo como estado o acento
  puntual, nunca como superficie.
- Montserrat para cuerpo y títulos, Clash Display para títulos cortos.
- **Modo oscuro** (§76, paleta de §77): `<html data-tema>` desde la cookie `crm-tema`; los alias semánticos se redefinen con la paleta
  de cinco niveles (fondo `#0B192B`, encabezado `.barra-superior`, tarjetas, columnas, tarjetas de `.tablero-kanban`). **Un color en una pantalla va por alias (`texto-*`, `superficie-*`, `borde`), nunca por la escala**
  (`navy-*`, `gray-*`): la escala no cambia de tema. La barra lateral y el inicio de sesión son oscuros en los dos temas.
- Todas las cifras en columna con `font-variant-numeric: tabular-nums`.
- Los colores que se usan con opacidad (`bg-exito/10`, `border-coral/40`) están definidos en
  `tailwind.config.ts` con canales RGB y `<alpha-value>` (`--status-success-rgb`…). Un color
  definido como `var(--x)` a secas **no acepta** `/10`: Tailwind descarta la clase en silencio
  (pasó el 24-sep con las tarjetas cerradas). Al usar un color nuevo con opacidad, darle canal.
- El margen se muestra como cifra, sin semáforo: el piso de margen salió del alcance (§33). Solo
  la utilidad negativa va en coral, porque es una pérdida, no un umbral.
- Los estados vacíos siempre proponen la acción siguiente. Los errores dicen qué falta con el dato
  concreto: «faltan $200,000 por asignar en hitos», no «datos inválidos».
- **Sin textos descriptivos** (§41): ni ayuda bajo los campos, ni subtítulos que expliquen, ni
  descripciones bajo los títulos de gráficas, ni códigos de regla (RN, §, INV) en pantalla. Las reglas
  se citan en el código y en `docs/`; la pantalla muestra estados, errores y anotaciones de estado.

## Orden de construcción

`E0` cimientos → `E1` núcleo comercial → `E2` cotización y margen → `E3` MEDDIC y cierre →
`E4` medición → `E5` regional. **E1 antes que E2, sin excepción.** Detalle y criterios de
aceptación por incremento en §17.

**Dónde está (17 de septiembre de 2026).** E0 y E1 completos: P-01 en kanban, tabla, **embudo** y **forecast**,
con arrastre entre etapas, alta en modal con alta en línea de organización, P-02 con edición,
cambio de etapa y registro de actividades, contactos en dos pestañas con edición, productos con
precio versionado (RN-26). La **barra de filtros de §9** ya existe (cliente, vendedor, lapso,
pipeline y «solo en riesgo»), con lo que se salda `AC-23`. De E2, el cotizador: líneas, congelar,
versionar, alertas de política. De E3, las pestañas MEDDIC, hitos y documentos. De E4, **P-08
objetivos**, con medición acumulada (decisiones §17). **Marcar ganada/perdida** existe desde el
24-sep-2026 (§25). **P-09 análisis** existe desde el 25-sep-2026 (§28): ocho reportes en tres
pestañas, con filtros y agrupaciones en la URL; los bloques D y E de la propuesta quedaron fuera.
Las **personas tienen propietario y se comparten** desde el 25-sep-2026 (§29); las cuentas se ven todas.
Las actividades se **editan desde la bandeja y la semana** (§30, 29-sep); el alta sigue en la oportunidad.
**Reabrir** existe desde el 29-sep-2026 (§32), y desde el 13-oct **lo decide la matriz de permisos y nada
más** (`REABRIR_OPORTUNIDAD`, §52): ser el propietario dejó de bastar. RN-18 enmendada dos veces.
**Sin piso de margen** desde el mismo día (§33). **Los objetivos se capturan en cuadrícula** desde el
30-sep-2026 (§34): una fila por vendedor, Q1 a Q4, dos vistas (objetivos y avance) e indicadores de
dos líneas. **Análisis de ventas es un tablero de gráficas** desde el mismo día (§35): cuatro tarjetas con
Recharts, «Agrupar por» inmediato y en la URL; sin filtros de producto ni tipo, e indicadores de dos
líneas (§36). **Forecast en gráficas** desde el 30-sep (§37): embudo apilado, distribución, ciclo con
mediana, estado por vendedor y dispersión edad × importe. **Actividad y MEDDIC en gráficas** el mismo día
(§38), con las tablas originales como detalle. **Responsable de preventa** desde el 1-oct-2026 (§39): se asigna
en alta y edición; Preventa ve, registra actividades y no edita. **La matriz de permisos se edita** desde
Administración (§40) y **la interfaz quedó sin textos descriptivos** (§41). **Actividades en tres vistas**
(lista, kanban, semana · §42); la preventa se corrige también como dato rápido. **Las gráficas de Análisis se
pulsan** desde el 2-oct-2026 (§43): un popup con la ponderación y los ítems que la suman, con enlace a la ficha;
la matriz de permisos se abre en lectura y se edita con un botón. **Los popups informativos cierran al pulsar
fuera y la semana de Actividades se navega** con flechas y «Hoy», en la URL (§44, 2-oct). **Análisis se recorta por
lapso** desde el 5-oct-2026 (§45): año fiscal, trimestre, mes o rango en la URL; la cuota solo se compara con un año o
un trimestre fiscal completos; los conmutadores de las tarjetas van sin «Agrupar por». **Cinco correcciones de uso**
el mismo día (§46): el alta abre desde la ficha de cuenta con la cuenta puesta (antes 404), Preventa no ve ese botón, el
pipeline distingue «sin nada al alcance» de «los filtros dejaron fuera todo», el menú de usuario sin texto, y la agenda
marca «Sin acceso» en vez de enlazar a lo que ya no se alcanza. **En el comité de la oportunidad, «Editar» solo para
quien administra a la persona** (§47, 5-oct): compartida es solo lectura también ahí. **Los pipelines del alta son los de los
países de la sesión, para todo rol, y la cuenta nueva conserva lo tecleado cuando un dato falla** (§48,
7-oct). **Siete correcciones** el 13-oct (§52): el homónimo también se rechaza al editar una cuenta, dos
escrituras dejaron de mezclar llave y relación (cambiar propietario, crear persona sin rol), reabrir lo
decide la matriz, el formulario de productos abre vacío y no borra al fallar, y Actividades filtra por
responsable. **Los cuatro trimestres de un vendedor se atan** (§53, 13-oct): un eslabón por fila, teclear en
uno llena a los atados, y cada Q se suelta por separado. **El aviso de margen dice de quién es y se va al
corregir** (§54, 13-oct): se evalúa en la hoja, nombra vendedor y trimestres, marca la celda y apaga el guardado.
**Ocho cambios de uso** el 29-oct (§55): la fecha ganada se corrige en la ficha aunque esté cerrada, con
bitácora; la pestaña Actividades es la tabla de P-07; Objetivos ofrece el año siguiente; un solo molde para los
desgloses del embudo y de Análisis; «Nueva actividad» desde Actividades eligiendo la oportunidad, con filtros
de estado, tipo, oportunidad y lapso; y Administración pasó a ser **Configuración**, de todo rol, donde
**Gerencia administra a su equipo** (vendedores y preventas de sus países) y Usuarios se filtra por estado y rol.
**Prospectos** desde el 9-nov-2026 (§58): rol Marketing, pipeline propio de nueve etapas fijas, alcance por rol,
lista con asignación masiva, kanban, detalle lateral, SLA de primer contacto, conversión que reutiliza cuenta y
persona, importación y exportación CSV. Migraciones `rol_marketing`, `prospectos`,
`transcripcion_de_actividad` (§60, 10-nov), `mcp_insights` (§61, 10-nov), `agente_de_analisis` (§62, 11-nov), `analisis_a_demanda` (§63, 11-nov) y `permisos_sin_uso` (§66, 23-nov) aplicadas en los dos ambientes; en producción el 23-nov-2026, con los catálogos de prospectos y la matriz de catorce permisos sembrados.
**Servidor MCP remoto** desde el 10-nov-2026 (§61): OAuth 2.1 sobre Supabase Auth con consentimiento en el CRM,
cuatro herramientas de lectura acotadas y `guardar_recomendacion` con fuentes verificadas; migración `mcp_insights`
aplicada en desarrollo; el servidor OAuth de Supabase está encendido en desarrollo y **rechaza los alcances `crm:*`**:
solo se le piden `openid email` y la puerta es la matriz; falta desplegar la rama en `avattar-crm-test`.
**Agente de análisis a demanda** desde el 11-nov-2026 (§62, enmendado por §63 el mismo día): «Analizar con IA» con el permiso
`ANALIZAR_CON_IA` de la matriz, Claude Opus 5.5 con el expediente sin costo, ficha validada con las fuentes del MCP, aviso cuando
nada cambió desde la última ficha, aviso de costo aproximado antes de pedirlo (§65, `lib/agente/costo.ts`), pestaña «Análisis» y pastilla en tarjeta y tabla; migraciones `agente_de_analisis` y
`analisis_a_demanda` aplicadas en desarrollo; faltan `ANTHROPIC_API_KEY` en Vercel y la confirmación del Director sobre los datos
que viajan a Anthropic.
**Transcripción opcional en llamadas y videollamadas** desde el 10-nov-2026 (§60): el tipo la admite por
dato del catálogo, el composer la pide solo entonces, la fila la pliega y nunca va al calendario. **Cuatro ajustes** el mismo día (§59): el vendedor ve sus prospectos
desde Asignado; convertir pide cuenta, contacto y oportunidad en tres bloques prellenados; Prospectos va en la
sección Marketing del menú y Marketing solo ve Prospectos y Actividades; los avisos quedan encima de los popups. **Un panel que se reabre empieza de cero** (§51, 12-oct): `Panel` remonta sus hijos en cada apertura y
el resultado de la acción se descarta al cerrar, así que ningún formulario vuelve con lo que no se guardó ni
con los avisos de la vez pasada. **Cuatro correcciones de uso** el 7-oct (§49): la fila de cuentas lleva a la ficha, editar una
actividad y marcarla hecha no pregunta por el siguiente paso, el cierre estimado solo se anota en la bitácora
cuando cambia el día, y las actividades del detalle llevan la pastilla de estado de la agenda. **Pendiente y
visible:** las autorizaciones de
descuento, fuera de este alcance por decisión del negocio. Hay plan escrito para E0 y para las mutaciones de E1 en
`docs/superpowers/plans/`; lo demás se construyó pantalla por pantalla, sin plan propio.

## Comandos

```bash
pnpm dev                    # desarrollo · lo levanta quien desarrolla, no el agente
pnpm build                  # prisma generate + next build · AVISAR antes: escribe el mismo .next que dev
pnpm db:generate            # cliente de Prisma, sin conexión
pnpm db:diff                # genera el SQL desde schema.prisma, sin conexión
pnpm db:seed                # escenario del prototipo aprobado → §15 (solo DEV)
pnpm db:seed:catalogos --env <archivo> --admin "correo|Nombre|ROL|MX,CO"
                            # ambiente nuevo: catálogos + primeros administradores, sin negocio → §50
pnpm test                   # unitarios de lib/domain + integración contra la base sembrada
pnpm test:unit              # sin base: lo que corre CI (§70)
pnpm test:e2e               # criterios de aceptación §14
pnpm lint && pnpm typecheck
pnpm react-doctor           # calidad de las pantallas · NO `pnpm doctor`, ese es de pnpm
```

**Producción va a la VPS de Avattar desde el 25 de noviembre de 2026** (§70, `docs/OPERACION.md`): Docker
(`Dockerfile`, `compose.yaml`, puerto 3132), Supabase autoalojado en `/opt/supabase-crm` (`supabase-crm-*`, Envoy 8002,
llaves ES256), publicación con `deploy/deploy.sh` desde `.github/workflows/deploy.yml` cuando `ci.yml` pasa en `main`.
CI corre `pnpm test:unit`, nunca contra una base. Lo de abajo sobre el proyecto PROD en la nube queda como respaldo hasta
validar la VPS.

**Dos ambientes desde el 12 de octubre de 2026** (§50): `cjwahoscedjnjgalmyzu` es desarrollo y lo
lee `.env.local`; `luujtoutcpswhewsxmja` es producción y lo lee `.env.production.local`, que **no se
versiona y no lo lee la aplicación local**. Producción ya tiene el esquema, los catálogos, dos
administradores, el bucket y el acceso con Microsoft (mismo registro de Entra que desarrollo, con su
propio callback), y va al día en migraciones (diecisiete; las siete de §58 a §66 el 23-nov-2026, con respaldo
previo de la matriz de permisos fuera del repo); le falta el despliegue en Vercel, el dominio y el servidor OAuth. Los dos comandos que escriben en una base reciben el
ambiente por `--env`, imprimen a qué host van antes de tocar nada y aceptan `--dry-run`. Nunca
copiar las cadenas de producción a `.env.local`.

**Migraciones:** el schema de Prisma es la fuente; Supabase lleva el historial aplicado. Se genera
el SQL con `pnpm db:diff`, se guarda en `supabase/migrations/` y se aplica con el MCP de Supabase,
que además permite verificar en el acto con `list_tables` y `get_advisors`. Si el MCP no está
autorizado en la sesión, `node aplicar-migraciones.mjs [--env <archivo>] [--dry-run]` hace lo mismo
con la CLI global de Supabase (no `npx supabase`: resuelve a una copia vieja). **La prueba de que un
ambiente está al día es `prisma migrate diff --from-url <base> --to-schema-datamodel
prisma/schema.prisma --script` devolviendo vacío.** Nunca editar una migración ya aplicada. Si
`supabase db push` rechaza el historial —las aplicadas con el MCP llevan otra versión—, aplicar
con `pnpm exec prisma db execute --file <sql> --url $DIRECT_URL` y anotar la versión a mano en
`supabase_migrations.schema_migrations` (pasó el 25-sep-2026 con `personas_por_propietario`).

## Cómo trabajamos

- **`pnpm dev` lo levanta quien desarrolla, nunca el agente.** Se verifica con `typecheck`, `lint`,
  `test` y `react-doctor`. Antes de correr `pnpm build`, avisar: escribe el mismo `.next` que el
  dev, y `prisma generate` falla con `EPERM` mientras el dev tenga tomado
  `query_engine-windows.dll.node`.
- **No proponer `next build` como corrección de la lentitud en desarrollo.** Las pruebas se hacen
  en local con `pnpm dev`; si dev es inusable, el problema es dev: `docs/latencia-dev.md`.
- **Solo pnpm.** `pnpm-workspace.yaml` pone en cuarentena de siete días lo recién publicado
  (`minimumReleaseAge`). Un `npm install` la salta y deja un `package-lock.json` compitiendo con
  el lockfile; ya pasó una vez.
- **Al encadenar comandos, sin tuberías.** `pnpm typecheck | tail && git commit` comitea aunque
  haya errores: el `&&` ve el código de salida de `tail`. Ya se comiteó un error de tipos así.
- **Las pruebas de integración leen la base real.** Si alguien vació las oportunidades para probar
  el alta, unas 40 pruebas del escenario §15 fallan hasta `pnpm db:seed`. No es regresión; no
  re-sembrar sin preguntar, porque deshace lo que se estaba probando.
- Código y comentarios en español, identificadores en inglés (INV-14). Los comentarios explican el
  porqué y citan la regla (`RN-06`, `AC-18`, `Q-16`), no repiten el qué.

## Memoria del código

`codebase-memory-mcp` mantiene un grafo de funciones, llamadas e imports del repo. Está en
`.mcp.json` como `codebase-memory`; en Claude Code sus herramientas aparecen como
`mcp__codebase-memory__*` (instalación con checksum, recetas y limitaciones en
`docs/codebase-memory.md`). Al empezar una sesión, `list_projects`; tras un cambio grande,
`index_repository` (incremental, ~15 s). Para saber qué toca una pantalla, `trace_path` con
`direction: outbound`; para «quién llama a», `inbound`. **El ADR del proyecto vive en el grafo**
(`manage_adr`): actualizarlo cuando cambie una decisión de arquitectura o el estado de construcción.

Los demás lugares donde vive el contexto, y para quién:

- `CLAUDE.md` — este archivo. Siempre en contexto; es el contrato.
- `AGENTS.md` — el mismo contrato para agentes que no son Claude; solo apunta aquí.
- `README.md` — arranque y mapa, para personas.
- `docs/decisiones-pendientes.md` — supuestos, y qué cuesta cambiarlos.
- `docs/funcionalidades-y-casos-de-uso.md` — lo construido, funcionalidad por funcionalidad con
  sus casos de uso por rol y lo pendiente. Para negocio y pruebas; se actualiza al cerrar cada
  incremento, leyendo el código y no el spec.
- `docs/plan-de-pruebas.md` — los casos de prueba manuales por bloque (140 el 8-oct-2026), derivados del
  catálogo anterior. La copia viva donde se anotan resultados es un doc de claude.ai (ver el ADR); este
  archivo es la versión del repo.
- `.claude/skills/` y `.agents/skills/` — copias idénticas de skills de terceros, gestionadas por
  `skills-lock.json`. Se actualizan con el instalador (`npx skills check` / `update`), no a mano.
  No se versionan (`.gitignore`): en un clon nuevo se reinstalan desde el lock.

Latencia: la del servidor de desarrollo en `docs/latencia-dev.md`; la de la red hacia Supabase en
`docs/latencia.md`.

## Al terminar una tarea

1. Corre `pnpm typecheck`, `pnpm lint` y `pnpm test`. Si tocaste pantallas, `pnpm react-doctor`.
2. Si tocaste la base, corre `get_advisors` del MCP y revisa que no haya hallazgos nuevos.
3. Verifica que la tarea no violó ningún invariante, en especial `INV-01`, `INV-02` e `INV-05`.
4. Cita en el commit qué regla de negocio implementa (`RN-13`, `HF-04`, `AC-22`…) — ayuda a
   rastrear contra el spec cuando el cliente pregunte «¿por qué se comporta así?».
5. Si escribiste una regla de negocio que no estaba en el spec, dilo explícitamente en el resumen:
   es candidata a entrar al documento o a ser una pregunta para el negocio.
