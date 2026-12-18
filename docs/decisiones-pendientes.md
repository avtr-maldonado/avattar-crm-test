# Decisiones pendientes y supuestos adoptados

Actualizado el 1 de septiembre de 2026.

El spec §18 deja diez preguntas abiertas y pide no resolverlas por cuenta
propia. El guion de descubrimiento (`sesion-director-mexico-preguntas.md`) tiene
sus 23 respuestas en blanco, así que hoy no hay a quién consultar sin frenar la
construcción.

**Se adoptó el valor que el propio spec propone, y se registra aquí.** Todos
viven como dato en la base, no en el código (INV-05): cambiarlos es editar una
fila, no desplegar. Este documento existe para que ningún supuesto quede
invisible.

---

## 1. Preguntas abiertas del spec (Q-01 a Q-10)

| Q | Pregunta | Valor asumido | Dónde vive | Qué cuesta cambiarlo |
|---|---|---|---|---|
| **Q-01** | El Director dijo «los vendedores solo ven las que crean». ¿Propietario o creador? | **Propietario** (`ownerId`). Tomado literal, un gerente no podría dar de alta una oportunidad y asignarla, y una reasignación dejaría al vendedor nuevo sin acceso | `lib/scope/opportunities.ts` | Una línea. Cambiar `ownerId` por `createdById` en el caso `VENDEDOR` |
| **Q-02** | ¿El año fiscal de Avattar es el año calendario? | **Sí.** T1 = ene–mar. Inferido del prototipo, que muestra septiembre dentro de T3 | `Country.fiscalYearStartMonth = 1` | Una fila por país |
| **Q-03** | ¿Preventa es rol propio? ¿Ve costo? ¿Edita la cotización? | **Rol propio.** Ve las oportunidades donde es responsable de preventa (se asigna al dar de alta o al editar, §39), les registra actividades, no las edita ni las crea. **Sin** `VER_COSTO`. No edita cotización | `RolePermission` | Filas en la matriz, editable desde P-11 |
| **Q-04** | Tasa de impuesto real de Colombia y Chile | **MX 16 %, CO 19 %, CL 19 %.** Los de CO y CL vienen del catálogo de funcionalidades v2, sin confirmar con contabilidad local | `Country.taxRate` | Una fila. No afecta cotizaciones ya creadas: RN-24 copia la tasa al crear |
| **Q-05** | ¿Quién mantiene el costo estándar mientras Defontana esté fuera? | **Administración, por carga masiva.** Sin responsable asignado todavía | `Product.costSource = CARGA_MASIVA`, `Product.costUpdatedAt` | Es una decisión de proceso, no de código. P-06 marca en ámbar los SKU con costo de más de 60 días |
| **Q-06** | ¿Se carga un resumen histórico agregado de 24 meses? | **No.** P-09 muestra «sin datos suficientes» durante los primeros trimestres, nunca un cero | — | Si se decide que sí, es un módulo de importación nuevo |
| **Q-07** | ¿Se permiten conceptos libres en la cotización? ¿Con costo obligatorio? | **Sí, con costo obligatorio.** Sin costo, el margen de esa línea sería falso y las autorizaciones dejarían de ser confiables | `QuoteLine.productId` nulo | Validación en `lib/domain/quote.ts` |
| **Q-08** | Pesos MEDDIC por omisión: ¿los seis iguales, o pesa más el decisor económico? | **17/17/17/17/15/17.** `DOLOR_IDENTIFICADO` a 15 para que sumen 100 | `MeddicWeight`, por pipeline | Editable desde P-11 sin desplegar (AC-17) |
| **Q-09** | ¿El SLA de autorización se cuenta en horas hábiles o naturales? | **Hábiles**, 24 h · dormida: sin autorizaciones no se muestra ni se lee (§67) | `CommercialPolicy.approvalSlaHours` | El número es dato; hábiles-contra-naturales sí es código, en `lib/domain/approval.ts` |
| **Q-10** | ¿Quién carga el tipo de cambio, con qué frecuencia y de qué fuente? | **Sin efecto.** La decisión D-A eliminó la multimoneda | — | Volvería a aplicar si se reintroduce multimoneda |

---

## 2. Decisiones tomadas que modifican el spec

Cerradas con el responsable del proyecto el 1 de septiembre de 2026. Detalle en
`docs/superpowers/specs/2026-09-01-crm-avattar-e0-e1-design.md` §2.

| # | Decisión | Consecuencia |
|---|---|---|
| **D-A** | **Monomoneda USD** en los tres países | Ver §3 |
| **D-B** | Prisma para datos, Supabase para Auth (Entra ID) y Storage | RLS queda como respaldo deny-all, no como autorización |
| **D-C** | Alcance de la primera entrega: E0 y E1 | E2 a E5 en ciclos posteriores |
| **D-D** | Reemplazar el esquema v1, archivándolo | `supabase/migrations/_archivo_v1/` |
| **D-E** | Adoptar los supuestos del spec y marcarlos | Este documento |
| **D-F** | `react-doctor` como medida de calidad de React | `pnpm react-doctor` |

---

## 3. Qué quedó sin efecto por la decisión de monomoneda (D-A)

**Los códigos no se renumeran ni se borran.** El spec §0.4 los declara estables y
citables, y reintroducir multimoneda debe ser reactivarlos, no redescubrirlos.

| Código | Texto original | Estado |
|---|---|---|
| **INV-04** | «Todo importe viaja con su moneda» | Se cumple trivialmente: la moneda es siempre `USD` |
| **INV-08** | «El tipo de cambio se congela al ganar» | **Sin efecto.** No hay tipo de cambio |
| **AC-19** | «Al marcar ganada se sellan `actualCloseDate` y `frozenExchangeRate`» | **Parcial.** Se sella `actualCloseDate`; `frozenExchangeRate` no existe |
| **RN-10** | «El tipo de cambio se congela al ganar» | **Sin efecto** |
| **Q-10** | Fuente del tipo de cambio | **Sin efecto** |

Se conserva a propósito: el enum `Currency` con el único valor `USD`, y las
columnas `currency` en `Opportunity`, `Quote`, `Pipeline` y `Objective`.
Reintroducir moneda local sería agregar valores al enum y una tabla de tipos de
cambio, no repintar cinco tablas.

**Por qué importa esto para Defontana (Fase 2):** facturar en México, Colombia y
Chile normalmente exige el monto en moneda local para SAT, DIAN y SII. Cotizar en
dólares y facturar en moneda local son cosas distintas. Esa conversión no está
resuelta aquí, y hay que confirmar con el Director de México si Avattar factura
hoy en USD o si la factura local sale en moneda local aunque el CRM viva en
dólares. Cambia el alcance de esa integración.

---

## 4. Divergencias entre documentos, sin resolver

No son preguntas del spec: son contradicciones entre el spec v2.0 y el catálogo
de funcionalidades v2, que sigue siendo material de negocio válido.

| Tema | Catálogo v2 | Spec v2.0 | Se implementó |
|---|---|---|---|
| Roles | 7: incluye Finanzas y Marketing (`AV-1101`) | 5 (§5.1) | **5. Cerrado el 1-sep-2026** (`Q-12`): se conservan los cinco para mantener la implementación simple. Si Finanzas o Marketing necesitan acceso, será como permisos sobre los roles existentes, no como roles nuevos |
| Prospectos (Leads) | Módulo completo, Fase 2 (§10b, `PR-01` a `PR-05`) | No aparece, ni siquiera en §16 | **Fuera.** El esquema v1 ya tenía la tabla `prospectos`; se descartó |
| Crédito compartido | `AV-303`, suma exacta 100 % (`RN-20`, `RN-21`) | `RN-11`, explícitamente Fase 2 | **Fuera.** La regla de visibilidad por `ownerId` ya es compatible con extenderla a copropietarios |
| Estatus `cancelada` | Se distingue de `perdida`: no cuenta en tasa de cierre | `RN-12` fija tres estados | **Tres estados.** Si el negocio mide tasa de cierre excluyendo cancelaciones, esto se pierde |
| Migración desde Pipedrive | `AV-1201`, migración completa | Arranque en limpio (§1) | **En limpio** |
| Consentimiento de datos | `AV-208`, `RN-07` | No aparece | **No se implementa. Cerrado el 1-sep-2026** (`Q-11`). Ver §7 |

Las dos primeras filas quedaron cerradas el 1 de septiembre de 2026; ver §7.

---

## 5. Ajustes al seed del prototipo

El seed reproduce §15 para que la aplicación se vea igual que lo aprobado por
Dirección. Tres cifras se ajustaron, y conviene confirmarlas.

**Banderas de riesgo: 7 y 3 943 000, no 5 y 3 513 000.**
El spec declara cinco banderas, pero INV-11 obliga a **calcularlas**. Con
`marginFloor = 0.20`, tres oportunidades caen bajo el piso —OPP-2026-00388 (9 %),
OPP-2026-00341 (11 %) y OPP-2026-00304 (19 %)— y el spec solo marca la primera.
Los otros dos totales del seed sí cuadran exactos: valor abierto 12 621 000 y
ponderado 7 362 350.

**Cuotas reescaladas.**
Las de §15 (9.00 M USD para Jorge Medina, 33.5 M en total) dejan la cobertura del
T3 en **0.10×** contra la banda sana de 3.0×, porque solo 3 319 000 del pipeline
cierra en ese trimestre. Se reescalaron conservando las proporciones:

| Vendedor | Cuota ingreso | Cuota utilidad | Cobertura T3 |
|---|---:|---:|---:|
| Jorge Medina | 300 000 | 90 000 | 3.68× |
| Ana Lucía Ríos | 450 000 | 135 000 | 4.06× |
| Paulina Estrada | 150 000 | 45 000 | 2.57× |
| Gabriel Duarte | 120 000 | 36 000 | 0.00× |
| Valeria Domínguez | 80 000 | 24 000 | 0.00× |
| **Equipo** | **1 100 000** | **330 000** | **3.02×** |

**Pendiente de confirmar con Dirección:** con monomoneda USD, una oportunidad de
2 850 000 dólares y una cuota anual de 9 millones son cifras grandes para una
consultoría de este tamaño. Leídas como pesos serían ordinarias. Vale la pena
confirmar la escala de los importes del prototipo antes de la primera
demostración.

**Descuadre deliberado en Valeria Domínguez.** Sus cuatro trimestres no suman su
anual, a propósito, para que la advertencia de RN-32 sea visible en la
demostración y AC-30 tenga un caso real.

---

## 6. Prerequisitos de entorno, no de código

- **Credenciales de Entra ID.** `supabase/config.toml` trae `[auth.external.azure]`
  comentado. Sin ellas la autenticación se construye pero no se prueba de extremo
  a extremo; las pruebas usan sesiones simuladas.
- **`trustPolicy` en `warn`, no en `no-downgrade`.** `undici-types@6.21.0`, que
  llega como transitiva de `@types/node@22`, perdió su evidencia de procedencia.
  No hay salida limpia: los tipos deben seguir el mayor de Node. Volver a
  `no-downgrade` cuando la recupere. Razonado en `pnpm-workspace.yaml`.

---

## 7. Decisiones cerradas el 1 de septiembre de 2026

### Q-11 · No se implementa captura de consentimiento de datos personales

**Decisión del negocio.** El sistema maneja **datos de contacto profesional** de personas
vinculadas a empresas —nombre, cargo, correo corporativo, teléfono, empresa— tratados en su
calidad de representantes de una organización. No hay datos de clientes finales, ni datos
patrimoniales o financieros de personas, ni categorías sensibles.

En consecuencia, `Person` **no lleva** los campos `consentimiento_datos` ni
`consentimiento_fecha` que traía el esquema v1, y no hay flujo de captura de consentimiento.

**Lo que sí queda cubierto por el diseño, sin trabajo extra:** el derecho de supresión y
rectificación se atiende con el borrado lógico de `Person` (`deletedAt`, INV-15) y con la edición
normal de la ficha. No hace falta nada adicional en el esquema.

**Lo único que queda fuera del código:** publicar el aviso de privacidad es un asunto operativo
de Avattar, no del CRM. Si en el futuro el sistema llegara a manejar datos de personas físicas
como clientes finales —no como contactos de empresa—, esta decisión hay que reabrirla.

### Q-12 · Se conservan los cinco roles del spec

**Decisión del negocio:** mantener la implementación simple. `VENDEDOR`, `GERENTE_PAIS`,
`DIRECCION`, `ADMINISTRADOR` y `PREVENTA`. Finanzas y Marketing, que el catálogo v2 proponía como
roles propios (`AV-1101`), **no se implementan**.

Si más adelante Finanzas necesita ver la facturación esperada o Marketing el origen de las
oportunidades, la vía es un permiso nuevo en la matriz de §5.2 asignado a un rol existente, no un
rol nuevo. La matriz es editable desde P-11 sin desplegar código, así que ese cambio no toca el
esquema.

---

## 8. Hallazgos al sembrar el escenario (1 de septiembre de 2026)

Tres inconsistencias internas de §15, encontradas al ejecutar el seed contra la
base real. Ninguna bloquea, pero las tres conviene confirmarlas con Dirección
antes de la primera demostración.

### 8.1 · Cinco organizaciones que se usan y nunca se declaran

§15 lista **nueve** organizaciones en México, pero las catorce oportunidades
referencian **catorce** distintas. Estas cinco aparecen como dueñas de una
oportunidad y no están definidas en ningún lado:

| Organización | Oportunidad que la usa |
|---|---|
| Insumos Médicos Reforma | OPP-2026-00369 · Portal de proveedores |
| Logística Tepeyac | OPP-2026-00355 · Mesa de servicio 8x5 |
| Constructora Zaragoza | OPP-2026-00341 · Licenciamiento obra civil |
| Seguros Altamira | OPP-2026-00337 · Diagnóstico de procesos comerciales |
| Alimentos del Pacífico | OPP-2026-00322 · Automatización de reportes |

Se crearon con el tipo, la industria y la ciudad que su nombre y su negocio
implican, marcadas con `declaradaEnSpec: false` en `prisma/seed/datos.ts`.
**Confirmar esos atributos**, sobre todo el tipo (cliente o prospecto), que
cambia lo que la ficha de cuenta muestra.

### 8.2 · El puntaje MEDDIC 62 es aritméticamente imposible

Con la fórmula de §7.2 y los pesos por omisión de Q-08 —cinco componentes a 17 y
el dolor a 15— el puntaje **no es continuo**. Solo 33 valores son alcanzables:

```
0 · 8 · 9 · 15 · 16 · 17 · 24 · 25 · 26 · 32 · 33 · 34 · 41 · 42 · 43
49 · 50 · 51 · 58 · 59 · 60 · 66 · 67 · 68 · 75 · 76 · 77 · 83 · 84 · 85
92 · 93 · 100
```

§15 declara **62** para OPP-2026-00388, y 62 no está en la lista: los vecinos
son 60 y 66. Siete de los catorce puntajes del escenario caen entre escalones:

| Oportunidad | §15 pide | La fórmula da |
|---|---:|---:|
| OPP-2026-00402 | 55 | 58 |
| OPP-2026-00388 | 62 | **66** |
| OPP-2026-00374 | 28 | 26 |
| OPP-2026-00369 | 48 | 49 |
| OPP-2026-00341 | 12 | 9 |
| OPP-2026-00337 | 18 | 17 |
| OPP-2026-00311 | 31 | 32 |

Lo que el escenario quería demostrar se conserva: OPP-2026-00388 sigue por
debajo del mínimo de cierre (70), así que la validación se ve igual, y
OPP-2026-00417 llega exactamente a los 84 que §15 pide.

**Si el negocio necesita puntajes de grano fino**, la vía es cambiar los pesos
en `MeddicWeight` —son editables desde P-11 sin desplegar (AC-17)— para que la
rejilla sea más densa. Con pesos que no compartan divisor, los escalones se
acercan.

### 8.3 · El puntaje se derivó de los componentes, no al revés

§6.3 dice que `meddicScore` es un valor **desnormalizado**: se recalcula de sus
seis componentes y nunca se edita a mano. Sembrar el número sin las filas que lo
producen habría dejado la pestaña MEDDIC vacía junto a un puntaje salido de la
nada, en doce de las catorce oportunidades.

El seed siembra las 84 evaluaciones (seis por oportunidad) y **calcula** el
puntaje. Las dos que §15 detalla conservan su evidencia escrita a mano y sus
personas ligadas; las otras doce derivan sus estados del puntaje objetivo, con
evidencia genérica. Los componentes anclados a persona (`DECISOR_ECONOMICO` y
`CAMPEON`) nunca quedan en `CONFIRMADO` ahí, porque RN-30 exige una `Person`
ligada y esas oportunidades no tienen comité capturado.

### 8.4 · La unicidad de los objetivos anuales no se estaba aplicando

`@@unique([userId, fiscalYear, periodType, quarter])` con `quarter` nulo **no
restringe nada** en Postgres, porque `NULL != NULL`. Se podían insertar dos
objetivos anuales del mismo usuario y año, y RN-32 supone que hay uno solo.

Corregido con un índice `NULLS NOT DISTINCT` (Postgres 15+), en la migración
`unicidad_real_de_objetivos_anuales`. Conserva el significado de `quarter` nulo
—no hay trimestre— en vez de inventar un centinela como 0. Prisma todavía no
expresa esa cláusula en el schema, así que el índice se administra por
migración y el `@@unique` se queda para que el cliente siga tipando la llave.

---

## 9. Hallazgos al construir la pantalla de productos (2 de septiembre de 2026)

### 9.1 · El piso de margen por línea es incompatible con la reventa de licencias

`LIC-M365-E3` cuesta 7 900 y se lista en 8 400: **6.0 % de margen a precio de
lista**, contra un piso por línea de 10 % (`CommercialPolicy.lineMarginFloor`).

No es un error de captura: es cómo funciona la reventa de licenciamiento, que es
un negocio de paso con margen delgado por naturaleza. Pero significa que **ese
SKU nace violando la política antes de cualquier descuento**, y RN-05 dice que
una línea bajo el piso «se señala aunque el total cumpla».

Consecuencia práctica: toda cotización que incluya licencias va a levantar una
alerta de margen que nadie puede resolver bajando el precio, porque el problema
está en el costo.

**Hay tres salidas y son decisión del negocio:**

1. **Piso por familia de producto.** Licenciamiento con un piso propio —5 %, por
   decir— y servicios con el 10 %. Es un cambio de esquema: `lineMarginFloor`
   pasaría de `CommercialPolicy` a `ProductFamily`, o a una tabla puente.
2. **Exentar los modelos de paso.** `PriceModel` ya distingue
   `RECURRENTE_ANUAL` y `POR_CONSUMO`; la regla podría no aplicar a esos.
3. **Aceptar la alerta.** Que licencias siempre alerte, y que Gerencia la
   autorice como trámite. Es la opción sin código, y la peor: enseña al equipo a
   autorizar sin leer.

Mientras se decide, el seed **topa el precio mínimo contra el precio de lista**,
porque un piso por encima del techo no significa nada: con la derivación
original `LIC-M365-E3` quedaba con mínimo 8 777 y lista 8 400, es decir, no se
podía vender ni a precio de lista.

### 9.2 · RN-09 no se sostiene si el margen y el precio se muestran juntos

RN-09 dice que ver margen y ver costo son permisos **independientes**: «el
vendedor conoce su margen sin conocer el costo unitario del proveedor».

Aritméticamente eso no se puede sostener cuando ambos aparecen a la misma
granularidad. Verificado con los datos reales:

| SKU | Precio | Margen | Costo recuperado | Costo real |
|---|---:|---:|---:|---:|
| SRV-ARQ-001 | 18 000 | 47.2 % | **9 500** | 9 500 |
| STF-DVO-012 | 165 000 | 28.5 % | **118 000** | 118 000 |
| INF-SRV-R750 | 310 000 | 13.5 % | **268 000** | 268 000 |

`costo = precio × (1 − margen)`. La recuperación es **exacta**, no aproximada.
Es la misma aritmética que hacía inútil la vista `v_cotizacion_lineas_sin_costo`
del esquema archivado, donde bastaba restar la utilidad del importe.

**Lo que se implementó:** en P-06, sin `VER_COSTO` no se muestra el margen. El
vendedor ve precio de lista y **precio mínimo**, que es el piso duro de RN-08 y
lo que de verdad necesita para saber hasta dónde puede descontar. El margen no
le aporta nada ahí y sí revela el costo.

**Lo que queda por decidir:** en la **línea de cotización** el margen sí le sirve
al vendedor —es lo que dispara la autorización— y ahí el mismo cálculo aplica.
Las opciones son:

1. **Aceptarlo.** Reconocer que un vendedor puede deducir el costo de lo que
   cotiza, y que lo que RN-09 protege de verdad es el costo de los SKU que **no**
   está cotizando. Es defendible y no cuesta nada.
2. **Mostrar el margen en bandas** —«sobre el piso», «bajo el piso»— en vez del
   porcentaje. Protege el costo y conserva la señal que importa, que es
   semafórica y no numérica.
3. **Quitarle el margen al vendedor.** Contradice RN-09 y le quita la
   herramienta con la que se autorregula.

La opción 2 es la que preserva ambas cosas, pero cambia lo que el vendedor ve en
la pantalla que más usa. **Es decisión de Dirección, no técnica.**

---

## 10. Reglas derivadas al diseñar las mutaciones (2 de septiembre de 2026)

Ninguna de las dos está en el spec. Se derivaron de lo que sí dice, se
implementaron para poder construir, y **necesitan confirmación del Director**
junto con `Q-01`, que es de la misma familia: quién ve y quién mueve qué.

### Q-13 · Quién puede reasignar una oportunidad

**Lo que el spec dice:** nada explícito. La matriz de permisos de §5.2 tiene
once entradas y ninguna es «cambiar propietario». Lo único que hay es el
escenario de `RN-31`: «*el Gerente* cambia el propietario a Gabriel».

**Lo que se asumió:** puede reasignar quien tenga `VER_OPORTUNIDADES_OFICINA`.
Eso da Gerencia, Dirección y Administración, y deja fuera al vendedor.

**Por qué.** Si un vendedor pudiera cambiar el propietario, podría quitarse de
encima una oportunidad que va mal —y con ella su renglón de objetivos— o
tomar la de un compañero. Ninguna de las dos deja rastro visible en el pipeline
de nadie más, porque la oportunidad simplemente cambia de columna.

La condición se lee de `RolePermission`, no de un `switch` por rol. Si mañana el
negocio decide que Preventa también reasigna, es una fila en la base y no un
despliegue.

**Dónde vive:** `lib/domain/opportunity.ts`.
**Costo de cambiarla:** una línea.

### Q-14 · A quién se le puede reasignar

**Lo que se asumió:** solo a usuarios activos cuyo `countryCodes` incluya el
país de la oportunidad.

**Por qué.** Sin esta condición `AC-05` se rompe por la puerta de atrás. El
criterio exige que un `GERENTE_PAIS` de México no obtenga **ninguna**
oportunidad de Colombia por ningún filtro. Pero si el gerente mexicano pudiera
reasignar una oportunidad suya a un vendedor colombiano, ese vendedor la vería
en su pipeline: el alcance por país se habría aplicado correctamente en cada
consulta y aun así el dato habría cruzado la frontera. La fuga no está en el
filtro, está en la escritura.

Es más restrictiva que el spec, a propósito. Relajarla obliga a decidir antes
qué significa una oportunidad cuyo dueño no opera en su país: de quién es la
cuota que avanza, qué política comercial le aplica, quién la autoriza.

**Dónde vive:** la consulta de destinatarios válidos en `lib/domain/opportunity.ts`.
**Costo de cambiarla:** una condición.

---

## 11. El alta de oportunidad, y la excepción a INV-01 (2 de septiembre de 2026)

La pantalla se diseñó contra un boceto del cliente. Cuatro cosas del boceto
chocaban con decisiones ya tomadas y se resolvieron así:

| Lo que pedía el boceto | Qué se hizo | Por qué |
|---|---|---|
| Folio `OPP-2026-00431` visible antes de crear | `OPP-2026-·····  se asigna al crear` | El consecutivo solo avanza al insertar. Mostrarlo antes obligaría a reservarlo al abrir el formulario, y cada cancelación dejaría un hueco en la serie |
| Importes en `MXN` | **USD** | `enum Currency` tiene un solo valor. No es una preferencia distinta: es imposible en el esquema. Cambiarlo reactiva `INV-08` y arrastra la conversión de Defontana |
| «Jorge Medina · 100 % del crédito» | Solo el propietario | El crédito compartido es `RN-11` / `F-113`, **Fase 2**. Mostrar un 100 % sugiere que hay un control para cambiarlo |
| Botón «Crear y cotizar» | «Crear oportunidad» | El cotizador es E2. Se renombra cuando exista a dónde llevar |

### 11.1 · La búsqueda de organizaciones salta el alcance por rol

**Es la única excepción a `INV-01` en todo el sistema.** Decidida con el negocio
el 2-sep-2026, entre tres opciones.

**Lo que hace.** `buscarOrganizacionesParaAlta` no aplica `organizationScope`:
sugiere todas las organizaciones del país de quien busca, sean suyas o no.

**Por qué.** Si un vendedor no ve que «Hidrosistemas del Valle» ya existe porque
la ficha es de otro, va a dar de alta «Hidrosistemas del Valle SA». A partir de
ese momento el histórico de esa cuenta queda partido en dos **para siempre**:
los duplicados de organización no se limpian nunca, y ningún reporte por cuenta
vuelve a cuadrar. El costo del duplicado es permanente; el de la excepción, no.

**Qué se expone y qué no.** Nombre, tipo y ciudad. **Nunca el propietario, nunca
cifras, nunca conteos.** Un vendedor descubre qué empresas son clientes de
Avattar; no descubre de quién son ni cuánto valen ni cuántas oportunidades
tienen. El país sí acota: nadie ve la cartera de otro país (`AC-05`).

La excepción vive en una función con nombre propio y su justificación en el
encabezado, **no escondida dentro de una consulta**. Hay pruebas que verifican
que no filtre de más.

**Costo de revertirla:** cambiar el `where` por `withOrganizationScope`. Una
línea. Lo que no se revierte son los duplicados que se hayan creado mientras
tanto.

### 11.2 · Se puede crear en una etapa avanzada, con las mismas compuertas

**Decidido el 2-sep-2026.** El selector deja elegir cualquier etapa del pipeline
y el servidor evalúa `RN-02` igual que al mover, con la misma regla de
`ADVERTENCIA` y `BLOQUEANTE`.

**Por qué.** Al arrancar hay que capturar los tratos que ya vienen de Pipedrive
a medio camino. Sin esto, todos nacen en Calificación y el pipeline del primer
mes es ficción.

**La consecuencia, que es honesta y visible:** una oportunidad recién creada no
tiene propuesta ni cotización congelada, así que las etapas de Propuesta en
adelante fallan la compuerta y el formulario dice exactamente qué falta. El
único requisito que sí puede cumplirse al nacer es
`PERSONA_CON_ROL_DECLARADO`, porque la persona se captura en el mismo
formulario.

Nacer en etapa avanzada **deja fila en `StageTransition`** con `fromStageId`
nulo. Sin ella, la oportunidad aparecería en Negociación sin que nada explicara
cómo llegó.

### 11.3 · Organización, persona y oportunidad se crean en una sola transacción

No es un detalle de implementación. Si se crearan por separado y la oportunidad
fallara después, cada captura abandonada a la mitad dejaría una empresa huérfana
en el catálogo. Esa es la basura que nadie limpia. Hay una prueba que lo
verifica: con un pipeline de otro país, la organización **no** queda.

---

## 12. Los filtros por omisión de P-01 se quitaron (9 de septiembre de 2026)

**Diverge de §9.3**, que decía:

> «Por omisión, la pantalla de oportunidades abre en `dateField=CIERRE_ESTIMADO`
> y `period=ESTE_TRIMESTRE`, que es la pregunta que un vendedor y un gerente se
> hacen todos los días.»

Y de §9.2, que pedía `status` en «Abierta por omisión».

### Qué pasó

Se dio de alta una oportunidad el 9 de septiembre con cierre estimado el 30 de
octubre. **Desapareció de la pantalla**: no salía en el kanban ni en la tabla.
El encabezado decía «0 abiertas · $0.00», que era falso.

La causa no era un defecto de código: el filtro estaba haciendo exactamente lo
que §9.3 pide. El defecto era que **nadie podía verlo**. La barra de filtros de
§9 no existe todavía —el §17 la pone en E0 y está atrasada—, así que el recorte
se aplicaba en silencio y la pantalla afirmaba que no había nada.

`AC-23` ya lo prohibía en espíritu: «lo hace visible en la barra de filtros; **no
queda implícito**».

### Qué se hizo

`parseFilters` ya no pone preajuste ni estatus por omisión: `period` arranca en
`PERSONALIZADO`, que sin `from` ni `to` no arma cláusula de fecha, y `status`
arranca vacío. La pantalla abre mostrando **todo lo que el alcance del rol
permite ver**.

Nada más cambió. Elegir un preajuste sigue filtrando igual, el estado sigue
viviendo en la URL (`INV-10`) y el alcance por rol se sigue anteponiendo a
cualquier filtro (`AC-25`).

### Qué cuesta revertirlo

Dos literales en `lib/filters/opportunities.ts`: `PERSONALIZADO` → `ESTE_TRIMESTRE`
y `status` → `["ABIERTA"]`. Están comentados en el archivo.

### Cuándo reconsiderarlo

**Cuando exista la barra de filtros.** El valor por omisión de §9.3 es buena
pregunta de negocio; el problema era que fuera invisible. Con una barra que
muestre «Cierre estimado · Este trimestre» en una pastilla que se pueda quitar,
volver a §9.3 tiene sentido y conviene.

También conviene reconsiderarlo cuando haya volumen: con 500 oportunidades
abrir sin recorte es una pantalla que nadie puede leer, y ahí el valor por
omisión vuelve a ganar. Hoy hay una.

### Q-15 · Quién edita un contacto, y la asimetría entre la ficha y la gente

**Lo que el spec dice:** nada. §5.3 declara quién **ve** una cuenta; no dice
quién la edita, ni quién puede capturar a sus contactos.

**Lo que se asumió — dos reglas, no una:**

| Qué | Quién |
|---|---|
| **La ficha de la empresa** — razón social, identificador fiscal, giro, sector, ciudad, empleados, días de crédito, propietario | Su propietario, o quien tenga `VER_OPORTUNIDADES_OFICINA` |
| **Las personas** de esa empresa — alta y edición | Cualquiera que alcance la organización |

**Por qué la asimetría.** Capturar al contacto que acabas de conocer es parte
de trabajar la oportunidad. Un vendedor con una oportunidad en cuenta ajena la
alcanza por §5.3; si no pudiera capturar a su interlocutor, pasaría una de dos
cosas: o no lo captura —y el dato se pierde, que es exactamente lo que este
sistema existe para evitar— o le pide a otro que lo haga, y no se hace.

La **ficha**, en cambio, sí es del dueño de la cuenta. La razón social y los
días de crédito no son datos de una oportunidad: son de la relación comercial,
y esa la lleva alguien.

**Dos campos que deliberadamente NO son editables:**

- **El país de la organización.** Cambiarlo movería de país todas sus
  oportunidades y con ellas quién las ve: el alcance por rol se aplicaría
  correctamente en cada consulta y el dato habría cruzado la frontera igual
  (`AC-05`). Eso no es editar, es migrar, y necesita su propia decisión.
- **La empresa de una persona.** Mover a alguien de compañía cambiaría en
  silencio quién puede verlo, y casi siempre no es la misma persona en otra
  empresa: es una persona nueva que hay que dar de alta allá.

La matriz tampoco: la jerarquía matriz-filial es `F-402`, Fase 2.

**Dónde vive:** `lib/domain/contact.ts`.
**Costo de cambiarla:** una condición en `editarOrganizacion`.

**Para confirmar con el Director junto con `Q-01`, `Q-13` y `Q-14`**: las cuatro
son la misma pregunta —quién ve y quién toca qué— y conviene resolverlas en la
misma conversación.

---

## 13. MEDDIC, hitos y documentos (9 de septiembre de 2026)

Al habilitar las tres últimas pestañas del detalle aparecieron cuatro cosas que
el spec no resuelve. Ninguna se inventó en el código.

### `Q-16` · Quitar un documento no deja rastro, y apaga una compuerta

Un contrato o una orden de compra es lo que satisface la compuerta
`CONTRATO_O_OC_CARGADO` de la etapa de Cierre. Quitarlo la apaga. Hoy eso no se
audita, y no por descuido:

- `INV-15` **no cubre `Document`.** §6 acota el borrado lógico a Organization,
  Person, Opportunity, Activity y User. La fila se borra en duro.
- `INV-09` enumera las acciones sensibles y quitar un documento no está entre
  ellas, así que la unión `AuditAction` de `lib/audit/index.ts` no la admite.

Se dejó como el spec lo dice, en vez de ampliar el invariante por cuenta propia.

**El efecto colateral:** el archivo se queda en el bucket sin la fila que
guardaba su `storageKey`. Queda huérfano —recuperable solo a mano, por alguien
con acceso a Storage— y consume espacio para siempre.

**Costo de cambiarlo:** dos líneas. Agregar `"QUITAR_DOCUMENTO"` a la unión de
`lib/audit/index.ts` y envolver el `deleteMany` de `quitarDocumento` en
`auditedTransaction`. Si además se quiere recuperable, `Document` necesita
`deletedAt` y entra a la lista de §6.

**Dónde vive:** `lib/domain/document.ts`.

### `Q-17` · El bucket `documentos` está en público

Verificado el 9 de septiembre de 2026 contra la API de Storage: `public: true`,
sin límite de tamaño y sin restricción de tipos. **Cualquiera con la URL
descarga el archivo sin autenticarse**, y una URL que se filtra una vez —un
correo reenviado, un historial, una captura— es acceso permanente a un contrato.

La descarga se construyó con **URL firmada de vida corta** (diez minutos,
emitida en el servidor solo para quien alcanza la oportunidad), que es lo
correcto con el bucket privado. Con el bucket público el código sigue siendo
correcto pero la protección no sirve: la ruta directa también responde.

**Se apaga en** Supabase → Storage → `documentos` → Public bucket. No es un
cambio de código.

**Verificado el 12 de octubre de 2026** contra `storage.buckets`: `public = false`. Ya se apagó en
DEV. El bucket sigue sin límite de tamaño ni de tipos, y ninguna migración lo crea: en un proyecto
nuevo hay que crearlo a mano, privado desde el primer día (plan de ambiente productivo,
`docs/superpowers/specs/2026-10-12-ambiente-productivo-supabase.md`, D4).

### Los pesos MEDDIC se leen del pipeline, con respaldo

`INV-05` prohíbe umbrales en el código, y §7 dice que los pesos se configuran
por pipeline. `MeddicWeight` puede estar vacío para un pipeline recién creado.
Cuando lo está se usan los pesos por omisión en vez de fallar: un puntaje
calculado con los pesos de omisión es más útil que una pantalla rota, y el
único efecto es que los seis componentes pesan lo mismo.

**Dónde vive:** `pesosMeddicDe` en `lib/scope/pipelines.ts`, y el respaldo en
`pesosDelPipeline` de `app/(app)/oportunidades/[id]/tabs.acciones.ts`.

### El cuadre de hitos distingue «no hay neto» de «cuadra en cero»

`RN-06` cuadra los hitos contra el neto de la cotización **congelada**. Sin
cotización congelada no hay total que repartir, y eso no es lo mismo que estar
cuadrado: son dos mensajes distintos en la pestaña, porque llevan a dos
acciones distintas —congelar una cotización, o repartir lo que falta—.

**Dónde vive:** `cuadreDeHitos` en `lib/domain/milestone.ts`.

---

## 14. Altas desde la pantalla de Contactos (11 de septiembre de 2026)

> **Revisado el 17 de septiembre de 2026 (§18).** Las dos reglas de país de esta
> sección —la cuenta nace en un país de la sesión, y el homónimo solo se
> rechaza dentro del mismo país— quedaron sin efecto: las cuentas ya no son de
> un país. Se conservan como historia de por qué se construyó así.

P-03 ganó dos botones: «Nueva cuenta» en Organizaciones y «Agregar contacto» en
Personas. Hasta entonces una organización solo nacía en línea dentro del alta
de oportunidad, y una persona solo desde la ficha de su empresa o el detalle.
Tres reglas se derivaron al construirlos; ninguna está en el spec.

### El país de la cuenta nueva sale de la sesión

Si quien la crea opera en un solo país, no se pregunta. Si opera en varios,
elige entre los suyos y nada más. Es la misma regla del alta en línea de
oportunidad, que ahí resuelve la ambigüedad con el país del pipeline; aquí no
hay pipeline y se pregunta. El servicio vuelve a comprobarlo (`AC-05`).

### El propietario es quien la crea

«La empresa que un vendedor da de alta es suya: es quien la trabaja», igual que
en el alta en línea. Reasignarla es de Gerencia (`Q-13`, `Q-14`) y se hace desde
«Editar cuenta», que ya valida que el destinatario opere en ese país.

### Un nombre repetido en el mismo país se rechaza, aunque no veas la existente

`crearOrganizacion` compara el nombre sin distinguir mayúsculas contra todas
las cuentas del país, **sin aplicar el alcance por rol**, y responde «Ya existe
una cuenta llamada … en México». Revela que la cuenta existe aunque la sesión
no la alcance. Es la misma decisión de §11.1 para el alta de oportunidad: el
duplicado partiría el histórico de la cuenta para siempre y la fuga del nombre
no cuesta nada comparable. Solo el nombre: nunca el propietario ni cifras.

El mismo nombre en otro país sí se permite: son carteras distintas (`AC-05`).

**Dónde vive:** `crearOrganizacion` en `lib/domain/contact.ts`.
**Costo de cambiarlo:** quitar la consulta `homonima`, o pasarla por
`withOrganizationScope` si se prefiere que solo detecte lo que la sesión ve.

### Agregar contacto desde Personas elige la empresa entre las que alcanzas

El formulario ofrece las cuentas que la sesión ya tiene en la otra pestaña,
filtradas en el cliente. Agregar gente exige alcanzar la cuenta (`Q-15`), así
que no tendría sentido ofrecer una que después el servidor va a rechazar. No se
crea la empresa desde ahí: para eso está el otro botón.

---

## 15. Módulo de usuarios (14 de septiembre de 2026)

Administración ganó la pestaña Usuarios: alta previa de perfiles por correo,
edición de rol, países y estado, y acceso para quien ya entró con Microsoft y
cayó en «sin acceso». Confirma la decisión del diseño §3.2 —el alta es un acto
administrativo, no hay autoaprovisionamiento— y le da pantalla. Cuatro cosas se
decidieron al construirlo.

### Permiso nuevo: `ADMINISTRAR_USUARIOS`

La tabla de §5.2 no tenía un permiso para esto y «editar catálogos» no lo
describe: un catálogo se desactiva, un usuario entra o no entra al sistema. Se
agregó a la matriz, concedido solo a `ADMINISTRADOR`, y se sembró en la base
como dato. Está en la tabla de §5.2 del spec.

### Nadie se quita a sí mismo el acceso ni el rol

Quien administra no puede desactivarse ni cambiar su propio rol. Es una regla
de seguridad operativa, no de negocio: evita que el último administrador se
cierre la puerta por accidente. Otro administrador sí puede hacerlo.

**Dónde vive:** `editarUsuario` en `lib/domain/usuario.ts`.

### Los correos se comparan sin distinguir mayúsculas

El vínculo del primer ingreso depende de que el correo del perfil y el que
devuelve Microsoft coincidan. Se guardan en minúsculas y se comparan sin
distinguir mayúsculas, en el alta y en `getSessionResult`.

### `entraObjectId` guarda el id de Supabase Auth, no el `oid` de Entra

Así estaba desde E0 y así sigue: es lo que `getSessionResult` compara con el
`sub` del token. El `oid` real de Entra llega en `custom_claims.oid` y no se
guarda. Renombrar la columna o guardar ambos es una decisión aparte; importa
solo si se va a cruzar con Graph o con nómina por object id.

**Dar acceso** a quien ya entró vincula ese id de una vez, y si ya existía un
perfil con el mismo correo sin vincular, lo reutiliza en vez de duplicarlo.

**Dónde vive:** `darAcceso` en `lib/domain/usuario.ts`; la lista de quienes
entraron sin perfil se lee de `auth.users` con la clave de servicio en
`lib/scope/usuarios.ts`.

---

## 16. Oficina activa, búsqueda global y menú contraído (14 de septiembre de 2026)

La barra superior ganó dos cosas que §13.5 pedía y no existían —el selector de
país operativo y el buscador— y la barra lateral aprendió a contraerse. Tres
decisiones se tomaron al construirlas.

### La oficina activa vive en una cookie, no en la URL

`INV-10` dice que el estado de los filtros vive en `searchParams`. La oficina
activa **no se trata como un filtro**, y esta es la excepción deliberada: es la
mesa desde la que se trabaja, no una pregunta sobre los datos. Ponerla en la URL
obligaba a arrastrar `?pais=CO` por cada enlace de la aplicación —los rubros del
menú, el logotipo, las tarjetas del kanban, los enlaces del buscador— y el
primero que se olvidara devolvía al usuario a México sin avisar. Una cookie
(`crm-oficina`, un año, `httpOnly`) sobrevive a cualquier enlace y a cerrar el
navegador, que es lo que uno espera de «estoy trabajando Colombia esta semana».

Lo que sí se mantiene de `INV-10` es el espíritu: la oficina **recorta dentro
del alcance del rol, nunca lo amplía** (`AC-25`). Se valida contra
`session.countryCodes` al escribirla y al leerla; una cookie manipulada con un
país que la sesión no alcanza se ignora y se cae al primero del alcance. Un
vendedor de México con la oficina puesta en Colombia ve el tablero, la lista
de cuentas y los contadores del menú **vacíos**, no llenos de datos ajenos.

Manda sobre P-01 (pipeline, política, tablero, tabla y las cuatro métricas
del encabezado, que antes sumaban todos los países mientras el tablero pintaba
uno), sobre P-07 (bandeja y agenda semanal, con la misma cláusula que el
contador de Actividades del menú, para que los dos digan lo mismo) y sobre los
contadores del menú. Una actividad sin oportunidad —de una cuenta, o suelta—
aparece en cualquier oficina, porque las cuentas no son de un país (§18); por lo
mismo, desde el 17 de septiembre **no manda sobre Contactos**. El detalle de
una oportunidad no la mira: se llega a él por enlace o por búsqueda, y ahí manda
el alcance del rol.

**Dónde vive:** `oficinaActiva` y `menuColapsado` en `lib/auth/session.ts`;
la acción `elegirOficinaAccion` en `app/(app)/acciones.ts`; los nombres de
cookie en `lib/preferencias.ts`.
**Costo de cambiarlo:** mover la oficina a `searchParams` es tocar cada
`<Link>` de la aplicación para que la conserve; un `Link` propio que la
agregue sería el mínimo.

### La búsqueda global mira todo el alcance, no solo la oficina activa

El buscador encuentra oportunidades, cuentas y personas de cualquier país que
la sesión alcance. Quien busca «Bancolombia» desde la oficina México quiere
encontrarla, no que le digan que no existe; el resultado de otro país lleva su
código al lado para que no sorprenda al abrirlo. Las cerradas también salen,
detrás de las abiertas y con su estado, porque un folio se busca justamente
cuando ya pasó.

Cinco por grupo, desde el segundo carácter, sin ranking: `contains` sin
distinguir mayúsculas sobre nombre, folio y cuenta. Es lo que hace falta para
llegar a algo que ya sabes cómo se llama; un buscador con pesos y sinónimos es
otra cosa y no está pedido.

**Dónde vive:** `buscarGlobal` en `lib/scope/busqueda.ts`, con los mismos
`withScope` de las pantallas (`INV-01`); la acción `buscarGlobalAccion` al lado
de la de oficina. No hay ficha de persona (P-05 no existe): una persona lleva a
la ficha de su empresa.

### El menú contraído se recuerda en una cookie que lee el servidor

El ancho de la barra lateral se guarda en `crm-menu` y el layout lo lee antes
de pintar, así que la barra ya nace de 64 o de 256 píxeles y no salta al
hidratar. La escribe el navegador con `document.cookie`, sin acción de
servidor: es una preferencia de pantalla, no un dato, y no merece una ida a la
base ni una revalidación. No es `httpOnly` por lo mismo.

---

## 17. Embudo, filtros y objetivos acumulativos (14 de septiembre de 2026)

P-01 ganó la vista de embudo y la barra de filtros de §9 —la deuda que `AC-23`
señalaba desde E0—, y P-08 existe por primera vez. Siete decisiones se tomaron
al construirlo; la primera es una **regla de negocio que no está en el spec**.

### Los objetivos se miden acumulados, no trimestre por trimestre

**Esto es nuevo.** §10.2 medía cada periodo por separado: cuota del trimestre
contra lo ganado en el trimestre. El negocio pidió otra cosa, con este ejemplo:

> «Si se establece un objetivo de 100 por trimestre y en el T1 no se vendió,
> pero en el T2 se vendió 200, eso cuenta para los 100 del T1 y los 100 del T2.»

Lo que se compara, entonces, es **acumulado contra acumulado**: la suma de las
cuotas del T1 al trimestre en curso contra la suma de lo ganado en ese mismo
tramo. Un trimestre flojo no se perdona, se arrastra; uno bueno lo paga. La
consecuencia visible es que la cifra grande de la pantalla es la del año a la
fecha, y que existe una cifra de **arrastre** —con cuánta deuda o cuánto
adelanto se entra al trimestre— que en el modelo anterior no tenía sentido.

La vista anual no acumula nada: el año **es** el periodo.

**Candidata a entrar al spec.** Cambia §10.2 y la lectura de `AC-29`.

**Dónde vive:** `computeCumulativeTrack` en `lib/domain/objectives.ts`, puro y
con pruebas. La pantalla solo lo pinta.
**Costo de cambiarlo:** volver al modelo por periodo es usar
`computePeriodProgress` con la cuota del trimestre en vez de la pista
acumulada. Las dos funciones ya existen y están probadas.

### La utilidad de la pantalla de objetivos depende de `VER_MARGEN`

`INV-02` dice que «el costo y la utilidad no se serializan para quien no tiene
`VER_COSTO`», y `VENDEDOR` no lo tiene. Pero §10.3 le promete ver su cuota de
utilidad, y el esquema le guarda una (`Objective.grossProfitQuota`). Las dos
cosas no pueden ser ciertas a la vez.

Se resolvió a favor de §10.3, con este razonamiento: lo que `INV-02` protege es
**el costo del proveedor**, y esta pantalla no muestra ningún costo ni ninguna
línea de cotización. Muestra la utilidad agregada de negocios que quien mira ya
ve uno por uno con su margen —`VENDEDOR` sí tiene `VER_MARGEN`—, y venta ×
margen **es** esa utilidad. Para un vendedor, la columna no revela nada que no
tuviera ya; para gerencia y dirección, que sí tienen `VER_COSTO`, la pregunta no
se plantea.

El conmutador Venta / Utilidad solo aparece con `VER_MARGEN`. Los permisos son
datos (`F-1005`): revocarlo quita la métrica sin tocar código.

**Dónde vive:** `puedeVerUtilidad` en `app/(app)/objetivos/page.tsx`.

### Fijar cuotas es `EDITAR_CATALOGOS`, no `VER_OBJETIVOS_EQUIPO`

Se evaluó usar `VER_OBJETIVOS_EQUIPO` —lo tienen gerencia y dirección— y se
descartó: un gerente de país podría fijar la cuota del equipo contra la que a él
lo miden. Queda en Administración, que es donde vive el resto de la
configuración.

Es probable que el negocio quiera que Dirección también pueda. Es un cambio de
matriz desde Administración, no de código.

**Dónde vive:** `fijarObjetivo` en `lib/domain/objetivo.ts`.

### La fila ANUAL no está protegida por la clave única

`@@unique([userId, fiscalYear, periodType, quarter])` **no impide dos objetivos
anuales** de la misma persona y el mismo año: ahí `quarter` es nulo, y en
Postgres `NULL` nunca es igual a `NULL`. Prisma lo delata al tipar la clave
compuesta con `quarter: number`.

`fijarObjetivo` busca y luego escribe dentro de la transacción, así que por la
aplicación no entran duplicados. El hueco sigue abierto para cualquier escritura
directa a la base.

**Costo de cerrarlo:** un índice parcial —`create unique index … on objectives
(user_id, fiscal_year) where quarter is null`— que Prisma todavía no sabe
expresar en el esquema. Sería la primera migración que vive solo en
`supabase/migrations/` y no en `schema.prisma`, y esa divergencia es la razón de
no haberlo hecho sin consultarlo. La otra salida es guardar `quarter = 0` en las
anuales, que cambia el significado de la columna y obliga a migrar los datos.

### La tasa de paso del embudo se mide con movimientos, no con inventario

La barra de cada etapa es **valor abierto**: cuánto dinero está parado ahí. La
línea de abajo es la **tasa de paso**: de las oportunidades que entraron a la
etapa anterior en los últimos 90 días, cuántas llegaron a esta o más lejos, leído
de `StageTransition`.

Son cifras de naturaleza distinta a propósito. Dividir el valor de una etapa
entre el de la anterior —el error clásico— da porcentajes por encima del 100 %
que no significan nada: una etapa puede tener más dinero que la previa solo
porque ahí se juntaron los negocios grandes.

Saltarse una etapa cuenta como haberla pasado. Sin nadie en el denominador, la
tasa es **nula**, no cero: cero sería una afirmación sobre el equipo.

**La entrada a la primera etapa se reconstruye.** El historial guarda
movimientos, y el alta no lo es: una oportunidad nace en una etapa sin que nadie
la mueva. Se deduce de la etapa `fromStage` de su primera transición —de ahí
venía— o, si nunca se movió, de la etapa donde sigue; la fecha es la de creación.
Sin eso, el denominador de la segunda etapa sería siempre cero.

Los 90 días no son un umbral de negocio (`INV-05`): nada cambia de veredicto al
moverlos. Es el tamaño de la muestra.

**Dónde vive:** `buildFunnel` en `lib/domain/funnel.ts` y `historiasDeEtapas` en
`lib/scope/funnel.ts`.

### «Solo en riesgo» es el único filtro que no viaja al SQL

§9.1 pide que los filtros se apliquen en la consulta, «nunca en memoria después
de traer todo». `atRisk` no puede: las banderas se calculan y no se guardan
(`INV-11`), así que no hay columna que consultar. El recorte ocurre en la
pantalla, **después** del alcance y de los demás filtros, así que sigue sin
poder ampliar nada (`AC-25`).

Los filtros `risk`, `stage`, `status`, `forecast`, `amount` y `meddic` ya se
parseaban y no tienen control en la barra todavía: la barra ofrece cliente,
vendedor, lapso, pipeline y «solo en riesgo», que es lo que se pidió. Agregar
los demás es agregar pastillas, no lógica.

### La cobertura reemplazó al piso de margen en el encabezado de P-01

El piso de margen ya se ve donde decide algo: en cada tarjeta, verde o coral
(§13.1). Repetirlo como indicador gastaba uno de los cinco lugares en un número
que no cambia nunca. En su lugar va la **cobertura** —pipeline del trimestre
sobre la brecha acumulada contra la cuota—, que no se veía en ningún otro lado y
que ahora existe porque existen los objetivos. Sin cuota fijada dice «—» y «sin
cuota fijada para el año», nunca un cero.

---

## 18. Las cuentas no son de un país (17 de septiembre de 2026)

**Decisión del negocio, revisada en uso.** El spec y la construcción de E0 daban
por hecho que una organización pertenece a un país y solo se ve desde él
(`AC-05` aplicado a cuentas, §5.3). Se probó y no resultó conveniente: una
misma empresa —Bancolombia, Cemex, un integrador regional— se atiende desde
varias oficinas y se le venden oportunidades en más de un país. Esconderla por
país producía duplicados y cuentas que nadie encontraba.

### La cuenta es una sola para toda la operación

Gerencia, Dirección y Administración ven **todas** las cuentas. Un vendedor
sigue viendo las suyas —donde es propietario o tiene una oportunidad— porque
esa regla es de propiedad, no de país (`RN-31`, §5.3), y no cambió.

El país sigue existiendo donde sí decide algo: en las **oportunidades**. El
alcance por oficina, la oficina activa de la barra superior, la política
comercial, el impuesto de la cotización y a quién se puede reasignar siguen
leyendo el país de la oportunidad, que es **el del pipeline elegido**. Antes se
tomaba de la cuenta; ahora una cuenta con sede en Chile puede tener una
oportunidad en el pipeline de México y otra en el de Colombia. Lo que sí se
sigue exigiendo es que quien crea la oportunidad opere en el país del pipeline
(`AC-05`).

**Dónde vive:** `organizationScope` en `lib/scope/organizations.ts`;
`crearOportunidad` en `lib/domain/opportunity.ts` (el país sale de
`pipeline.countryCode`); `actividadEnOficina` en `lib/scope/activities.ts` (una
actividad sin oportunidad aparece en toda oficina).

### El país de la cuenta se vuelve «sede», opcional e informativa

La columna `organizations.country_code` **no se borra**: los datos existentes lo
tienen y saber dónde está la sede de una empresa sigue siendo útil. Pasa a ser
opcional (migración `20260917120000_organizaciones_sin_pais`), se puede elegir
cualquiera de los tres países —o ninguno— al crear y al editar, y no recorta
nada. En pantalla se muestra como «Sede en México», solo si existe.

**Costo de cambiarlo:** volver a la regla por país es devolver el `countryCode:
{ in: session.countryCodes }` al alcance del gerente y a
`buscarOrganizacionesParaAlta`, y devolver la comprobación de que la sede está
entre los países de la sesión en `crearOrganizacion`.

### El identificador fiscal lleva un nombre genérico

Antes el campo se llamaba RFC, NIT o RUT según el país de la cuenta. Sin país
que lo decida, se llama **Identificador fiscal** en el formulario y en la ficha,
con la ayuda «RFC, NIT o RUT, según dónde facture la empresa». Una cuenta con
sede en Chile puede facturar con RFC en México; el nombre del campo no tiene por
qué adivinarlo.

### El homónimo se rechaza en cualquier país

La regla de §14 —mismo nombre en el mismo país se rechaza, en otro país se
permite— pierde la segunda mitad: si la cuenta es una sola para toda la
operación, «Bancolombia» con sede en Colombia y «Bancolombia» con sede en México
son la misma empresa partida en dos. `crearOrganizacion` busca el nombre sin
distinguir mayúsculas en todas las cuentas vivas, sin mirar la sede ni el
alcance, y responde «Ya existe una cuenta llamada …». Sigue sin revelar de quién
es.

**Lo que no se hizo:** un índice único en la base sobre el nombre en minúsculas
cerraría el hueco de dos altas simultáneas, pero Prisma no sabe expresar un
índice sobre una expresión, y sería una migración que vive solo en Supabase.
Misma razón que la fila anual de objetivos (§17): se anota, no se improvisa.

### Reasignar una cuenta ya no exige país

«Editar cuenta» ofrece cualquier usuario activo como propietario. La regla
`Q-14` —el destinatario debe operar en el país— queda solo para las
oportunidades, que sí lo tienen.

### Lo que esto cambia en el spec

`AC-05` («un usuario no ve datos de un país que no opera») sigue valiendo para
oportunidades, actividades y objetivos; deja de aplicar a cuentas y personas.
§5.3 (alcance de organizaciones por país para el gerente) queda superado. El
catálogo del negocio (`listado-funcionalidades-mvp-v2.md`, `AV-201`) hablaba de
«datos fiscales por país»; el campo existe, con nombre genérico.

---

## 19. La actividad se agenda, y la pregunta de §12.4 se hace cuando toca (22 de septiembre de 2026)

**Lo que reportó el negocio.** Que el formulario de actividades del detalle era
confuso, y sobre todo el tener que declarar un «siguiente paso» aparte cada vez.
Además borraba lo capturado cuando faltaba un campo, igual que el alta de
oportunidad antes del 18 de septiembre.

### La actividad nace por hacer

El formulario ya no es «registra lo que pasó y, de paso, agenda lo que sigue».
Es un composer de actividad: tipo, asunto, cuándo, notas, y una casilla
**«Marcar como hecha»** en el pie. Sin marcarla, la actividad queda **agendada**,
que es lo que el equipo hace la mayor parte del tiempo. El campo «Resultado»
solo aparece al marcarla: lo que salió de una conversación no se puede escribir
antes de tenerla.

Es la forma de la herramienta que el equipo venía usando, y eso es deliberado:
la captura de actividad es el hábito que decide si el CRM se adopta (§12.4), y
no es donde conviene que aprendan una mecánica nueva.

### Regla nueva, que no está en el spec

§12.4 dice: «una actividad que se completa sin agendar la siguiente **DEBE**
preguntar de forma explícita si se cierra sin seguimiento». La implementación
preguntaba **siempre** que no se llenara el siguiente paso. Ahora pregunta solo
cuando la oportunidad se queda de verdad sin nada pendiente:

- Si la actividad queda **por hacer**, ella misma es el próximo paso.
- Si la oportunidad **ya tenía** algo agendado, tampoco se queda sin él.
- Si se marca hecha y no queda nada, la pregunta sale como hasta ahora:
  `CONFIRMACION`, sin escribir nada, y se responde en el mismo formulario.

Es más fiel a la letra del DEBE —habla de quedarse sin siguiente— y quita el
regaño en los dos casos donde el dato ya estaba. **Candidata a entrar al spec.**

**Efecto de lado, buscado:** `lastActivityAt` solo avanza con actividades
hechas. Agendar una reunión para octubre no puede apagar la bandera de «sin
actividad reciente» con una promesa.

### Los tipos, en botones

Los seis tipos con dibujo —llamada, reunión, videollamada, correo, visita,
seguimiento— son botones; los otros siete del catálogo viven en «Otro…». El
mapa es por nombre y con hueco: Administración puede renombrar un tipo y lo
único que pasa es que se va al desplegable. Elegir el tipo **sugiere el asunto**
con su nombre, y no lo pisa si ya escribiste el tuyo.

### Edición rápida en la ficha

Los cinco datos de «Datos de la oportunidad» que se corrigen solos —tipo de
negocio, pronóstico, cierre estimado, origen y propietario— se editan en su
lugar: se pulsa, se elige, se guardó. Mover el cierre una semana costaba abrir
un formulario de nueve campos y guardar los nueve.

La lista de campos editables es **cerrada** (`lib/domain/opportunityField.ts`):
el nombre del campo llega del cliente, y sin lista bastaría cambiarlo en el
navegador para escribir en algo que la pantalla nunca ofreció. Todo lo demás
—autorización, `RN-29`, `INV-06`— sigue decidiéndose en `editarOportunidad`.

El nombre, el importe y la persona principal **no** están ahí: se escriben
mirando el resto del formulario, y para eso sigue el panel «Editar» del
encabezado.

---

## 20. Actividades con hora de inicio y fin, responsable y calendario de Microsoft 365 (22 de septiembre de 2026)

**Lo que pidió el negocio.** Hora de inicio y de fin en la actividad, como en la
herramienta anterior; que la actividad se agende en el calendario de Microsoft
365 de un usuario elegible; y poder editar una actividad ya creada.

### Las horas son de pared, en la zona del país de la oportunidad

`startsAt` es un instante y `durationMin` la duración: no hubo migración. Entre
la hora que se teclea y el instante hace falta una zona, y la que se usa es la
del **país de la oportunidad** (`Country.timezone`, ya en la base). La etiqueta
del formulario lo dice —«Hora de Ciudad de México»— y la pestaña, la agenda y
el calendario leen en esa misma zona.

**Defecto que esto corrige.** Hasta hoy la hora se interpretaba en la zona del
**servidor** y se mostraba en UTC. En Vercel, que corre en UTC, una llamada
capturada a las 10:30 en México se guardaba a las 10:30Z y se leía como 10:30 en
la agenda: coincidía por casualidad, pero era falso, y cualquier cálculo con la
hora real la habría corrido seis horas. La agenda semanal agrupaba por día UTC:
una reunión a las 22:00 en CDMX caía en el día siguiente.

**Por qué no la zona del navegador.** Sería la de quien captura, no la de la
reunión; se perdería al renderizar en el servidor; y una directora en México
leyendo una oportunidad chilena vería «10:30» sin saber de quién. La zona de la
oportunidad es una sola, se conoce con certeza y es la que el cliente entiende.

### El responsable

Un desplegable fija de quién es la actividad (`userId`) y en cuyo calendario se
agenda. Cualquier usuario activo que opere en el país de la oportunidad es
elegible; **no hay puerta por rol**. Asignarle una demostración a preventa es
coordinar, no transferir la oportunidad, así que `Q-13` (reasignar es de
Gerencia) no aplica. **Regla nueva, candidata a confirmar con el negocio.**

### Calendario de Microsoft 365 · F-605

- **Flujo de aplicación (client credentials), no delegado.** El inicio de sesión
  pasa por Supabase Auth, que entrega el token de Entra una vez y no lo renueva;
  y un token delegado solo escribe en el calendario de quien lo obtuvo. Agendar
  en el calendario de **otra** persona exige un permiso de aplicación.
- **Permisos.** `Calendars.ReadWrite` como *Application permission*, con
  consentimiento de administrador. `OnlineMeetings.ReadWrite` **no hace falta**:
  la videollamada se crea marcando el evento como reunión de Teams
  (`isOnlineMeeting`), y Graph genera el enlace.
- **Variables.** `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`.
  Sin ellas, el CRM no toca el calendario y nada más cambia.
- **Qué se sincroniza.** Solo las actividades **por hacer**: las hechas son
  historia. El evento vive en el calendario del responsable
  (`/users/{correo}/events`), su id queda en `externalEventId`, editar lo
  actualiza y cambiar de responsable lo mueve de un calendario a otro. Al
  marcarla hecha, el evento se queda: ya ocurrió.
- **Nunca manda.** La actividad se escribe primero, en su transacción; el
  calendario va después. Si Graph falla, la actividad existe y el aviso lo dice.
  El calendario entra al dominio por parámetro, y las pruebas le pasan uno falso.
- **Se usa el correo, no `entraObjectId`.** Ese campo guarda hoy el id de
  Supabase Auth (§15); el UPN es el correo.

**Lo que no se verificó.** La llamada real a Graph: no hay secreto en el repo
ni acceso al tenant. Queda construida y apagada hasta que existan las variables.
Al encenderla conviene probar con una actividad de prueba y revisar que el
evento aparezca en el calendario del responsable elegido.

### Editar una actividad

El lápiz de cada fila abre el mismo composer con los datos cargados. La última
y la próxima actividad de la oportunidad se **recalculan desde la base** (al
registrar «solo avanzan»; al editar puede haber que retroceder). Completar la
última pendiente dispara la misma pregunta de §12.4 que al registrar.

---

## 21. Una sola cotización, editable, con bitácora · INV-06 enmendado (22 de septiembre de 2026)

**Lo que pidió el negocio.** Quitar el versionado de la cotización: una sola por
oportunidad, que se corrija en su lugar, y que cada cambio quede en la
bitácora. Cantidad, precio, descuento y costo editables; al agregar del
catálogo, precio y costo como referencia y no como imposición. Y corregir que
editar cantidad o descuento «no actualizaba» la cotización.

### Qué decía INV-06 y qué dice ahora

**Antes:** «una cotización congelada es inmutable; editar es versión nueva».
Congelar espejaba el neto y el margen en la oportunidad; la congelada gateaba
etapas, cuadraba hitos y fijaba el importe.

**Ahora:** **una cotización por oportunidad, editable mientras la oportunidad
está abierta. Cada cambio de línea escribe en `AuditLog` (`EDITAR_COTIZACION`)
el neto antes y después y qué línea y campo cambiaron, en la misma transacción
(INV-09). El espejo en la oportunidad —`amount`, `grossMargin`— se escribe en
cada cambio.** Con cero líneas, la oportunidad vuelve a valer su estimado y su
margen queda en blanco: una cotización vacía no dice nada.

La trazabilidad que INV-06 protegía no se pierde; cambia de forma. Con versiones
se sabía qué se ofreció en cada momento; con la bitácora se sabe **quién cambió
qué y cuándo**, que es lo que el negocio dijo necesitar.

**Es un cambio al contrato, decidido por el negocio y anotado en `CLAUDE.md`.**
El spec (`docs/CRM-AVTR-SPEC.md` §3) sigue diciendo lo anterior hasta que se
actualice; manda este documento.

### Lo que se toca y lo que no

- `Quote.version`, `status`, `frozenAt`, `frozenById` siguen en la base **sin
  uso**. No hubo migración: los datos anteriores quedan, y la cotización vigente
  es la de mayor versión, sin importar su estatus. Las versiones viejas son
  historia que nadie lee.
- El requisito de etapa `COTIZACION_CONGELADA` **se sigue llamando así en los
  datos** (`Stage.gateRequires`), pero significa «hay cotización con al menos
  una línea». Se renombró el campo del contexto (`tieneCotizacion`) y el mensaje;
  renombrar la clave sería una migración de datos para nada.
- Los hitos (RN-06) cuadran contra el neto de la cotización con líneas.
- `EditarOportunidad` bloquea el importe estimado cuando hay cotización con
  líneas, como antes con la congelada.
- El piso del SKU (RN-08) aplica al precio que quede, también al editar.

### El defecto que se corrigió

La celda de cantidad o descuento mandaba la línea **sin `productId`**; el
servidor la tomaba por concepto libre y la rechazaba por falta de descripción; y
la pantalla no mostraba ese rechazo. Parecía que «no actualizaba». Ahora editar
una línea es su propia operación (`editarLinea`): relee la línea en la base,
cambia solo el campo que llegó y avisa cuando el servidor rechaza.

### Precio y costo al agregar

Del catálogo, precio y costo **llenan** los campos al elegir el producto y se
pueden corregir antes de guardar. El costo solo aparece y solo se acepta con
`VER_COSTO`, al agregar y al editar: probar costos hasta que el margen cuadre es
deducirlo (§9.2, INV-02).

### La bitácora

Una lectura, no una tabla nueva: se arma desde las transiciones de etapa, la
auditoría de la oportunidad y de su cotización, las actividades **hechas** y el
alta. `editarOportunidad` empieza a auditar el cambio de cierre estimado
(`CAMBIAR_CIERRE_ESTIMADO`), porque es lo que más explica, meses después, por
qué un trimestre no cerró. Los filtros viven en la URL (INV-10). Sin `VER_COSTO`,
un cambio de costo se nombra pero no se cifra (INV-02).

### MEDDIC

Cada componente lleva una explicación de una línea debajo del nombre
(`DESCRIPCION_COMPONENTE`). Los cuatro estados son botones en la fila: «No
evaluado» y «Ausente» guardan al pulsar; «Parcial» y «Confirmado» también si ya
hay evidencia (y persona cuando aplica), y si no, abren el panel con ese estado
elegido. RN-30 no se relaja: se le quita el clic de más cuando ya se cumplía.

### Editar y Guardar, no guardar por celda (misma tarde)

La primera versión guardaba cada celda al salir del campo y anotaba una entrada
por campo. El negocio pidió un botón «Editar» y uno «Guardar», y que la
bitácora se escriba **solo al guardar y solo si algo cambió de valor**. Tiene
razón: corregir tres celdas es un cambio, no tres, y abrir la edición para
mirar no es nada.

- La tabla se lee. «Editar» abre las celdas; «Guardar cambios» manda todas en
  un viaje. Mientras se edita, agregar y quitar líneas se ocultan: mezclar
  cambios inmediatos con pendientes es cómo se pierde lo tecleado.
- El servidor compara cada campo con lo guardado (`guardarCambiosDeCotizacion`)
  y aplica solo lo distinto. Cero cambios: no escribe nada y devuelve
  `cambios: 0`; la pantalla dice «Sin cambios».
- **Una entrada por guardado**, con `after.lineas`: cada línea y campo, de qué
  a qué. Agregar y quitar línea siguen inmediatos y con su propia entrada,
  porque cambian el valor por definición.
- Todo o nada: un precio bajo el piso del SKU rechaza el guardado entero.

## 22. Productos sin lista, y los hitos no rebasan el neto (22 de septiembre de 2026)

Dos pedidos del negocio de la misma tarde. Ninguno está en el spec; los dos cambian una regla
que el código daba por sentada.

### Un producto puede existir sin precio de lista ni costo estándar

Hay servicios cuyo precio y costo se fijan en cada oportunidad. Hasta hoy, `crearProducto`
exigía ambos y abría la primera vigencia al crear.

- **Sin migración.** La ausencia de `PriceListEntry` ya es el estado: un producto sin lista es
  un producto sin vigencias. `Product.costUpdatedAt` queda `null` hasta que se capture un costo.
- **Precio y costo van juntos o no van.** El piso RN-08 se deriva de los dos
  (`costo ÷ (1 − piso)`, topado a lista); una lista con uno solo no significa nada. Uno sin el
  otro se rechaza con `VALIDACION` en el campo que falta.
- **Al cotizar**, el producto aparece marcado «sin lista»; precio y costo llegan vacíos y se
  fijan para esa oportunidad, obligatorios los dos, igual que el concepto libre de Q-07. **No hay
  piso de SKU** (no hay lista de la que derivarlo); RN-05 sigue señalando el margen de la línea.
  Quien no tiene `VER_COSTO` no puede capturar el costo, así que tampoco puede agregar la línea:
  es el mismo límite que ya tenía el concepto libre.
- **Editar** un producto sin lista con precio y costo abre su primera vigencia desde hoy. Dejar
  los dos vacíos al editar no toca la lista existente: quitar una lista no está previsto, y hacerlo
  por omisión de campos sería peligroso.

Dónde vive: `lib/domain/product.ts` (`validarPrecios` acepta el par vacío),
`lib/domain/quoteService.ts` (`guardarLinea` sin `precio`), `app/(app)/productos/acciones.ts`
(`importeOpcional`), `EditarProducto`, `TablaDeCotizacion`. Pruebas en
`tests/integracion/productos-edicion.test.ts` y `cotizacion.test.ts`.

### La suma de hitos no supera el neto

`cuadreDeHitos` (RN-06) sabía decir «sobran $200,000», pero nada impedía guardar ese estado. El
negocio pidió que no se pueda capturar más del 100 %.

- **Al guardar** (crear o editar), `topeDeHitos` compara la suma de los demás hitos más el nuevo
  contra el neto de la cotización con líneas. Si se pasa, `VALIDACION` en `amount` con las tres
  cifras: lo que sumarían, cuánto de más y contra qué neto. Al editar, el monto anterior del hito
  no cuenta.
- **Sin cotización con líneas no hay tope**: no hay contra qué comparar. Capturar en monto sigue
  permitido, como antes; capturar en porcentaje no, porque no hay neto que porcentuar.
- **«Sobran» sigue existiendo** en el cuadre: aparece solo si la cotización bajó después de
  capturar los hitos. Es justo el aviso que §4 quería conservar al guardar montos y no
  porcentajes.
- **La conversión de % a monto pasa al servidor**, con `Decimal` (INV-03). Antes la hacía el
  navegador con `number` antes de enviar.
- **El panel muestra el neto**: neto a repartir, ya asignado (o «en los otros hitos», al editar) y
  por asignar, con «Usar lo que falta». Era lo que faltaba para repartir sin adivinar.

Dónde vive: `lib/domain/milestone.ts` (`topeDeHitos`, puro, con tests),
`lib/domain/milestoneService.ts` (`guardarHito` con `modo`), `tabs.acciones.ts`, `PanelHitos`.
Pruebas en `lib/domain/milestone.test.ts` y `tests/integracion/meddic-hitos.test.ts`.

## 23. La cotización se recalcula al teclear, y «Ganado» en el encabezado (23 de septiembre de 2026)

### Aritmética de dinero en el navegador, con la misma librería

INV-03 dice «con `Decimal`, nunca con `number`», y hasta hoy el navegador no calculaba dinero:
cada cifra de la cotización llegaba formateada del servidor. El negocio pidió que, al editar,
neto, importe, utilidad, margen y totales se muevan **mientras se teclea**, no al guardar.

- `lib/domain/quote.ts` no puede correr en el cliente: `lib/money` es `Prisma.Decimal` y
  `components/**` no alcanza `@prisma/client`. Y repetir RN-07 con `number` pintaría el margen
  del color equivocado justo en el borde del piso, que es la señal más importante de la
  interfaz (§13.1).
- Por eso `components/cotizacion/calculoEnVivo.ts` repite las fórmulas con **`decimal.js`**, la
  misma librería que Prisma empaqueta, agregada como dependencia directa. Una **prueba de
  paridad** (`calculoEnVivo.test.ts`) compara, cadena por cadena, lo que el módulo formatea
  contra lo que el dominio calcula sobre las mismas líneas: si un día divergen, falla.
- **Lo guardado sigue siendo del servidor.** La vista previa no manda nada; «Guardar cambios»
  manda las celdas y el servidor recalcula con `Prisma.Decimal` (§21).
- Sin `VER_COSTO` no llega el costo (INV-02) y no se anticipan utilidad, margen ni piso: se
  muestran los guardados, atenuados, con «se recalcula al guardar». Adivinarlos sería mentir.
- **Agregar y quitar líneas viven solo en modo edición.** Son cambios de la cotización, y la
  cotización se cambia editando. Siguen siendo inmediatos, con su propia entrada en la bitácora;
  lo tecleado en otras celdas sobrevive porque el formulario no se remonta al agregar.

Dónde vive: `calculoEnVivo.ts`, `estadoDeEdicion.ts` (reductor: modo, generación, borrador),
`TablaDeCotizacion`, y `enVivo` desde `app/(app)/oportunidades/[id]/page.tsx`.

### «Ganado» donde estaba «Cobertura»

El negocio pidió ver el valor de las ganadas en el encabezado del pipeline, en la tarjeta que
ocupaba «Cobertura».

- **Ganado** = suma y conteo de las `GANADA` con `actualCloseDate` dentro del **año fiscal en
  curso**, sobre el mismo conjunto acotado que las demás tarjetas (alcance por rol, oficina y
  filtros de la URL): para un vendedor, lo suyo. Año fiscal y no trimestre porque la cuota se
  mide acumulada (§17); cambiarlo a trimestre es una línea (`ESTE_TRIMESTRE`).
- Una `GANADA` sin cierre real no cuenta: es un dato roto, no un cero.
- El selector de tarjeta (`opportunityCardSelect`) ahora trae `actualCloseDate`; el detalle lo
  hereda. El encabezado dejó de leer `avanceDeObjetivos`: una consulta menos por carga.
- La cobertura contra la cuota **no desaparece del sistema**: sigue en Objetivos (P-08), que es
  donde se decide sobre ella.

Dónde vive: `wonInPeriod` en `lib/domain/pipeline.ts` (puro, con tests) e `Indicadores` en
`app/(app)/oportunidades/page.tsx`.

## 24. La evidencia MEDDIC se señala, no se exige · RN-30 enmendada (23 de septiembre de 2026)

RN-30 decía: «un componente en `PARCIAL` o `CONFIRMADO` exige evidencia no vacía». `AC-13` lo
probaba: marcar parcial con evidencia vacía fallaba. El negocio pidió quitar el candado: quien
califica muchas veces sabe la respuesta antes de tener dónde apuntarla, y el bloqueo hacía que
se dejara de calificar.

- **Lo que cambia.** `validarComponente` ya no rechaza por evidencia vacía; `guardarComponenteMeddic`
  guarda `evidence = null`. `puedeCalificarDirecto` deja pasar parcial y confirmado sin evidencia:
  los cuatro estados se marcan al pulsar.
- **Lo que no cambia.** La persona ligada para confirmar al decisor económico y al campeón (§2.1)
  sigue siendo obligatoria: sin ella no hay a quién preguntarle. Los mínimos MEDDIC para cierre,
  ganada y «Compromiso» siguen gateando igual (§2.1).
- **Lo que lo sustituye.** `faltaEvidencia` (puro, con tests) es lo que la pantalla señala: marca
  ámbar «⚠ Sin evidencia» junto al estado y, arriba, «N calificados sin evidencia». El botón
  «Evidencia» no cambia de texto ni de aspecto (pedido del negocio): la señal es la marca. Sin evidencia el puntaje es una opinión; en vez de impedirla, se hace visible.
- **Riesgo asumido.** El puntaje MEDDIC puede llegar al mínimo de cierre o de ganada con
  componentes sin evidencia. Si el negocio quiere que la evidencia vuelva a contar en esas
  compuertas —por ejemplo, no ganar con componentes sin evidencia—, el lugar es
  `componentesFaltantesParaGanar`, no la validación por componente.
- El spec §3 (tabla de `MeddicComponentAssessment`, RN-30 y AC-13) sigue con la redacción vieja:
  actualizarlo.

Dónde vive: `lib/domain/meddic.ts` (`validarComponente`, `faltaEvidencia`, `puedeCalificarDirecto`),
`lib/domain/meddicService.ts`, `PanelMeddic`. Pruebas en `lib/domain/meddic.test.ts` y
`tests/integracion/meddic-hitos.test.ts`.

### Anotaciones fuera del alta de línea (misma tarde)

Las anotaciones «de la lista» y «por oportunidad» a la derecha de precio y costo unitario en
«Agregar línea» comprimían el campo hasta esconder la cifra. Se quitaron: el subtítulo del panel
ya dice de dónde vienen precio y costo, y el campo vuelve a su ancho.

## 25. Ganada y perdida desde cualquier etapa, y el pipeline con cerradas (24 de septiembre de 2026)

Siete pedidos del negocio en una mañana; los que cambian reglas están aquí.

### Marcar ganada: INV-07 sigue, las condiciones cambian

INV-07 dice «no se gana sin cumplir todas las condiciones». RN-06 y RN-28 las enumeraban: hitos
cuadrados, contrato u orden de compra cargado, cero autorizaciones pendientes y MEDDIC sobre el
mínimo con decisor, dolor y campeón confirmados. Y el flujo de §12.3 suponía llegar a Cierre.

El negocio pidió: **desde cualquier etapa**, y «no se puede poner ganada sin cotización y sin
hitos de facturación». Así queda:

- **Se exige**: cotización con al menos una línea (sin ella no hay neto que ganar), hitos
  capturados y **hitos que cuadran con el neto** (RN-06; AC-18: el mensaje dice cuánto falta).
  Lo del cuadre no estaba en las palabras del pedido, pero es lo que hace que «hitos de
  facturación» signifique algo: ayer se puso el tope al neto justo para esto.
- **No se exige**: el puntaje MEDDIC mínimo (RN-28) ni el contrato cargado (RN-06). Las
  autorizaciones pendientes no existen aún como módulo. Si el negocio quiere que MEDDIC vuelva a
  contar, `componentesFaltantesParaGanar` ya existe: es agregar sus mensajes a
  `requisitosParaGanar`. Lo mismo con el contrato: `tieneContratoOrdenCompra` está en
  `contextoDeCompuerta`.
- **La etapa no cambia** al ganar ni al perder: cerrar no es moverse de columna. Por eso las
  cerradas se ven en el kanban en la etapa donde se decidieron.
- **Perder** exige motivo (AC-20) y competidor cuando el motivo lo pide (RN-16). No exige
  cotización.
- Los dos sellan `actualCloseDate` con el día de hoy (UTC, `@db.Date`) y escriben
  `MARCAR_GANADA` / `MARCAR_PERDIDA` en `AuditLog` dentro de la misma transacción (INV-09); la
  bitácora los lee como tipos propios (`GANADA`, `PERDIDA`) dentro del filtro «Cambios».
- Quién: el propietario o quien tenga alcance de oficina (Q-13), como editar. Reabrir sigue
  siendo de Administración y sigue pendiente (RN-18).

Dónde vive: `requisitosParaGanar` (puro), `marcarGanada`, `marcarPerdida` en
`lib/domain/opportunity.ts`; `marcarGanadaAccion`, `marcarPerdidaAccion`; `CerrarOportunidad`;
`motivosDePerdida` en `lib/scope/configuracion.ts`. Pruebas en `tests/integracion/cierre.test.ts`
y `lib/domain/bitacora.test.ts`.

### El pipeline con cerradas: filtro, orden y color

- **Filtro de estatus** con tres pastillas (Abiertas, Ganadas, Perdidas), solas o combinadas,
  al menos una encendida. **Sin estatus en la URL se ven solo las abiertas**: §9.2 lo pedía, y
  se había quitado porque era «un recorte que nadie podía ver»; con la barra, se ve. La consulta
  no recorta por estatus —las cerradas hacen falta para «Ganado»—; el recorte va en memoria,
  después del alcance (AC-25).
- **Orden**: abiertas, ganadas, perdidas (`ordenarPorEstatus`, estable), en kanban y forecast.
- **Color**: ganada con borde y relleno verde, perdida con borde y relleno coral, en la tarjeta;
  en la tabla, una pastilla. Las cerradas no se arrastran.
- **RN-12 se conserva**: total y ponderado de cada columna del kanban y del forecast suman solo
  abiertas; las cerradas se ven pero no son dinero por cerrar.
- **Q1–Q4** en las columnas del forecast por trimestre, aunque el año sea fiscal; el resto del
  sistema sigue diciendo «trimestre».

### El lápiz de «Datos de la oportunidad»

El botón «Editar» del encabezado pasa a ser un lápiz en el título de la tarjeta «Datos de la
oportunidad», que es donde están los datos que edita. El encabezado se queda con «Ver cuenta»,
«Ganada» y «Perdida».

## 26. La bitácora de la cotización anota el total, al guardar (24 de septiembre de 2026)

§21 dejó «cada guardado con cambios escribe en la bitácora», y alta y baja de línea anotaban
al momento. El negocio pidió que la historia de la cotización se escriba **solo al guardar y
solo cuando el total cambie**, suba o baje.

- **Agregar y quitar líneas ya no anotan.** Siguen siendo inmediatos y recalculan y espejan
  (una cotización sin líneas devuelve la oportunidad a su estimado), pero no dejan entrada.
- **Al guardar**, el servidor compara el neto que quedó contra **el neto de la última
  anotación** en la bitácora (cero si no hay ninguna: es el total con el que se abre). Si es
  distinto, una entrada `EDITAR_COTIZACION` con `before.netSubtotal` = lo anotado,
  `after.netSubtotal` = lo de ahora y `after.lineas` = las celdas que cambiaron en ese guardado.
  Si es igual, nada.
- **Por qué contra la última anotación y no contra el neto de antes del guardado**: así cada
  entrada empalma con la anterior aunque en medio se hayan agregado o quitado líneas sin
  pulsar Guardar. La bitácora queda como una cadena de totales, no como un muestrario de
  celdas.
- **Lo que se pierde a propósito**: un guardado que no mueve el neto —cambiar solo el costo,
  o dos cambios que se compensan— se guarda sin anotar. El margen cambió y la bitácora no lo
  dice; el negocio prefiere una bitácora de totales. Si mañana quiere el margen, es comparar
  también `grossMargin` en `guardarCambiosDeCotizacion`.
- El aviso lo dice: «Total $80,000.00 → $95,000.00, en la bitácora», «El total no cambió: nada
  nuevo en la bitácora» o «Sin cambios».

Dónde vive: `guardarCambiosDeCotizacion` y `ultimoNetoAnotado` en `lib/domain/quoteService.ts`;
`guardarCotizacionAccion` formatea el total. Pruebas en `tests/integracion/cotizacion.test.ts`.

### Lo demás de la misma mañana

- «Perdida» en coral lleno, como «Ganada» en verde: las dos decisiones grandes, las dos con
  color.
- Tarjetas cerradas: **borde de color y relleno tenue** (10 %) del mismo color, verde o coral,
  más la pastilla. Primero se probó con el borde de siempre; el negocio pidió el borde de color.
  **El relleno no se veía**: los colores de estado estaban definidos en Tailwind como
  `var(--status-success)` sin `<alpha-value>`, y Tailwind descarta en silencio cualquier
  `bg-exito/10` sobre un color así —también en las pastillas y banners que ya existían: 28 usos
  sin efecto—. Se definieron con canales RGB (`--status-success-rgb`, `--avattar-coral-rgb`,
  `--avattar-lime-rgb`, `--navy-800-rgb`, `--navy-950-rgb`, `--accent-rgb`) y `<alpha-value>`;
  el hex sigue para lo que lo usa directo.
- Alta: «Tipo de negocio» abre en «Sin especificar» y es obligatorio (Zod: «Elige el tipo de
  negocio»); «Categoría de pronóstico» pasa a «Pronóstico» con un icono de ayuda
  (`AyudaEmergente`, un `<details>`) que explica las cuatro categorías
  (`DESCRIPCION_CATEGORIA`, `AYUDA_DE_PRONOSTICO` en `lib/etiquetas.ts`); también al editar.
- El historial de etapas sale del resumen: vive en la bitácora desde §21.

## 27. Riesgo sin margen, evidencia al confirmar, persona desde MEDDIC y dos filtros (24 de septiembre de 2026)

### El margen bajo deja de ser bandera de riesgo · RN-13 enmendada

RN-13 tenía tres banderas: sin actividad, estancada y margen bajo. El negocio pidió que el
margen no cuente como riesgo. Tiene sentido: el margen ya se ve en cada tarjeta, verde o coral
contra el piso (§13.1), y como bandera duplicaba la señal y llenaba la cola de riesgo de cosas
que no son de seguimiento comercial.

- `RiskFlag` queda en `SIN_ACTIVIDAD | ESTANCADA`; `explainRiskFlags`/`computeRiskFlags` ya no
  reciben la política (no hay piso que comparar). `RiskInputs` deja de llevar `grossMargin`.
- El filtro `risk` de la URL solo acepta las dos; `MARGEN_BAJO` en una URL vieja se ignora.
- El coral del margen en la tarjeta y en la cotización **no cambia**: sigue siendo la señal más
  importante de la interfaz. Lo que cambió es que ya no dispara «en riesgo».
- Si el negocio quiere reponerla, es volver a agregar el bloque en `explainRiskFlags` con la
  política por parámetro; las pruebas viejas están en el historial.

### Confirmar exige evidencia · RN-30, segunda enmienda

§24 quitó la evidencia como requisito para calificar. Hoy el negocio pidió pedirla **al pasar a
confirmado**. Así queda: `PARCIAL` se guarda sin evidencia y la tarjeta lo señala («⚠ Sin
evidencia»); `CONFIRMADO` la exige —«confirmado necesita evidencia: escribe en qué te basas»— y
el botón rápido abre el panel con el estado elegido y el foco en la evidencia. Decisor y campeón
confirmados exigen además la persona, como siempre.

### La persona del comité se crea desde el panel MEDDIC

En el panel de decisor económico y campeón, el desplegable de persona trae «Nueva persona…»:
nombre, cargo y rol en el comité (propuesto según el componente, si el catálogo lo tiene). Nace
en la cuenta de la oportunidad en la misma transacción que la calificación
(`guardarComponenteMeddic` con `nuevaPersona`), igual que en el alta de oportunidad. Sin nombre
no se crea ni se liga.

### Filtros: Estatus como desplegable y Pronóstico nuevo

Las tres pastillas de estatus se juntan en un desplegable de varios, como el de Vendedor, con el
mismo reposo (solo abiertas; aplicar sin marcar nada vuelve ahí). Se agrega «Pronóstico», por
categoría (RN-15), que `toWhere` ya sabía traducir a la consulta; solo faltaba el control.

### La evidencia vuelve a la tarjeta MEDDIC

El 22-sep se quitó para compactar; hoy el negocio la pidió de vuelta. Va bajo la descripción,
solo cuando existe; cuando falta, la marca ya lo dice.

Dónde vive: `lib/domain/riskFlags.ts`, `lib/domain/meddic.ts` (`validarComponente`),
`lib/domain/meddicService.ts`, `tabs.acciones.ts` (`NUEVA_PERSONA`), `PanelMeddic`
(`FormularioDeCalificacion`), `BarraDeFiltros`. Pruebas en `riskFlags.test.ts`,
`meddic.test.ts`, `meddic-hitos.test.ts`.

### La barra del pipeline en dos filas (misma tarde)

Arriba: selector de vistas, un botón de embudo que muestra u oculta la fila de filtros y «Nueva
oportunidad» a la derecha. Abajo: los filtros. Que la fila se vea o no es estado de pantalla
(`BarraDeHerramientas`, `useState`), no de la URL: INV-10 es para los filtros, y esos siguen
en la URL. Cuando están ocultos y hay alguno activo, el botón lleva un punto de acento: el
recorte sigue aunque no se vea. Y en el panel MEDDIC, la persona nueva pide «Nombre», «Puesto» y
«Rol», sin más palabras.

## 28. P-09 Análisis: ocho reportes en tres pestañas (25 de septiembre de 2026)

El negocio eligió, de la propuesta (`docs/propuesta-reportes-analisis.pdf`), los bloques A, B y
C; D (cuentas y catálogo) y E (gobierno) quedan fuera de esta entrega. Lo construido:

| Pestaña | Reporte | Agrupa por | Qué fecha manda |
|---|---|---|---|
| Análisis de ventas | 1 · Avance contra objetivo consolidado | trimestre · cliente · producto · tipo de negocio | `actualCloseDate` en el año fiscal |
| | 2 · Histórico de venta | año · trimestre | `actualCloseDate`, **toda la historia** |
| | 3 · Rentabilidad | producto · tipo · cliente | `actualCloseDate` en el año fiscal |
| Forecast | 4 · Embudo | trimestre, y dentro cliente o vendedor; filtros de probabilidad mínima y pronóstico | `expectedCloseDate`, abiertas |
| | 5 · Ciclo de venta medio | vendedor · trimestre de cierre | del alta al `actualCloseDate` |
| | 6 · Antigüedad y estancamiento | vendedor · detalle (20 mayores) | hoy |
| Actividad y MEDDIC | 8 · Actividad por vendedor | vendedor · tipo · mes | `completedAt` en el año fiscal |
| | 9 · Salud MEDDIC | etapa · en cierre bajo el mínimo | hoy |

Filtros comunes: país, vendedor, año fiscal, producto y tipo de negocio. Todo —pestaña, filtros y
la agrupación de cada reporte— vive en la URL (INV-10): un reporte es un enlace.

### Lo que se decidió construyendo

- **La cuota es consolidada y no se reparte.** Se suma de los renglones de objetivos que la
  sesión alcanza (§10.3) y se compara en el total y por trimestre. Por cliente, producto o tipo
  no existe cuota, así que con esos filtros el cumplimiento no se pinta y la pantalla lo dice.
  Con cuota anual y trimestral a la vez, manda la anual (RN-32).
- **El histórico ignora el filtro de año.** Comparar años exige más de uno; el resto de los
  filtros sí aplica. La variación es contra el periodo anterior **con ventas**: un trimestre sin
  nada en medio no se inventa como cero.
- **Por producto, cada venta se reparte entre las líneas de su cotización vigente** (la de mayor
  versión, §21). Lo ganado sin cotización va en una fila «Sin cotización», porque decir que no
  vendió nada sería mentir. El «número de negocios» de una fila de producto cuenta en cuántas
  oportunidades aparece.
- **Rentabilidad solo con `VER_COSTO`** (INV-02): sin el permiso el lector no selecciona costo
  ni utilidad, el dominio devuelve utilidad nula y el reporte 3 muestra un aviso en lugar de
  ceros. El margen se pinta contra `marginFloor` de la política del país (INV-05).
- **Estancada y sin actividad salen de `explainRiskFlags`** (INV-11): un reporte que las
  calculara aparte diría otra cosa que el tablero. «Vencida» es cierre estimado en el pasado y
  todavía abierta.
- **Ciclo de venta con promedio y mediana**; la mediana aguanta el negocio de dos años que sesga
  el promedio. Sin ganadas en el año, «sin datos suficientes», nunca cero (C-02).
- **La oficina activa no recorta aquí.** Esta pantalla es para comparar países; el país es un
  filtro explícito y, como cualquier filtro, nunca amplía el alcance (AC-25). El calendario
  fiscal, el piso de margen y el mínimo MEDDIC son los del país filtrado o, sin filtro, los del
  primero del alcance: con varios países y calendarios distintos, la vista consolidada usa uno.
  Q-18: ¿los tres países comparten calendario fiscal? Hoy sí en la base.
- **El vendedor sigue en 403** (AC-02). Nada de esta pantalla se calcula para él.

### Un defecto latente que sigue

`avanceDeObjetivos` (P-08) calcula la utilidad lograda con cotizaciones `frozenAt not null`, y
desde §21 ya no se congela ninguna: la utilidad lograda de Objetivos está en cero. Los reportes
de Análisis no la usan —toman la cotización de mayor versión—, pero P-08 hay que corregirlo.

Dónde vive: `lib/filters/analisis.ts` (parser y `hrefDeAnalisis`), `lib/scope/analisis.ts`
(`ganadas`, `abiertasDelAnalisis`, `actividadesHechasDelAnio`, `objetivosDelAnalisis`),
`lib/domain/analisis.ts` (agregaciones puras), `app/(app)/analisis/page.tsx`,
`components/analisis/` (`FiltrosDeAnalisis`, `TablaDeAnalisis` + `Reporte`, `PestanaVentas`,
`PestanaForecast`, `PestanaActividad`). `ETIQUETA_TIPO_DE_NEGOCIO` pasó a `lib/etiquetas.ts`.
Pruebas: `lib/domain/analisis.test.ts` (24), `lib/filters/analisis.test.ts` (6) y, contra la base,
`tests/integracion/analisis.test.ts` (INV-02, AC-25, RN-31; solo lectura, no depende del escenario §15).

## 29. Las personas tienen propietario y se comparten; las cuentas se ven todas (25 de septiembre de 2026)

**Decisión del negocio**, con sus respuestas a las preguntas que dejó el análisis del 24-sep:

| Pregunta | Respuesta |
|---|---|
| ¿Aplica solo a personas o también a cuentas? | Solo a personas. Las cuentas las ven todos |
| ¿Creador fijo o propietario transferible? | Transferible, como las oportunidades |
| ¿Compartir da lectura o también edición? | Solo lectura |
| ¿Quien tiene una oportunidad en la cuenta ve a sus contactos aunque los haya creado otro? | Sí; y al transferir la oportunidad se comparten los contactos |
| ¿Qué pasa con los contactos que ya existen? | Se comparten con todos los vendedores |
| ¿Gerencia puede compartir en nombre de un vendedor? | Sí. Un gerente, dentro de su país; Dirección, con todos |

### Quién ve qué

- **Cuentas:** todos los roles ven todas (`organizationScope` devuelve solo `deletedAt: null`).
  Los indicadores de la ficha siguen acotados a las oportunidades que cada quien ve (§5.3).
- **Personas** (`personScope`): el vendedor ve las suyas (`ownerId`), las que le compartieron
  (`person_shares`) y las de las cuentas donde tiene una oportunidad; el gerente, además, las de
  los usuarios de su país; Dirección y Administración, todas. Preventa, como el vendedor pero por
  las oportunidades que apoya. La tercera condición se escribe con `opportunityScope`, así que
  sigue a RN-31 sin repetirla.
- Las personas de una cuenta que viajan en la ficha, en el detalle de oportunidad (persona
  principal, comité MEDDIC) y en el buscador global pasan por el mismo alcance.

### Quién administra: editar, compartir, transferir

`administraPersona` (`lib/domain/personAccess.ts`, pura): el propietario; el gerente si el
propietario opera en su país; Dirección y Administración siempre. Compartir da lectura y nada
más: quien la recibe no edita ni vuelve a compartir. Con esto **`Q-15` queda resuelta** por el
negocio: la persona la edita quien la administra, no cualquiera que alcance la cuenta.

`guardarAccesoDePersona` recibe el estado final —propietario y lista completa de usuarios con
lectura— y calcula qué cambió. Cambiar de propietario escribe `CAMBIAR_PROPIETARIO` sobre
`Person`; cambiar con quién se comparte escribe `COMPARTIR_CONTACTO` con la lista de antes y la
de después, todo en la misma transacción (INV-09). Un gerente o vendedor solo comparte y
transfiere con usuarios de su país; Dirección y Administración, con cualquiera.

### Reasignar una oportunidad comparte a la gente de la cuenta

`editarOportunidad`, al cambiar de propietario, crea filas de `person_shares` para todas las
personas vivas de la cuenta que no sean ya del nuevo propietario, en la misma transacción.
Verlas por su oportunidad ya lo garantiza `personScope`; la fila deja constancia y sobrevive a
que la oportunidad cambie otra vez de manos.

### Los datos que ya existían

Migración `20260925120000_personas_por_propietario`: `people.owner_id` se rellena con el dueño
de la cuenta —no hay otro dato de quién capturó— y se comparten con todos los vendedores activos,
como se pidió. La CLI de Supabase rechazó aplicarla por historial (las anteriores se aplicaron
con el MCP y llevan otra versión), así que se aplicó con `prisma db execute` y se anotó la
versión a mano en `supabase_migrations.schema_migrations`.

### Lo que cambia en el spec y en las decisiones anteriores

§5.3 (alcance del vendedor sobre cuentas) queda superado: ya no hay cuentas ajenas. §18 sigue en
todo lo demás. `AC-05` no cambia. La persona nueva desde el alta de oportunidad y desde el panel
MEDDIC nace de quien la captura, aunque la oportunidad se asigne a otro.

**Pendiente de decidir (Q-19):** si un vendedor debería poder compartir con usuarios de otro país.
Hoy el límite por país aplica a vendedores y gerentes; Dirección no lo tiene.

**Costo de cambiarlo:** volver a recortar cuentas es cambiar `organizationScope`; dar edición a
quien recibe una compartida es cambiar `administraPersona`.

Dónde vive: `prisma/schema.prisma` (`Person.ownerId`, `PersonShare`), `lib/scope/people.ts`
(`personScope`, `listPersonas`, `getPersona`, `usuariosParaCompartir`), `lib/scope/organizations.ts`,
`lib/scope/organizationIndicators.ts` y `lib/scope/opportunityDetail.ts` (gente acotada),
`lib/domain/personAccess.ts`, `lib/domain/contact.ts` (`crearPersona`, `editarPersona`,
`guardarAccesoDePersona`), `lib/domain/opportunity.ts` (reasignación),
`lib/domain/meddicService.ts`, `app/(app)/contactos/acciones.ts` (`guardarAccesoDePersonaAccion`),
`components/contactos/AccesoDePersona.tsx`, la pestaña Personas y la ficha de cuenta. Pruebas:
`lib/domain/personAccess.test.ts`, `lib/scope/scope.test.ts`, `tests/integracion/contactos-acceso.test.ts`
(6, con limpieza) y las de contactos ajustadas.

## 30. Las actividades se editan desde la bandeja; el alta vive en la oportunidad (29 de septiembre de 2026)

La pantalla de Actividades tenía un botón «Registrar actividad» que llevaba a `/actividades/nueva`,
una ruta que nunca existió. El negocio pidió quitarlo y poner edición. Así queda:

- **Editar en el sitio.** Cada actividad de la bandeja (vencidas, hoy) y de la semana trae el
  mismo lápiz que la pestaña Actividades del detalle: abre `ComposerDeActividad` cargado y
  guarda con `guardarActividadAccion`, la misma acción. La zona y los responsables son los del
  **país de la oportunidad de esa actividad** (§20), no los de la oficina activa: la bandeja de
  Dirección mezcla países, y `agenda.ts` ahora trae `opportunity.countryCode` y los campos
  editables (`outcome`, `completedAt`, `externalEventId`, ids de tipo y responsable).
- **El alta no vive aquí.** Una actividad nueva es el siguiente paso de una oportunidad y se
  agenda desde ella (o desde «Agendar» en la lista de oportunidades sin próximo paso). Poner un
  alta suelta en la bandeja obligaría a elegir la oportunidad en un formulario que hoy no la
  conoce; si el negocio lo pide, es un `Autocompletado` de oportunidad más, no otra ruta.
- **Actividades sin oportunidad** se listan pero no traen lápiz: la acción autoriza cargando la
  oportunidad por `lib/scope`, y sin ella no hay por dónde entrar. Es la misma limitación del
  detalle; hoy no hay pantalla que las cree.

Dónde vive: `app/(app)/actividades/page.tsx` (`EditorDeActividad`, `contextosPorPais`),
`lib/scope/agenda.ts`. Sin regla de negocio nueva.

## 31. Pipeline: filtros cerrados al entrar, la vista sobrevive al filtro, detalle por etapa del embudo (29 de septiembre de 2026)

Cuatro ajustes de la pantalla de oportunidades pedidos por el negocio, sin regla nueva:

- **Los filtros entran cerrados.** `BarraDeHerramientas` arranca con la fila oculta; el botón
  de embudo la abre, y el punto de acento sigue avisando cuando hay un filtro activo escondido.
  Es estado de pantalla, no de URL (§27): los filtros aplicados siguen viviendo en la URL.
- **Aplicar o limpiar un filtro conserva la vista.** `BarraDeFiltros` reescribía la URL desde
  cero con los filtros y perdía `vista`, `agrupar` y `desde`: cada filtro devolvía al kanban.
  Ahora recibe `conservar` con esos tres parámetros y los reescribe primero. Sigue partiendo de
  cero para los filtros, por la misma razón de antes: lo que dejó de aplicar no se queda pegado.
- **La barra del embudo se pulsa.** Abre `DetalleDeEtapa`: las oportunidades abiertas de la
  etapa con importe, la probabilidad de la etapa y el ponderado (importe × probabilidad, RN-01),
  el total y la explicación de la tasa de paso. Todo llega formateado desde la pantalla; la
  probabilidad que se muestra es la de la etapa según sus oportunidades (INV-05: dato, no
  literal).
- **El forecast pierde la leyenda de colores** (Compromiso, Mejor caso, Pipeline): eran tres
  marcas sin acción. La frase de abajo nombra los colores y el desglose sale al pasar el cursor
  sobre la barra de cada columna, que ya lo tenía.

Dónde vive: `components/pipeline/{BarraDeHerramientas,BarraDeFiltros,Embudo,DetalleDeEtapa,Forecast}.tsx`,
`app/(app)/oportunidades/page.tsx` (`conservar`, `abiertasPorEtapa`).

## 32. Reabrir una ganada o perdida: quien pudo cerrarla la reabre (29 de septiembre de 2026)

RN-18 reservaba la reapertura a Administración. El negocio pidió un botón para «reabrir y
seguir con el proceso»; que solo Administración pudiera dejaría al vendedor que se equivocó
de botón esperando un ticket. Así queda, **RN-18 enmendada**:

- Reabren su propietario, quien tenga alcance de oficina (`VER_OPORTUNIDADES_OFICINA`) y quien
  tenga `REABRIR_OPORTUNIDAD` (Administración). Es el espejo de quién puede cerrarla.
- Vuelve a `ABIERTA` en la etapa donde se cerró —ganar o perder no la movía de columna (§25)—,
  sin `actualCloseDate`, sin motivo ni competidor de pérdida. **El folio no cambia** (INV-12).
  Cotización, hitos, MEDDIC, documentos y actividades se quedan como estaban.
- Escribe `REABRIR_OPORTUNIDAD` en `AuditLog` con el estatus y el cierre que tenía, en la misma
  transacción (INV-09); la bitácora lo muestra como «Reabierta · estaba perdida · Sigue en X».
- Una ganada que se reabre deja de contar en lo ganado del periodo (P-08, P-09) en el acto: los
  reportes leen `status` y `actualCloseDate`, no una copia.

**Pendiente de confirmar:** si el negocio prefiere que solo Gerencia reabra ganadas (una ganada
reabierta mueve la cuota), es quitar `esSuya` en `reabrirOportunidad`.

Dónde vive: `reabrirOportunidad` en `lib/domain/opportunity.ts`, `reabrirOportunidadAccion`,
`components/oportunidad/ReabrirOportunidad.tsx`, `lib/domain/bitacora.ts` (`REAPERTURA`).
Pruebas: `tests/integracion/cierre.test.ts` (2).

## 33. El piso de margen sale del sistema (29 de septiembre de 2026)

**Decisión del negocio:** «eliminar por completo el valor Piso de Margen y todas las reglas de
negocio que lo impliquen; se dejará fuera de este alcance ese término». Lo que se quitó:

- **Política comercial:** `margin_floor` y `line_margin_floor` (migración
  `20260929120000_sin_piso_de_margen`, aplicada como la de §29: `prisma db execute` y fila manual
  en el historial de Supabase). Administración ya no los muestra.
- **RN-05** (línea bajo el piso se señala): sin `lineasBajoElPiso`, sin franja de alertas, sin
  `bajoElPiso` en la vista previa.
- **RN-08** (precio mínimo por SKU derivado del piso): `price_list_entries.min_price` se borra;
  `pisoDePrecio` y `validarPisoDePrecio` desaparecen; las cotizaciones aceptan cualquier precio
  o descuento no negativo. Productos ya no muestra «Precio mínimo» ni «Piso de descuento».
- **La señal de color.** «Verde en o sobre el piso, coral debajo» era el principio de diseño más
  citado del spec (§13.1). Sin piso no hay contra qué comparar: el margen se muestra como cifra en
  tarjetas, tabla, cotización, detalle y rentabilidad, y **solo la utilidad negativa** se pinta en
  coral, porque es una pérdida, no un umbral (INV-05 sigue: cero no es un literal de política).
- El seed, las pruebas y los comentarios que lo nombraban.

**Lo que no cambia:** los umbrales de descuento (RN-04, para autorizaciones, fuera de alcance),
los mínimos MEDDIC, la cobertura sana y los días para estancada siguen en `CommercialPolicy`.
INV-05 sigue valiendo para ellos.

**Costo de volver:** las dos columnas de política, `min_price`, `pisoDePrecio`, `lineasBajoElPiso`
y el semáforo de color están en el historial del 29-sep; la derivación de RN-08 (`costo ÷ (1 −
piso)`, topado a lista) está documentada en §9.1.

Dónde vive: `prisma/schema.prisma`, `lib/domain/{product,quote,quoteService}.ts`,
`components/cotizacion/{calculoEnVivo,TablaDeCotizacion}.tsx`, `components/productos/EditarProducto.tsx`,
`app/(app)/{productos,oportunidades,admin,analisis}/**`, `components/pipeline/{TarjetaOportunidad,TablaOportunidades}.tsx`,
`components/analisis/PestanaVentas.tsx`. Spec desactualizado en RN-05, RN-08, §9.1 y §13.1.

## 34. Los objetivos se capturan en cuadrícula, y los trimestres se llaman Q (30 de septiembre de 2026)

**Decisión del negocio:** la pantalla de objetivos debe ser su hoja: **una fila por vendedor, Q1 a
Q4, total anual y «Total compañía»**, con «+ Agregar vendedor» y «Eliminar» por fila. Y los
trimestres se nombran **Q**, no T, en toda la interfaz.

**Lo que cambia respecto a §17 y a F-33:**

- **La captura.** El formulario de una persona y un periodo a la vez (`FijarObjetivo`) desaparece.
  `guardarCuotasDelEquipo` recibe la cuadrícula entera y la guarda **en un viaje**, pero la bitácora
  sigue siendo **una entrada por cuota que cambió**, con su antes y su después (INV-09). Lo que no
  cambió de valor no se escribe; «Guardar» sin cambios devuelve cero cambios y no toca la base.
- **Una métrica a la vez.** Se captura venta o utilidad (el conmutador de arriba); la otra columna
  del mismo trimestre se conserva tal cual. La utilidad no puede superar a la venta del trimestre
  **cuando hay venta**: antes se exigía siempre, y eso impedía capturar la utilidad antes que la
  venta. Cero no es una venta contra la que comparar.
- **La cuota anual ya no se captura.** El total anual **es** la suma de los cuatro trimestres. Al
  guardar los trimestres de alguien, su fila `ANUAL` previa, si la tenía, se retira con bitácora:
  con la cuadrícula como fuente, una anual que no coincide con sus trimestres solo confunde. RN-32
  («si coexisten, el anual manda») sigue valiendo para filas anuales que nadie haya vuelto a tocar,
  y la vista de avance lo avisa.
- **Eliminar a alguien** borra sus objetivos del año, trimestrales y anual, de las dos métricas.
  `Objective` no tiene `deletedAt` (INV-15 no lo lista): cada objetivo borrado deja un renglón de
  bitácora con las cifras que tenía y `eliminado: true`.
- **Dos vistas en la URL** (`vista=objetivos|avance`, INV-10). **Objetivos** es la cuadrícula;
  **Avance** es la tira de trimestres y la tabla del equipo (cumplimiento, arrastre, cobertura).
  Arriba, en las dos, **cuatro indicadores de dos líneas**: cuota, logrado, cumplimiento y
  cobertura; en Objetivos miden el año, en Avance el acumulado al trimestre elegido. Se suman de las
  filas visibles (§10.3): para un vendedor son los suyos. El panel con la frase «Entras al T3
  debiendo…» desaparece; el arrastre sigue, con cifra y signo, en la tabla del equipo.
- **Quién.** Solo `EDITAR_CATALOGOS` (Administración) teclea, como antes (§17). Los demás ven la
  cuadrícula en solo lectura; el vendedor, únicamente su fila (§2.3).
- **Q en vez de T.** Tira, tabla del equipo, subtítulo, la anotación «Q4 2026» del cierre estimado
  en la ficha de la oportunidad (`etiquetaDeTrimestre`) y los avisos. Análisis y forecast ya
  usaban Q. Las claves internas (`2026-T3` en el forecast) no se tocan: no se ven.

**Costo de volver:** `FijarObjetivo.tsx` y `fijarObjetivoAccion` están en el historial del 29-sep;
`fijarObjetivo` en el dominio sigue existiendo (lo usan las pruebas) y acepta `ANUAL`.

Dónde vive: `guardarCuotasDelEquipo` en `lib/domain/objetivo.ts`, `guardarCuotasAccion` en
`app/(app)/objetivos/acciones.ts`, `components/objetivos/TablaDeObjetivos.tsx`,
`app/(app)/objetivos/page.tsx`, `lib/etiquetas.ts`. Pruebas: `tests/integracion/objetivos.test.ts` (6).

## 35. Análisis de ventas en gráficas, con Recharts (30 de septiembre de 2026)

**Decisión del negocio:** las tablas de la pestaña **Análisis de ventas** se sustituyen por cuatro
gráficas ejecutivas, al estilo de Pipedrive Insights sin copiarlo: avance contra objetivo (barras
verticales por la dimensión elegida), histórico (barras de lo ganado con la utilidad como línea),
rentabilidad (barras horizontales apiladas costo + utilidad, con la venta al final) y margen (barras
horizontales de 0 a 100 %). Indicadores, filtros, pestañas, barra lateral y encabezado no cambian.
Forecast y Actividad siguen en tablas; `TablaDeAnalisis` y `Reporte` se quedan para ellas.

**Una dependencia nueva.** El proyecto no tenía librería de gráficas: las «barras» del embudo y de
las tablas eran `div`. Se agregó **Recharts 3.10**, la que el negocio nombró. Entra con
`next/dynamic` sin SSR: solo carga en la pestaña de ventas y en el navegador, que es donde puede
medir el ancho. Los colores son los del manual (§13) en hexadecimal, porque el SVG se pinta con
atributos; `react-doctor` marca la importación estática de Recharts dentro de las cuatro gráficas
(`prefer-dynamic-import`) sin ver que ellas mismas entran diferidas: son cuatro hallazgos aceptados.

**Los datos no cambian de fuente.** `PestanaVentas` sigue en el servidor, sigue usando
`agruparVentas`, `historicoDeVentas` y `rentabilidad`, y ahora las corre para **todas** las
agrupaciones de cada gráfica. `components/analisis/graficas/datos.ts` (puro, con pruebas) convierte
cada resultado en puntos: **un número para la geometría y el texto ya formateado con `Decimal` para
el tooltip**. INV-03 se conserva: el único formateo de dinero en el cliente es el corto de los ejes
(«$328.8K»), y no se opera nada con él. INV-02 también: sin `VER_COSTO` no viaja utilidad ni costo,
el histórico no lleva línea y rentabilidad y margen muestran el aviso.

**«Agrupar por» cambia al instante y sigue en la URL.** Cada tarjeta recibe todas sus agrupaciones
y el conmutador solo elige cuál se dibuja. La elección se escribe con `replaceState` en `g1`, `g2` y
`g3` (rentabilidad y margen comparten `g3`), y `useSearchParams` es el único estado (INV-10): el
reporte se sigue pegando en un correo. Al aplicar un filtro, la barra parte de la URL viva para no
pisar la agrupación elegida. `ControlSegmentado` aprendió a ser de botones (`alElegir`) además de
enlaces.

**Lo que se conserva de las tablas:** cuatro trimestres cronológicos aunque estén en cero; las demás
dimensiones de mayor a menor; el total no es una barra; la cuota solo si existe y es comparable (por
trimestre va como barra clara al lado, y el tooltip trae cuota y cumplimiento; «en curso» y «no ha
empezado» también van ahí); «Sin cotización» atenuado; la nota del reparto por producto. La variación
y el margen son porcentajes y **no se dibujan sobre un eje de dinero**: van en el tooltip, y el margen
en su propia gráfica. Una **pérdida** no cabe en una barra apilada: se dibuja el costo y el tooltip
dice la utilidad negativa en coral; un margen negativo se dibuja en cero y se lee en coral (§33).

**Con muchos registros** las barras verticales crecen a lo ancho y el contenedor hace scroll
horizontal; las horizontales crecen a lo alto y hacen scroll vertical a partir de trece filas.

**Lo que se pierde:** las cifras exactas ya no están a la vista, solo en el tooltip y en los cuatro
indicadores. Si el negocio pide «ver como tabla», `TablaDeAnalisis` sigue existiendo: es un
conmutador más, no una reconstrucción.

**Costo de volver:** `PestanaVentas` con tablas está en el historial del 30-sep; quitar Recharts es
`pnpm remove recharts` y borrar `components/analisis/graficas/`.

Dónde vive: `components/analisis/graficas/` (`tipos`, `formato`, `datos`, `paleta`, `comun`, las
cuatro gráficas y `TarjetasDeVentas`), `components/analisis/PestanaVentas.tsx`,
`components/analisis/FiltrosDeAnalisis.tsx`, `components/ui/primitivas.tsx` (`ControlSegmentado`).
Pruebas: `components/analisis/graficas/{formato,datos}.test.ts` (19).

## 36. Análisis sin filtros de producto ni tipo de negocio, e indicadores de dos líneas (30 de septiembre de 2026)

**Decisión del negocio:** en Análisis se quitan los filtros **Producto** y **Tipo de negocio**, y las
tarjetas de métricas de las tres pestañas se compactan a **dos líneas: el nombre y el valor**.

**Los filtros salieron de punta a punta,** no solo de la barra: `parseFiltrosDeAnalisis` ya no lee
`producto` ni `tipo` (un enlace viejo que los traiga se ignora), el recorte de `lib/scope/analisis`
ya no los aplica, y la pantalla ya no carga el catálogo de productos. Dejar el filtro vivo solo en
la URL habría sido un filtro escondido: reportes que nadie podría reproducir desde la pantalla.

**Consecuencia en el reporte 1:** la cuota consolidada **siempre es comparable** con lo ganado. El
estado «— · no se reparte por producto ni por tipo» y el aviso «sin cuota comparable con estos
filtros» desaparecen; queda solo «no hay cuota fijada» cuando no la hay. `puntosDeAvance` conserva
la opción de cuota nula por si un recorte futuro la vuelve a hacer incomparable, y sus pruebas
también. Las agrupaciones por producto y por tipo **siguen**: son dimensiones de las gráficas, no
filtros.

**Los indicadores** usan `StatTile denso` en Ventas, Forecast y Actividad: eyebrow y cifra, y el
texto de apoyo pasa al `title`, para quien lo quiera al pasar el cursor. Es la misma tarjeta que
Objetivos (§34) y el tablero.

**Costo de volver:** los dos filtros están en el historial del 30-sep (parser, recorte, catálogo y
pastillas); reponerlos es volver a leerlos en la URL y reponer `cuotaComparable` en `PestanaVentas`.

Dónde vive: `lib/filters/analisis.ts`, `lib/scope/analisis.ts`, `app/(app)/analisis/page.tsx`,
`components/analisis/{FiltrosDeAnalisis,PestanaVentas,PestanaForecast,PestanaActividad}.tsx`.
Pruebas: `lib/filters/analisis.test.ts`, `tests/integracion/analisis.test.ts`.

## 37. Forecast en gráficas: embudo, distribución, ciclo, estado y antigüedad (30 de septiembre de 2026)

**Decisión del negocio:** la pestaña **Forecast** de Análisis deja de ser tabular. Debajo de los
cuatro indicadores quedan seis tarjetas en dos columnas: embudo por trimestre de cierre, distribución
del pipeline, ciclo de venta, antigüedad y estancamiento, antigüedad contra importe, y la tabla de las
de mayor importe, que se conserva porque es operativa (folio con enlace).

**Los datos no cambian.** `PestanaForecast` sigue en el servidor con `embudoDeForecast`,
`cicloDeVenta` y `antiguedadYEstancamiento`; `graficas/datosDeForecast.ts` (puro, con pruebas) los
convierte en puntos, como §35. Recharts ya estaba; entra igual con `next/dynamic`.

**Cómo se dibuja cada reporte:**

- **Embudo (4):** una barra por trimestre; la altura es el importe y el segmento verde de abajo el
  ponderado (RN-01): se apila ponderado + resto, así la barra mide el importe sin inventar nada. Los
  filtros de probabilidad y pronóstico siguen siendo enlaces del servidor: recortan antes de agregar.
  La agrupación «dentro de cada trimestre» dejó de ser una tabla anidada: es la **distribución del
  pipeline** por cliente o vendedor, sumando los subgrupos de todos los trimestres, y conmuta al
  instante con `g4`.
- **Ciclo de venta (5):** un conmutador nuevo en la URL, **`g5`** (`vendedor` por omisión,
  `trimestre`), alterna barras por vendedor con la mediana como línea de referencia y una línea de
  evolución por trimestre con la misma mediana. Un solo componente por forma, no dos tarjetas.
- **Antigüedad y estancamiento (6):** los tres indicadores se quedan; debajo, barras **agrupadas**
  por vendedor (abiertas, estancadas, sin actividad, vencidas). Nunca apiladas: son subconjuntos que
  se traslapan. Y una **dispersión** edad × importe de cada abierta con la edad promedio de referencia.

**Estado de etapa (regla nueva, de presentación):** días en la etapa ÷ límite de la etapa. Menos del
75 % «en tiempo», del 75 % al límite «en riesgo», pasado el límite «fuera del límite de etapa» (es la
misma condición que la bandera ESTANCADA de RN-03, así que las dos cuentan lo mismo). Se usa en la
dispersión y en la columna «En etapa» de la tabla. **El 0.75 es un literal en
`components/analisis/graficas/datosDeForecast.ts` (`BANDA_DE_RIESGO`)**, no en `lib/domain`: es una
banda para teñir, no una regla que decida nada. Si el negocio quiere ajustarla por país, el sitio es
`CommercialPolicy` (INV-05); hasta entonces queda dicho aquí. La vocabulario se mantuvo del CRM: la
tercera banda se llama «fuera del límite de etapa» y no «vencida», porque «cierre vencido» ya
significa otra cosa en la misma tarjeta (cierre estimado en el pasado).

**Colores:** importe y «en tiempo» en azul; ponderado en verde de estado; «en riesgo» y estancadas en
lima (el aviso del manual); sin actividad en coral; vencidas en magenta, el complementario de uso
mínimo, porque dos rojos no se distinguen en barras agrupadas.

**Costo de volver:** `PestanaForecast` tabular está en el historial del 30-sep; `g5` se quita del
parser y `GraficaHorizontal` sigue sirviendo al margen de ventas.

Dónde vive: `components/analisis/graficas/{datosDeForecast,GraficaDeEmbudo,GraficaHorizontal,
GraficaDeLinea,GraficaAgrupada,GraficaDeDispersion,TarjetasDeForecast}.tsx`,
`components/analisis/PestanaForecast.tsx`, `lib/filters/analisis.ts` (`g5`),
`components/analisis/TablaDeAnalisis.tsx` (tono `alerta`). Pruebas:
`components/analisis/graficas/datosDeForecast.test.ts` (9), `lib/filters/analisis.test.ts`.

## 38. Actividad y MEDDIC en gráficas, con las tablas como detalle (30 de septiembre de 2026)

**Decisión del negocio:** la tercera pestaña de Análisis también deja de ser tabular. Debajo de los
cuatro indicadores: actividad por vendedor (barras agrupadas, una serie por tipo), actividad por mes
(los doce meses del año fiscal), abiertas contra sin siguiente paso (agrupadas, azul y coral) y salud
MEDDIC por etapa (barras horizontales de 0 a 100 con «Mínimo: 70» de referencia). La lista de las que
están en cierre sin llegar al mínimo **sigue siendo tabla**, a lo ancho, porque es operativa. Y las
dos tablas originales se quedan debajo como **Detalle**, con menos jerarquía, para quien opera.

**Los datos no cambian.** `PestanaActividad` sigue en el servidor con `actividadPorVendedor` y
`saludMeddic`; `graficas/datosDeActividad.ts` (puro, con pruebas) los convierte en puntos. No hay
conmutadores propios: los filtros globales recortan antes y no existe estado aparte que se
desincronice.

**Reglas que se fijaron al convertir:**

- **Los tipos de actividad son datos**, no una lista fija: una serie por cada tipo que exista con lo
  filtrado, con el color por orden (azul, verde, lima, navy…). «Hechas» es el total y va en el
  tooltip, no como barra.
- **Los doce meses del año fiscal aparecen aunque estén vacíos**, empezando en `fiscalYearStartMonth`
  (`rangoDeAnioFiscal`); el cero se atenúa y no lleva cifra encima. No se inventa actividad.
- **El porcentaje sin siguiente paso no divide entre cero**: con cero abiertas se muestra «—».
- **«Sin datos» de MEDDIC no es cero**: la etapa sin calificaciones lleva una barra gris mínima y el
  texto «Sin datos»; con promedio, verde en o sobre el mínimo y coral debajo. El mínimo sigue viniendo
  de la política comercial (INV-05).
- **KPIs sin cambio de regla:** «Sin siguiente paso» en coral cuando hay, «En cierre bajo el mínimo»
  verde en cero y coral con alguna, como ya estaban.

**Lo que se generalizó:** `GraficaAgrupada` recibe las series como datos (el forecast la usa igual
para el estado por vendedor), `GraficaDeBarras` acepta un formato de conteo y una etiqueta corta para
el eje («sep» por «sep 2026»), y `GraficaHorizontal` pinta por tono (verde, coral, gris): el margen
negativo de ventas ahora va en coral, que es lo que §33 pedía.

**Costo de volver:** `PestanaActividad` tabular está en el historial del 30-sep.

Dónde vive: `components/analisis/graficas/{datosDeActividad,TarjetasDeActividad,GraficaAgrupada,
GraficaDeBarras,GraficaHorizontal}.tsx`, `components/analisis/PestanaActividad.tsx`. Pruebas:
`components/analisis/graficas/datosDeActividad.test.ts` (6).

## 39. El responsable de preventa (1 de octubre de 2026)

**Decisión del negocio:** una oportunidad puede tener un **responsable de preventa** (un usuario
con rol `PREVENTA`), que se asigna desde el alta y desde «Editar oportunidad» en la ficha. Ese
usuario **ve** las oportunidades que le asignaron y **les agrega actividades**; **no** crea
oportunidades ni las edita.

**Lo que ya existía y se reutiliza.** `OpportunitySupport` (oportunidad × usuario de apoyo) estaba
en el esquema desde E0 y el alcance de `PREVENTA` ya se recortaba por él (`opportunityScope`,
`activityScope`); lo que faltaba era la forma de asignarlo y el candado de edición. **No hay
migración de esquema.** La tabla admite varios apoyos; la pantalla asigna **uno** y el servicio
reemplaza las filas al cambiarlo. Si el negocio pide varios preventas por oportunidad, es un
selector de varios sobre la misma tabla.

**Permiso nuevo: `CREAR_OPORTUNIDAD`.** Entra a la matriz de §5.2 como dato (migración
`20261001090000_permiso_crear_oportunidad`, aplicada con `prisma db execute` y fila manual en el
historial, como §29 y §33): todos los roles comerciales lo tienen; `PREVENTA` no. Gatea el alta
(`crearOportunidad`) y el arrastre en el tablero. La caché de permisos del servidor dura un minuto:
no hace falta reiniciar `pnpm dev`.

**El candado de edición, en un solo lugar.** `puedeEditarOportunidad(session, oportunidad)` en
`lib/domain/opportunityAccess.ts`: su propietario o quien tenga `VER_OPORTUNIDADES_OFICINA`. Antes
solo lo comprobaban editar, ganar/perder y reabrir; **cambiar de etapa, cotizar, calificar MEDDIC,
capturar hitos y subir o quitar documentos** confiaban en que la pantalla hubiera ocultado el botón.
Ahora los siete servicios lo aplican. Para quien ya podía hacerlo nada cambia; Preventa, que alcanza
la oportunidad por la fila de apoyo, recibe `AUTORIZACION`. Las actividades **no** llevan el candado:
registrarlas es exactamente lo que se le pide a preventa, y el responsable de una actividad ya era
cualquier activo del país (§20).

**Quién asigna.** Quien puede editar la oportunidad: el propietario o Gerencia. Solo un usuario
activo con rol `PREVENTA` que opere en el país de la oportunidad (`preventasValidos`), con la misma
lógica de país que el propietario (AC-05). Asignar, cambiar o retirar queda en la bitácora
(`CAMBIAR_PREVENTA`, con los nombres), porque cambia quién ve la oportunidad (INV-09).

**Lo que ve preventa.** El tablero y la tabla con las asignadas; la ficha completa en solo lectura
(los controles de editar, mover, cerrar, cotizar, MEDDIC, hitos y documentos no se ofrecen, y el
servidor los rechaza igual); el composer de actividades; su bandeja y su semana con sus actividades.
Sin `VER_COSTO` (Q-03): la cotización le llega sin costo ni utilidad.

**Edición rápida (1-oct, tarde):** el responsable de preventa también se corrige desde «Datos de la
oportunidad» como los otros cinco datos rápidos: entró a `CAMPOS_RAPIDOS` y `cambioDeCampo`
(`presalesUserId`, vacío = retirar); el dominio sigue validando rol y país.

**Costo de volver:** quitar el permiso del parser y de la matriz, y el candado de
`opportunityAccess`; el campo de los formularios y la fila de la ficha están en el historial del
1-oct.

Dónde vive: `lib/domain/opportunityAccess.ts`, `lib/domain/opportunity.ts` (`preventasValidos`,
`presalesUserId` en alta y edición, candado en `cambiarEtapa`), `lib/domain/{quoteService,
meddicService,milestoneService,document}.ts`, `lib/scope/opportunityDetail.ts` (`supportUsers`),
`lib/scope/cotizaciones.ts` (`ownerId`), `lib/auth/permissions.ts`, `prisma/seed/permisos.ts`,
`components/pipeline/{CamposComerciales,NuevaOportunidad}.tsx`,
`components/oportunidad/EditarOportunidad.tsx`, `app/(app)/oportunidades/**`. Pruebas:
`tests/integracion/preventa.test.ts` (5), `configuracion.test.ts` (trece permisos).

## 40. La matriz de roles y permisos se edita desde Administración (1 de octubre de 2026)

**Decisión del negocio:** la pestaña «Roles y permisos» de Administración deja de ser solo lectura.
Un usuario con rol **Administrador** concede o revoca cada celda y, en los permisos con tope
(autorizar descuento, RN-04), fija el porcentaje. La matriz ya era dato (§5.2, `RolePermission`);
ahora también se captura como dato.

**Quién: por rol, no por permiso.** Es la única puerta del sistema decidida por `session.role` y no
por una fila de la matriz: un permiso «editar permisos» se podría quitar a sí mismo y nadie podría
devolverlo. Por lo mismo, **la columna de Administración no se edita desde la pantalla**: se queda en
solo lectura y, si hiciera falta, se cambia en la base con intención.

**Qué pasa al cambiar.** `cambiarPermiso` valida (rol existente, permiso existente, tope solo en los
que lo admiten y entre 1 % y 100 %), escribe la celda y la bitácora en la misma transacción
(`EDITAR_PERMISO`, INV-09) y la acción invalida la caché de permisos del proceso: el cambio aplica en
la siguiente petición, sin reiniciar. La lista de permisos sale de la base, así que lo que entre
después (como `CREAR_OPORTUNIDAD`, §39) aparece solo.

**Costo de volver:** quitar `editable` en `TabPermisos`; la tabla de lectura es la misma.

Dónde vive: `lib/domain/permisos.ts`, `app/(app)/admin/acciones.ts` (`cambiarPermisoAccion`),
`components/admin/MatrizDePermisos.tsx`, `app/(app)/admin/page.tsx`. Pruebas:
`tests/integracion/permisos.test.ts` (3).

## 41. La interfaz no explica las reglas: sin textos de ayuda bajo los campos ni bajo los títulos (1 de octubre de 2026)

**Decisión del negocio:** quitar los textos descriptivos de toda la aplicación: los de ayuda bajo los
campos de los formularios («“Compromiso” exige el puntaje MEDDIC mínimo (RN-29)»), los subtítulos
descriptivos de los paneles, las descripciones bajo los títulos de las gráficas de Análisis y las
notas que citaban reglas del spec en pantalla (RN-xx, §x, INV-xx).

**Lo que se quitó:** las 31 `ayuda` de `Campo`; los subtítulos de panel que explicaban en vez de
nombrar (se conservan los que identifican al objeto: el correo del usuario, el nombre de la cuenta,
el SKU); las `descripcion` de las tarjetas de Análisis (ahora opcional en `Tarjeta`) y el componente
`Reporte`, que ya no se usaba; los párrafos de contexto bajo tablas y gráficas (totales, leyendas del
forecast, «las N de mayor importe», la nota del reparto por producto…); las citas de regla en
Administración, Productos, Objetivos y Actividades, dejando el texto en lenguaje llano donde el
texto sí explicaba el dato (los umbrales de la política comercial).

**Lo que se conserva, a propósito:** los estados vacíos (proponen la acción siguiente), los mensajes
de validación y de compuerta (dicen qué falta con el dato), las anotaciones de estado junto a un
campo («existente», «sugerido», «manda la cotización»), la ayuda emergente del pronóstico (es un
icono que se abre a petición), los tooltips y leyendas de las gráficas, y el aviso de cambios sin
guardar en la cuadrícula de objetivos. Las reglas siguen citadas en el código y en estos documentos:
es ahí donde se rastrean, no en la pantalla.

**Costo de volver:** `Campo.ayuda`, `Panel.subtitulo` y `Tarjeta.descripcion` siguen existiendo como
props; los textos están en el historial del 30-sep.

## 42. Actividades en tres vistas: lista, kanban y semana (1 de octubre de 2026)

**Decisión del negocio:** la pantalla de Actividades deja la bandeja en tres grupos y pasa a tres
vistas más condensadas sobre los mismos datos, elegidas en la URL (`vista=lista|kanban|semana`,
INV-10): una **lista** (una fila por actividad: qué, estado, tipo, cuándo, quién), un **kanban**
con cuatro columnas de estado y una **semana** de lunes a domingo con bloques por hora, en verde lo
hecho y en coral lo vencido.

**El estado se calcula, no se captura** (como las banderas, INV-11), en `lib/domain/agenda.ts`:
*realizada* (tiene `completedAt`), *vencida* (pendiente y de un día anterior a hoy, medida por día,
igual que la bandeja y el contador del menú), *en progreso* (pendiente, ya empezó y no ha terminado;
sin duración, la misma media hora que da el calendario) y *por realizar* (lo demás). Por eso el
kanban no se arrastra: una actividad cambia de columna al marcarla hecha o reprogramarla desde su
lápiz, que es el mismo de siempre.

**Qué trae el tablero** (`tableroDeActividades`): todo lo pendiente, de cualquier fecha —la deuda no
caduca— más lo hecho en los últimos **catorce días**. Es lo bastante para ver qué se cerró sin
convertir la pantalla en un archivo; el número es un literal de presentación, no un umbral de
negocio. La semana sigue leyendo `agendaSemanal`.

**Lo que se conserva de la bandeja:** los tres indicadores (vencidas, hoy, sin próximo paso) y la
lista de **oportunidades sin próximo paso** (RN-10), que va debajo de la lista porque no son
actividades pero sí pendientes, y es la que hace que la regla exista en la práctica.

**Costo de volver:** la bandeja en tres grupos está en el historial del 1-oct; los lectores
`bandejaDeTrabajo` y `agendaSemanal` no cambiaron.

Dónde vive: `lib/domain/agenda.ts`, `lib/scope/agenda.ts` (`tableroDeActividades`,
`SELECCION_DE_AGENDA`), `components/actividades/{comun,VistaLista,VistaKanban,VistaSemana}.tsx`,
`app/(app)/actividades/page.tsx`. Pruebas: `lib/domain/agenda.test.ts` (5),
`tests/integracion/agenda.test.ts` (tablero).


## 43. Las gráficas de Análisis se pulsan: qué hay detrás de cada barra, y la matriz se edita con un botón (2 de octubre de 2026)

**Decisión del negocio:** el tooltip de cada gráfica de Análisis se queda tal cual, y además **pulsar
una barra, un segmento, un punto de la línea o de la dispersión abre un popup** con la ponderación de
ese punto —los mismos renglones del tooltip— y **la lista de los ítems que la suman**: oportunidades
con folio, nombre, cuenta, vendedor, cifra y una nota, con enlace a la ficha; en las gráficas de
actividad, las actividades con su asunto, su oportunidad y su fecha. Aplica a las tres pestañas y a
las once gráficas. El tooltip invita: «Clic para ver el detalle».

**Qué suma cada ítem.** La cifra de cada ítem es **lo que puso en esa barra**, no su total: por
producto, la línea de la cotización y no la venta entera (`AporteDeVenta`); en rentabilidad y margen,
importe, costo y utilidad de esa venta en esa fila (`AporteDeRentabilidad`); en el ciclo, los días del
alta al cierre de ese negocio; en salud MEDDIC, el puntaje de cada abierta con el mismo semáforo que la
barra. En las barras **agrupadas** la que se pulsa es una serie, así que los ítems van por serie
(`itemsPorSerie`): «Miguel Maldonado · Estancadas» lista solo las estancadas, con desde cuándo están
en la etapa; «Vencidas», con su cierre estimado; «Sin siguiente paso», con qué falta agendar. En la
dispersión el punto es una oportunidad: el popup es su ficha con el enlace.

**Dónde se resuelve.** El dominio (`lib/domain/analisis.ts`) ya sabía qué ids sumaban cada fila
—contaba `cuantas` con un `Set`—; ahora lo devuelve: `aportes` en ventas y rentabilidad, `ids` en
embudo, estado por vendedor, salud y actividad, `cierres` en el ciclo. Las transformaciones de
`components/analisis/graficas/datos*.ts` reciben además la lista acotada que llegó de `lib/scope`
y resuelven los ids contra ella (`items.ts`: `porId`, `resolver`, `itemDeVenta`, `itemDeAbierta`,
`itemDeActividad`). Un id que no esté en la lista se omite: nada se inventa. `VentaGanada` gana
`folio` y `name`; `ActividadHecha` gana `id`, `subject` y su oportunidad. **INV-02 se conserva:** el
costo solo se escribe en los ítems de rentabilidad y margen, que ya solo existen con `VER_COSTO`.

**Costo de la decisión:** cada punto viaja con su lista al cliente, y por eso una venta aparece una
vez por agrupación (cuatro en el avance). Con el volumen de la operación son decenas de kilobytes;
si algún día pesa, la alternativa es una acción que lea los ítems al pulsar, con los mismos filtros.

**La matriz de permisos (§40) se abre en lectura.** La tabla de siempre —«—», «✓», «hasta 30 %»— y,
solo para el rol Administrador, un botón «Editar permisos» arriba a la derecha que enciende las
casillas y los topes; «Terminar edición» devuelve la lectura. El guardado por celda, la bitácora y la
caché no cambian. El borde de la tabla se pinta en azul mientras se edita.

Dónde vive: `lib/domain/analisis.ts`, `lib/scope/analisis.ts`, `components/analisis/graficas/{tipos,items,seleccion}.ts`,
`PanelDeDetalle.tsx`, `comun.tsx` (`useDetalle`, la invitación del tooltip), las ocho `Grafica*.tsx`,
`datos*.ts`, las tres pestañas; `components/admin/MatrizDePermisos.tsx` (`puedeEditar`).
Pruebas: `lib/domain/analisis.test.ts` (+10), `graficas/datos*.test.ts` (+13).

## 44. Los popups informativos cierran al pulsar fuera, y la semana de Actividades se navega (2 de octubre de 2026)

**Decisión del negocio:** los popups que solo **muestran** —el detalle de una barra del embudo del
pipeline, el detalle de las gráficas de Análisis (§43) y el aviso «No entra a…» del kanban— se
cierran también al pulsar fuera del cuadro. Los que **capturan** —alta y edición de oportunidad,
cotización, cierre y reapertura, actividades, usuarios, contactos, productos, acceso de persona—
siguen como estaban: un clic desviado no borra lo tecleado; Escape, la ✕ y «Cancelar» siguen ahí.
La diferencia es una opción del `Panel` (`cerrarAlFondo`), apagada por omisión, que cada popup
enciende a sabiendas. El fondo de un `<dialog>` modal no es un elemento: un clic ahí llega al propio
`<dialog>` como destino, y así se distingue de un clic dentro del contenido.

**La vista semanal se navega.** Flechas a la semana anterior y a la siguiente, la etiqueta del
rango («28 sep – 4 oct 2026»; «5 – 11 oct 2026» si cae en un mes) y «Hoy» para volver, que solo
aparece cuando no se está en la semana en curso. Sin parámetro se ve la semana de hoy. La semana
vive en la URL como `semana=YYYY-MM-DD` (INV-10): cualquier día de la semana vale y se normaliza a
su lunes; un valor que no es fecha vuelve a la semana de hoy sin romper. Las flechas son enlaces:
el servidor lee esa semana, en la zona de la oficina (§20), y «hoy» sigue marcándose solo si cae
dentro. Los indicadores de arriba no cambian con la semana: son los de la bandeja de hoy.

**Costo de volver:** quitar la opción del `Panel` y los tres usos; para la semana, quitar el
parámetro de `agendaSemanal` y la tira. Lo demás no cambió.

Dónde vive: `components/ui/formulario.tsx` (`Panel.cerrarAlFondo`), `components/pipeline/DetalleDeEtapa.tsx`,
`components/pipeline/TableroKanban.tsx`, `components/analisis/graficas/PanelDeDetalle.tsx`;
`lib/tiempo.ts` (`sumarDias`, `lunesDe`), `lib/domain/agenda.ts` (`semanaElegida`), `lib/scope/agenda.ts`
(`agendaSemanal` con el lunes por parámetro), `components/actividades/NavegacionDeSemana.tsx`,
`components/actividades/formato.ts` (`rangoDeSemana`), `app/(app)/actividades/page.tsx`.
Pruebas: `lib/tiempo.test.ts` (+2), `lib/domain/agenda.test.ts` (+3), `components/actividades/formato.test.ts` (3).

## 45. Análisis se recorta por lapso: año fiscal, trimestre, mes o rango; y los conmutadores sin «Agrupar por» (5 de octubre de 2026)

**Decisión del negocio:** el filtro «Año fiscal» de Análisis pasa a ser **«Lapso»**, con cuatro modos
en la misma pastilla: **Año** (fiscal, como hasta ahora y por omisión el en curso), **Trimestre** (Q1 a
Q4 del calendario fiscal del país, de un año elegido), **Mes** (calendario) y **Rango** (del… al…, con
«Aplicar» cuando las dos fechas existen y van en orden). Año, trimestre y mes aplican al pulsar.

**En la URL** (INV-10) cada modo tiene su parámetro: `anio=2026` (los enlaces viejos siguen valiendo),
`q=2026-Q3`, `mes=2026-09`, `desde=2026-07-01&hasta=2026-09-30`. Si llegan varios, manda el más
específico (rango > mes > trimestre > año). Lo inválido —un trimestre 5, un mes 13, una fecha que no
existe, un rango al revés o a medias— cae al año fiscal en curso sin romper.

**Qué recorta el lapso:** lo mismo que recortaba el año, y nada más. Las ventas ganadas por cierre
real (avance, rentabilidad, margen), los cierres que miden el ciclo de venta, y las actividades
hechas. Lo abierto —embudo, distribución, estado, antigüedad, salud MEDDIC— se mide hoy, como
siempre; el histórico sigue mirando toda la historia. La gráfica de actividad por mes dibuja los
meses que abarca el lapso (doce en un año, tres en un trimestre, uno en un mes), no siempre doce.

**Regla nueva que no está en el spec:** la cuota existe por trimestre fiscal, así que **solo se
compara cuando el lapso es un año fiscal o un trimestre fiscal completos**. Con un año, la gráfica de
avance por trimestre dibuja los cuatro con su cuota y el indicador compara con la anual (RN-32); con
un trimestre, dibuja solo ese con su cuota. Con un mes o un rango no hay barra de cuota, la gráfica
dibuja solo los trimestres que tuvieron ventas, y los indicadores de cuota y cumplimiento dicen «—»
con «sin cuota comparable en este lapso»: una proporción de un mes contra la cuota de un trimestre
sería inventada. Candidata a entrar al spec (§10.3) o a pregunta para el negocio si quisieran una
cuota mensual prorrateada.

**El año fiscal del lapso** —el de la cuota que se consulta en objetivos— es el del **inicio** del
lapso según el calendario fiscal del país: febrero de 2026 con año fiscal desde abril pertenece al
2025.

**Sin «Agrupar por».** El conmutador de cada tarjeta de gráfica ya no lleva el texto delante: las
opciones («Trimestre · Cliente · Producto · Tipo de negocio») se explican solas y el título de la
tarjeta dice qué se agrupa. Es la misma línea de §41.

**Costo de volver:** el parámetro `anio` nunca dejó de leerse; quitar los otros tres modos es quitar
`parseLapso` y la pastilla. La cuota prorrateada por mes sería un cambio de dominio en `objetivos`, no
de esta capa.

Dónde vive: `lib/filters/lapso.ts` (`Lapso`, `parseLapso`, `parametrosDeLapso`, `rangoDeLapso`,
`etiquetaDeLapso`, `enElLapso`, `anioFiscalDeLapso`, `trimestresDelLapso`, `esFechaDePared`),
`lib/filters/analisis.ts` (`FiltrosDeAnalisis.lapso`; `anio` pasa a ser el año fiscal del lapso),
`lib/tiempo.ts` (`MES_CORTO`, `etiquetaDeRango`), `lib/scope/analisis.ts` (`ganadas` y
`actividadesHechas` reciben un rango de fechas), `components/analisis/{SelectorDeLapso,FiltrosDeAnalisis}.tsx`,
`graficas/datos.ts` (`puntosDeAvance` con `trimestres`), `graficas/datosDeActividad.ts`
(`actividadPorMes` por rango), `graficas/comun.tsx` (sin «Agrupar por»), las tres pestañas y
`app/(app)/analisis/page.tsx`. Pruebas: `lib/filters/lapso.test.ts` (10), `lib/filters/analisis.test.ts`
(+2), `lib/tiempo.test.ts` (+1), `graficas/datos.test.ts` (+2), `graficas/datosDeActividad.test.ts` (+1).

## 46. Cinco correcciones de uso: alta desde la ficha de cuenta, vacíos del pipeline, el menú y la agenda sin acceso (5 de octubre de 2026)

**El botón «Nueva oportunidad» de la ficha de cuenta daba 404.** Apuntaba a `/oportunidades/nueva`,
una ruta que nunca existió: el alta es un modal del pipeline. Ahora la ficha monta **el mismo modal**
(`NuevaOportunidad`) con la cuenta ya puesta (`organizacionInicial`): el campo de organización llega
lleno y marcado «existente», sus contactos se cargan al abrir y el nombre arranca con el prefijo
«Cuenta · », como si se hubiera elegido a mano. «Cancelar» vuelve a la cuenta puesta, no a vacío.
El estado inicial con cuenta es puro (`estadoInicialCon`) y `LIMPIAR` admite la cuenta a la que volver.
Los pipelines, propietarios y preventas son los de la oficina activa, como en el pipeline; el mapeo de
pipelines para el alta (`pipelinesParaAlta`) salió a `lib/scope/pipelines` para no repetirlo.
**Preventa no ve el botón** (§39: no crea): en el vacío de la ficha se le ofrece «Ir al pipeline».

**Dos vacíos distintos en el pipeline.** Antes las cuatro vistas decían «No hay oportunidades con
estos filtros» con «Limpiar filtros» aunque no hubiera filtro alguno. Ahora la página cuenta, sin
filtros, lo que hay al alcance en la oficina (`countOpportunities`): si es cero, las vistas muestran
«Todavía no hay oportunidades en esta oficina» con el alta —o «Ir a actividades» para quien no
crea— y sin «Limpiar filtros», que no arreglaría nada; si hay pero los filtros lo dejaron fuera, cada
vista conserva su texto y ofrece limpiar. Vive en `VacioDePipeline` y lo usan kanban, embudo y forecast.

**El menú de usuario** ya no explica que «Sales del CRM. Tu cuenta de Microsoft sigue abierta en este
navegador»: es la línea de §41, un texto que explicaba en vez de hacer. El comportamiento no cambió.

**La agenda no enlaza a lo que ya no se alcanza.** El alcance de actividades es más ancho que el de
oportunidades: quien fue responsable de una actividad la conserva en su historial aunque ya no vea la
oportunidad —a Preventa se le quita el apoyo, un vendedor deja de ser propietario—. Los lectores de
agenda marcan en cada actividad si su oportunidad sigue al alcance (`accesible`, una consulta por
lectura con `opportunityScope`, INV-01). Sin acceso, el nombre se queda apagado con la ficha
«Sin acceso» y «Ya no tienes acceso a esta oportunidad» al pasar el cursor, sin enlace; y no hay lápiz,
porque la acción de editar autoriza cargando la oportunidad y la rechazaría. El detalle sigue
respondiendo 404 a quien no alcanza (como siempre: no revela que existe); lo que cambia es que la
agenda ya no lleva ahí.

**Costo de volver:** quitar `organizacionInicial` y el modal de la ficha (volvería el botón roto o
habría que crear la ruta); quitar `countOpportunities` y `VacioDePipeline`; quitar `conAccesoAOportunidad`
y la ficha «Sin acceso».

Dónde vive: `components/pipeline/{estadoDeAlta,NuevaOportunidad,VacioDePipeline}.tsx`, `TableroKanban`,
`Embudo`, `Forecast`, `lib/scope/pipelines.ts` (`pipelinesParaAlta`), `app/(app)/contactos/organizaciones/[id]/page.tsx`,
`app/(app)/oportunidades/page.tsx`, `components/ui/MenuDeUsuario.tsx`, `lib/scope/agenda.ts`
(`conAccesoAOportunidad`), `components/actividades/{formato,comun,VistaLista}.tsx`, `app/(app)/actividades/page.tsx`.
Pruebas: `components/pipeline/estadoDeAlta.test.ts` (+2), `tests/integracion/agenda.test.ts` (+2, con un usuario Preventa).

## 47. En el comité de la oportunidad, «Editar» solo para quien administra a la persona (5 de octubre de 2026)

**Decisión del negocio:** en el detalle de una oportunidad, la tarjeta «Comité de compra» ofrecía
«Editar» en todas las personas de la cuenta, incluidas las que se ven solo porque alguien las compartió
o porque se alcanza la cuenta por tener negocio ahí (§29). El servidor ya rechazaba la edición
(`editarPersona` exige `administraPersona`), así que el botón prometía algo que terminaba en un aviso
de autorización. Ahora el detalle pregunta persona por persona con la misma regla de §29
—`administraPersona`: el propietario, el gerente de su país, Dirección y Administración— y solo a quien
administra le muestra el lápiz. Compartida es solo lectura, también aquí.

**Lo que cambia en la pantalla:** sin el botón, la fila dice de quién es la persona cuando no es de
quien mira («· de Paulina Estrada»), igual que la ficha de cuenta. «Agregar» al comité sigue para quien
alcanza la cuenta (Q-15): capturar al contacto que se acaba de conocer es trabajar la oportunidad.

**Dónde se resuelve:** el lector del detalle (`getOpportunityDetail`) trae de cada persona `ownerId` y
`owner { id, name, countryCodes }` —lo que `administraPersona` necesita— y la página decide con eso.
La misma regla en los tres lugares donde se edita una persona: Personas, ficha de cuenta y detalle de
oportunidad.

**Costo de volver:** una condición en la página; el lector puede seguir trayendo al propietario.

Dónde vive: `lib/scope/opportunityDetail.ts`, `app/(app)/oportunidades/[id]/page.tsx` (`TabResumen`
recibe la sesión). Prueba: `tests/integracion/contactos-acceso.test.ts` (+1: el detalle trae propietario y
países de cada persona, y con esos campos la regla de §29 da «sí» a su propietaria y a Dirección y «no» a
Preventa, que puede ver la oportunidad sin que la persona sea suya).

**Nota sobre la base de pruebas:** el 5-oct-2026 la base ya no tiene el escenario §15: las oportunidades
son de dos usuarios administradores y los vendedores sembrados no tienen ninguna. Las pruebas de
integración nuevas se escriben contra lo que seguro existe (una oportunidad cualquiera, Dirección,
Paulina para crear personas, Iván como Preventa), no contra un vendedor con oportunidades.

## 48. Los pipelines del alta son los de los países de la sesión, y la cuenta nueva no se borra al fallar (7 de octubre de 2026)

**Decisión del negocio:** dos correcciones de uso.

**Pipelines por alcance.** En el alta de oportunidad, el campo «Pipeline» ofrecía todos los pipelines
a Dirección y Administración sin mirar los países de la persona: una administradora dada de alta solo
con México veía también Colombia y Chile. El alcance de países de una sesión es `countryCodes` para
todo rol —es lo que pinta la barra de oficinas (§16) y de donde sale la oficina activa—, así que
`listPipelines` acota por esos países siempre. Con un país, solo los de ese país (venta y
renovaciones); con varios, los de esos países. Como `listPipelines` es el único lector, el cambio
alcanza a los dos puntos de alta (pipeline y ficha de cuenta, §46), a la validación del alta —que ya
rechazaba un pipeline fuera de la lista— y a la pastilla «Pipeline» de los filtros. Hoy toda
Dirección y Administración lleva los tres países, así que para ellos nada cambia; la regla queda
escrita para quien se dé de alta con menos.

**Lo que no cambia:** el alcance de **lectura** de Dirección y Administración sigue siendo toda la
operación (`opportunityScope`, AC-05). Lo que se acota es qué se ofrece para crear y para filtrar.
Una Dirección de un solo país que además leyera solo ese país sería una pregunta nueva para el
negocio, junto a Q-01; no esta decisión.

**La cuenta nueva conserva lo tecleado.** El formulario de cuenta (alta y edición) enviaba con
`action=`, y React reinicia el formulario al terminar la acción, con error o sin él: un dato mal
capturado en Empleados devolvía VALIDACION y vaciaba los otros nueve campos. Ahora envía desde
`onSubmit` con `useEnvioQueConserva` —el mismo patrón que el alta de oportunidad desde §26— y pinta
los errores con `useProblemas`, que los apaga al corregir el campo. El formulario se remonta solo al
cerrar (creada, guardada o cancelada) y descarta el último resultado, para que la siguiente apertura
empiece limpia y sin errores viejos.

**Pendiente del mismo patrón:** siguen enviando con `action=` —y por tanto se reinician al fallar—
los formularios de persona, producto, usuario, acceso de persona, edición de oportunidad, cambio de
etapa y la cuadrícula de objetivos. En los de edición el reinicio devuelve los valores guardados y se
pierde solo lo editado; en los de alta (persona, producto, usuario) se pierde todo, como pasaba aquí.
Se corrigen con el mismo cambio cuando el negocio lo pida.

**Costo de volver:** una línea en `listPipelines`. En el formulario, volver a `action=` es volver al
defecto.

Dónde vive: `lib/scope/pipelines.ts` (`listPipelines`), `components/contactos/EditarOrganizacion.tsx`.
Pruebas: `tests/integracion/pipelines.test.ts` (nueva: una administradora con un solo país recibe
solo ese país; Dirección con dos no recibe el tercero; el vendedor, igual que antes). El formulario
se verificó montando el componente real en Edge con una acción que devuelve VALIDACION: conserva los
diez campos, el error se apaga al corregir, cierra al crear y reabre limpio tras crear o cancelar.

## 49. Cuatro correcciones de uso: la fila de cuentas, completar al editar, el cierre en la bitácora y el estado en el detalle (7 de octubre de 2026)

**Decisión del negocio:** cuatro ajustes de uso reportados el 7-oct-2026.

**La fila de cuentas lleva a la ficha.** En Contactos solo el nombre de la cuenta era enlace; ahora
toda la fila lo es (`FilaEnlazada`). El enlace del nombre sigue siendo el control: es lo que se
tabula, lo que lee un lector de pantalla y lo que Next prefetcha; la fila solo amplía el blanco del
ratón. El oyente va al DOM y no a `onClick`, por la misma razón que el panel de §44: una fila no es
un control, y así se dejan pasar los clics que ya tienen dueño —un enlace, un botón, un campo— y los
de seleccionar texto. Ctrl o ⌘ abren en otra pestaña. Solo la tabla de cuentas; la de personas abre
un panel, no una ficha.

**Editar una actividad y marcarla hecha no pregunta por el siguiente paso.** Enmienda a §19 y al
DEBE de §12.4. `editarActividad` devolvía CONFIRMACION cuando completar la actividad dejaba la
oportunidad sin pendientes, igual que al registrar; el negocio lo quitó: quien edita tiene la
actividad delante, y el aviso de «sin próximo paso» al guardar ya se lo dice. La pregunta sigue viva
al **registrar** una actividad hecha nueva sin que quede nada pendiente (CU-15.3); si el negocio
también la quiere fuera de ahí, es el mismo cambio en `registrarActividad`. `sinSeguimiento` se
sigue aceptando al editar y no decide nada.

**El cierre estimado solo se anota cuando cambia el día.** `expectedCloseDate` es columna `date`:
la base devuelve medianoche UTC y el panel de edición manda mediodía local (como el alta y el dato
rápido, para que un huso al oeste no recorra el día). `editarOportunidad` comparaba instantes, así
que cada guardado del panel —aunque la fecha fuera la misma— escribía `CAMBIAR_CIERRE_ESTIMADO` en
la bitácora. Ahora compara el día (la fecha en UTC, que es lo que la columna guarda). El registro,
cuando lo hay, sigue llevando los instantes.

**Las actividades del detalle llevan su estado.** La pestaña Actividades de la oportunidad muestra
la misma pastilla que la pantalla de Actividades (Por realizar, En progreso, Realizada, Vencida),
con `estadoDeAgenda` y el reloj de la zona de la oportunidad (`relojDeAgenda`, nuevo en el dominio:
«hoy» empieza a la medianoche de la zona). Sustituye al texto «realizada / pendiente».

**Costo de volver:** cada uno es local: `FilaEnlazada` por `<tr>`; el bloque de CONFIRMACION en
`editarActividad` (la prueba anterior decía cómo era); comparar instantes en vez de días; la
pastilla por el texto.

Dónde vive: `components/ui/FilaEnlazada.tsx`, `app/(app)/contactos/page.tsx`, `lib/domain/activity.ts`
(`editarActividad`), `lib/domain/opportunity.ts` (`diaDeCierre`), `lib/domain/agenda.ts`
(`relojDeAgenda`), `app/(app)/oportunidades/[id]/page.tsx` (`TabActividades`). Pruebas:
`tests/integracion/registrar-actividad.test.ts` (completar la última al editar ya no pregunta),
`tests/integracion/edicion-oportunidad.test.ts` (la misma fecha, como la manda el panel, no anota),
`lib/domain/agenda.test.ts` (`relojDeAgenda`). La fila se verificó montando el componente real en
Edge: pulsar una celda navega, el enlace y el botón de la fila no lo disparan, Ctrl+clic abre otra
pestaña.

## 50. Dos ambientes: el proyecto productivo de Supabase y el seed partido en dos (12 de octubre de 2026)

**Decisión del negocio:** tener un ambiente productivo aparte del de desarrollo. El negocio creó el
proyecto `luujtoutcpswhewsxmja` («CRM Avattar - PROD») en la misma organización de Supabase. Desde
hoy hay dos bases con el mismo esquema y datos distintos: `cjwahoscedjnjgalmyzu` sigue siendo
desarrollo y prueba, con el escenario §15; el nuevo lleva lo real.

**Lo que se hizo para que el esquema pueda viajar.** El plan del 12-oct
(`docs/superpowers/specs/2026-10-12-ambiente-productivo-supabase.md`) encontró que copiar DEV tal
cual habría llevado tres defectos al ambiente nuevo. Los tres quedaron corregidos:

- **Dos migraciones aplicadas que no estaban en el repo.** `mover_extensiones_fuera_de_public`
  (quita `citext`, saca `pg_trgm` de `public`) y `unicidad_real_de_objetivos_anuales` (el índice con
  `NULLS NOT DISTINCT` que impide dos cuotas anuales de la misma persona, `RN-32`) se habían
  aplicado a DEV sin dejar archivo. Un ambiente nuevo habría nacido **aceptando dos cuotas anuales
  iguales**, que es exactamente lo que `RN-32` supone imposible. El SQL seguía guardado en
  `supabase_migrations.schema_migrations.statements` y se recuperó de ahí. La de extensiones se
  volvió condicional: en DEV corrió como un `ALTER` directo porque `pg_trgm` estaba en `public`,
  pero en una base nueva la inicial ya lo crea en `extensions` y ahí el `ALTER` directo falla.
  Además `organizaciones_sin_pais` estaba registrada como `20260917192619` y el archivo decía otra
  versión: se renombró el archivo, no el historial.
- **La llave foránea de la sede.** Cuando las cuentas dejaron de pertenecer a un país (§18) la
  relación se volvió opcional y Prisma pasó a generar `ON DELETE SET NULL`, pero la migración de
  aquel día solo quitó el `NOT NULL`: la restricción se quedó en `ON DELETE RESTRICT`. El efecto
  práctico era mínimo —los países no se borran—, pero mantenía `prisma migrate diff` devolviendo
  SQL para siempre, y ese vacío es la única prueba de que un ambiente quedó al día. Corregido en
  `20261012120000_sede_opcional_al_borrar_pais.sql`, aplicado primero a DEV.
- **El seed no sabía sembrar sin inventar.** `prisma/seed.ts` mezclaba configuración y escenario en
  una sola pasada, así que no había forma de poblar una base nueva sin arrastrar quince
  oportunidades y diecinueve cuentas de demostración. Los catálogos salieron a
  `prisma/seed/catalogos.ts` (`sembrarCatalogos`), que es lo que un ambiente necesita para existir:
  países con su política, la matriz de permisos de §5.2, los seis catálogos y los pipelines con sus
  etapas y pesos MEDDIC. El escenario lo sigue llamando y continúa con lo suyo.

**Cómo se escribe en una base, desde hoy.** Los dos comandos que escriben reciben el ambiente por
`--env`, imprimen el host y el proyecto antes de tocar nada, y aceptan `--dry-run`:

```
node aplicar-migraciones.mjs --env .env.production.local --dry-run
pnpm db:seed:catalogos --env .env.production.local --admin "correo|Nombre|ADMINISTRADOR|MX,CO,CL"
```

La razón de la ceremonia: lo único que distingue tocar desarrollo de tocar producción es un nombre
de archivo, y en producción no hay deshacer. `.env.production.local` no se versiona y **no lo lee la
aplicación local**; copiarlo a `.env.local` sería apuntar `pnpm dev` a la base real.

**Dos seguros más.** El seed de catálogos se niega a correr sobre una base que ya tiene datos de
negocio, salvo `--force`: volver a sembrar devolvería la matriz de permisos a la del código y
borraría lo que Administración haya ajustado en pantalla (§40). Y los dos comandos rechazan una
cadena de conexión que todavía traiga los marcadores de la plantilla, para que el error no llegue
disfrazado de fallo de red.

**Lo que no viaja, y no por olvido.** Usuarios, cuentas, personas, oportunidades, actividades,
cotizaciones, hitos, objetivos y bitácora son el escenario §15. Los productos tampoco: el catálogo
real lo entrega el negocio, y diez productos inventados en producción son diez productos que alguien
va a cotizar de verdad. Los perfiles de los primeros administradores nacen con `entraObjectId` nulo
y el primer ingreso los vincula por correo (`CU-01.1`); copiar el de DEV no serviría, porque cada
proyecto de Supabase emite los suyos.

**Costo de volver:** el ambiente productivo se borra desde la consola. En el repo, `sembrarCatalogos`
se puede volver a pegar dentro de `seed.ts` y los dos comandos aceptar solo `.env.local`; las cuatro
migraciones nuevas se quedan, porque corrigen defectos reales de DEV.

Dónde vive: `supabase/migrations/20260902012224`, `20260902050952`, `20260917192619`,
`20261012120000`; `prisma/seed/catalogos.ts`, `prisma/seed-catalogos.ts`, `prisma/seed.ts`;
`aplicar-migraciones.mjs`; `.env.example`, `.env.production.local` (sin versionar). Verificado:
`prisma migrate diff` contra DEV devuelve vacío; el ensayo contra DEV dice «Remote database is up to
date»; el seed de catálogos se niega contra DEV por tener negocio; typecheck, lint y 344 pruebas de
dominio y arquitectura en verde.

### §50 · Lo que se ejecutó el 12 de octubre de 2026 por la tarde

**Producción tiene esquema y catálogos.** Se aplicaron las nueve migraciones a
`luujtoutcpswhewsxmja` y se sembraron los catálogos y dos administradores. Verificado contra la
base: 33 tablas, todas con RLS y sin políticas (igual que desarrollo, donde la autorización vive en
`lib/scope`); `pg_trgm`, `pgcrypto` y `uuid-ossp` en el esquema `extensions`; Postgres 17.11; el
índice de objetivos con `NULLS NOT DISTINCT`; la llave de la sede en `SET NULL`; y
`prisma migrate diff` contra producción devolviendo vacío, que es la prueba de que el esquema
coincide con `schema.prisma`. Los trece catálogos tienen exactamente los mismos conteos que
desarrollo, y las doce tablas de negocio están en cero. Los dos administradores
(`miguel.maldonado@` y `alejandro.salazar@`, los dos con los tres países) existen con
`entraObjectId` nulo, esperando su primer ingreso.

**La región no se supuso, se probó.** La plantilla quedó con el marcador `[REGION]` sin llenar, y
sustituir el ref del proyecto en el host de desarrollo habría sido adivinar: Supabase reparte los
proyectos nuevos entre regiones y prefijos de pooler (`aws-0-`, `aws-1-`). Se probaron ocho
candidatas con una consulta trivial hasta que una autenticó. Resultó `aws-0-us-east-1`, la misma
que desarrollo, pero eso se supo después de medirlo.

**El pooler de un proyecto nuevo corta en quince conexiones.** La primera pasada del seed de
catálogos murió con `EMAXCONNSESSION: max clients reached in session mode - pool_size: 15`. La
causa: los catálogos se sembraban con `Promise.all` sobre las seis listas, medio centenar de
`upsert` simultáneos, y Prisma abre una conexión por cada uno hasta su propio límite, que en esta
máquina es mayor que quince. En desarrollo nunca se notó porque su pooler da más. Los catálogos y
los países pasaron a sembrarse **en serie**: son cuarenta y tantas filas y el paralelismo no
compraba nada. Como todo va por `upsert`, la segunda pasada completó lo que la primera dejó a
medias sin duplicar nada.

**El bucket dejó de ser un clic.** `Q-17` y la deuda D4 del plan quedan cerradas con la migración
`20261012130000_bucket_documentos.sql`, que inserta el bucket `documentos` **privado** en
`storage.buckets` con `ON CONFLICT DO NOTHING`. Se aplicó a los dos ambientes: en desarrollo fue
inocua porque ya existía. Va sin límite de tamaño ni lista de tipos, igual que desarrollo: ponerles
tope es una decisión de operación que se toma en la consola, y una lista blanca mal puesta se
descubre cuando alguien no puede subir el contrato que cierra el trato. No lleva políticas de
`storage.objects` porque el CRM entra con `service_role` desde el servidor y la autorización la
decidió `lib/scope` antes (INV-01).

**Entra ID: «la misma integración» todavía pide un paso.** El proveedor Azure de producción está
**apagado**; el endpoint de autorización responde «provider is not enabled». Desarrollo usa el
tenant `5afa577a-1806-4dd4-8f35-34f1a6a98651` y el registro de aplicación
`631faf1d-061d-4ad8-b2b5-fce81a058b05`, con el redirect
`https://cjwahoscedjnjgalmyzu.supabase.co/auth/v1/callback`. Usar el mismo registro en producción no
basta: **el callback pertenece al proyecto de Supabase, no a la aplicación**, así que hay que
encender el proveedor en producción con ese mismo client id, secret y tenant, y añadir
`https://luujtoutcpswhewsxmja.supabase.co/auth/v1/callback` a los redirect URIs del registro en el
portal de Entra. Sin ese segundo paso Microsoft rechaza el ingreso con `AADSTS50011`. Los dos son
clics en consolas ajenas a esta máquina.

**Lo que falta para que producción se pueda usar:** el proveedor de Entra (arriba), el proyecto de
Vercel ligado a `main` con sus variables —incluidas la anon key y la `service_role` del proyecto
nuevo, que no están en esta máquina—, el dominio y su DNS, y el humo del bloque 11 del plan de
pruebas. El catálogo de productos sigue pendiente de que el negocio lo entregue.

### §50 · Entra ID encendido y la base verificada por las dos vías (12 de octubre de 2026, al cierre)

**El proveedor de Microsoft quedó encendido en producción**, y se comprobó sin credenciales siguiendo
el redirect del endpoint público de autorización: producción manda al mismo tenant
(`5afa577a-…`) y al mismo registro de aplicación (`631faf1d-…`) que desarrollo, con el callback
`https://luujtoutcpswhewsxmja.supabase.co/auth/v1/callback`, que es el suyo y no el de desarrollo.
Esa comprobación vale la pena cada vez que se toca el SSO: es la única que distingue «configurado»
de «configurado en el proyecto correcto».

**La base responde por las dos vías.** Hasta ahora todo se había hecho por el pooler en modo sesión
(5432), que es el de las migraciones. La aplicación usa el de transacción (6543 con
`?pgbouncer=true`), que es exactamente el que falló en Vercel el 14 de septiembre sin dejar rastro
en los logs de la base. Se probó antes de desplegar, con una lectura representativa: los cuatro
pipelines con sus etapas, los 36 permisos concedidos y los dos administradores, en 1.8 segundos
desde México.

**Ningún archivo del código apunta a un proyecto en duro.** La aplicación lee `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` y `DIRECT_URL` del
ambiente, y nada más. Las dos únicas menciones al ref de desarrollo están en `.mcp.json` y en un
comentario de `supabase/config.toml`, que son herramientas de quien desarrolla.

**Una trampa anotada:** `.mcp.json` apunta el conector de Supabase **solo al proyecto de
desarrollo**. Quien lo autorice y crea que cubre los dos ambientes se va a equivocar. Apuntarlo
también a producción es una decisión aparte —un conector con permisos de escritura sobre la base
real—, y por eso no se hizo aquí.

**Queda, y ya no es de base de datos:** el proyecto de Vercel ligado a `main` con las cinco
variables del proyecto nuevo (la anon key y la `service_role` salen de Project Settings → API y no
están en esta máquina), el dominio con su DNS, agregarlo al Site URL y a los Redirect URLs de
Supabase, y el humo del bloque 11 del plan de pruebas. `GET /salud` del dominio nuevo es la primera
comprobación después de desplegar.

## 51. Un panel que se reabre empieza de cero (12 de octubre de 2026)

**Decisión del negocio:** dos reportes con la misma raíz. En el alta de oportunidad, enviar con
campos vacíos deja sus avisos; al cancelar y volver a abrir, el formulario aparecía en blanco pero
**seguía señalando los mismos campos**. En Editar usuario, cambiar el rol sin guardar y volver a
abrir mostraba el rol elegido y no el guardado. El negocio pidió lo mismo para todos: que cada
apertura recargue.

**La causa.** `close()` de un `<dialog>` oculta, no desmonta. El panel sigue en el árbol con todo lo
que tuviera dentro, así que un campo no controlado conserva lo tecleado y cualquier estado de un
hijo sobrevive al cierre. Y el resultado de `useActionState`, que vive **fuera** del panel, en el
componente que lo abre, tampoco se va: al reabrir se vuelve a pintar contra un formulario en
blanco. En el alta de oportunidad era peor, porque `limpiar()` llamaba a `useProblemas.reiniciar()`,
que al borrar las correcciones devolvía **incluso los avisos que ya se habían atendido**.

**La corrección, en dos piezas y una sola vez.** Lo que se repitió a mano en §48 para el formulario
de cuenta ahora vive donde corresponde:

- **`Panel` remonta sus hijos en cada apertura.** Una `key` que cuenta las aperturas en el
  contenedor del contenido: al abrir, el subárbol se desmonta y vuelve a montarse, los
  `defaultValue` se releen y el estado de los hijos nace otra vez. Se cuenta al abrir y no al
  cerrar para que el formulario no se vea reiniciar mientras el panel se va. Alcanza a los
  veintiséis paneles de la aplicación sin tocar ninguno.
- **`useResultadoVivo(resultado, abierto)`** para lo que el panel no alcanza. `useActionState` no
  deja borrar su resultado, así que no se borra: se **recuerda cuál ya se vio** al cerrar y se deja
  de reportar. Un envío nuevo devuelve otro objeto, así que vuelve a mostrarse solo, aunque rechace
  el mismo campo por la misma razón. Se deriva durante el render y no en un efecto: un efecto lo
  pintaría un cuadro tarde, justo el cuadro en el que el panel aparece. La regla es pura y está
  probada en `lib/acciones` (`darPorVisto`), junto a la de `corregir`, que es su hermana.

**Crudo y vivo.** Los catorce formularios con panel usan el vivo para lo que se muestra. El crudo se
queda solo donde se reacciona a un resultado **nuevo**: en el alta de oportunidad, el efecto que
avisa una vez y navega al detalle, y el cálculo que cierra el modal al crear. Confundirlos ahí
dejaría la oportunidad creada sin navegación.

**Lo que esto no arregla, a propósito.** El estado que vive en el componente de fuera —el reductor
del alta de oportunidad, por ejemplo— no lo toca el remontado, porque no está dentro del panel. Esos
formularios ya lo limpian ellos al cancelar. Y sigue pendiente lo de §48: siete formularios envían
con `action=` y React los reinicia al fallar, que es un problema distinto —ocurre con el panel
abierto— y se corrige con `useEnvioQueConserva`.

**Costo de volver:** quitar la `key` del contenedor de `Panel` y el gancho de los catorce
formularios. El §48 del formulario de cuenta se puede reconstruir a mano.

Dónde vive: `components/ui/formulario.tsx` (`Panel`, `useResultadoVivo`), `lib/acciones.ts`
(`darPorVisto`, `Visto`), y los catorce formularios con panel. `EditarOrganizacion` perdió la
maquinaria propia de §48, que ahora es la de todos. Pruebas: `lib/acciones.test.ts` (+4 sobre la
regla pura, vistas en rojo antes). En navegador, montando los dos formularios reales con una acción
que rechaza: antes del cambio el alta volvía con cuatro campos señalados y cinco avisos, y el rol a
medio cambiar sobrevivía con el nombre y la casilla de país; después, las dos aperturas vuelven
limpias.

## 52. Siete correcciones: duplicados, escrituras que reventaban, la matriz que no mandaba y un filtro de responsable (13 de octubre de 2026)

**Decisión del negocio:** siete reportes de uso. Tres resultaron ser el mismo defecto de fondo y uno
cambia una regla.

### Dos escrituras que reventaban por mezclar relación y llave

Prisma no acepta en una misma escritura la **llave** de una relación junto al **objeto anidado** de
otra. El modelo tiene dos formas, la «checked» —relaciones— y la «unchecked» —llaves—, y hay que
elegir una. Dos caminos las mezclaban y el resultado no era un rechazo elegante sino una excepción:
la pantalla de error con su digest.

- **Cambiar el propietario de una cuenta** (reporte 2). La pantalla envía todos los campos, sede
  incluida, y `editarOrganizacion` armaba `countryCode` como llave y el propietario como relación.
  Con sede, la operación entera se rechazaba. Ahora el propietario también va como llave
  (`ownerId`). Se notaba solo al cambiar de propietario, que es justo lo que nadie hace a diario.
- **Crear una persona sin rol en el comité** (reporte 3). `datosDePersona` pedía *desconectar* la
  relación cuando no había rol, y al crear no hay nada que desconectar. Ahora escribe la llave
  (`committeeRoleId`), que vale igual para el alta y para la edición, y `crearPersona` conecta la
  organización y al propietario por llave en vez de por relación.

**Sobre el rol en el comité, una aclaración.** El reporte pedía «cambiar el error por un aviso de
campo faltante». No se hizo así: el rol es **opcional** por diseño (`CU-23.1`), la pantalla lo
ofrece como «Sin declarar» y el alta de oportunidad depende de que lo sea. Lo que estaba mal era que
reventara; ahora la persona se crea sin rol, que es lo que el catálogo promete. Si el negocio quiere
que sea obligatorio, es un cambio de una línea y una decisión que anotar, no un defecto.

### Un duplicado que entraba por la puerta de atrás

**Reporte 1.** Al crear una cuenta se rechazaba el homónimo desde §14; al editar no se miraba. Así
que el duplicado que el alta impide se conseguía renombrando, y un duplicado parte el histórico para
siempre. `editarOrganizacion` hace ahora la misma comprobación, excluyendo a la propia cuenta para
que guardar sin tocar el nombre siga pasando.

### La matriz manda al reabrir · enmienda a §32

**Reporte 4.** `reabrirOportunidad` dejaba pasar al propietario y a quien tuviera alcance de oficina
**antes** de mirar el permiso, así que apagar la celda en Administración › Roles y permisos no
surtía efecto: un vendedor seguía reabriendo las suyas. Los permisos son datos (§5.2) y reabrir es
uno de ellos. Desde hoy **solo `REABRIR_OPORTUNIDAD` decide**, y el botón de la ficha se ofrece con
la misma pregunta, porque un botón que el servidor va a rechazar no se ofrece.

Lo que esto cambia en la práctica: con la matriz sembrada, solo Administración reabre. Gerencia y
Dirección lo hacían por tener alcance de oficina y ya no; si el negocio los quiere de vuelta, se
enciende su celda desde la pantalla y surte efecto al momento, que es justo lo que antes no pasaba.
El alcance sigue aparte: la oportunidad llega por `lib/scope`, así que ver y reabrir siguen siendo
dos preguntas.

### El formulario de productos

- **Reporte 5.** Precio y costo eran los dos únicos campos con estado propio en el componente de
  fuera, así que el remontado de §51 no los alcanzaba y volvían con lo del producto anterior. No
  necesitaban ese estado para nada: pasaron a campos normales y ahora cada apertura los deja vacíos,
  como a los demás.
- **Reporte 6.** Enviaba con `action=`, y React reinicia el formulario al responder la acción: un
  campo faltante se llevaba por delante todo lo demás. Es el patrón de §48, aplicado aquí. Quedan
  seis formularios con el mismo pendiente: persona, usuario, acceso de persona, edición de
  oportunidad, cambio de etapa y la cuadrícula de objetivos.

### Un filtro de responsable en Actividades

**Reporte 7.** El alcance de un vendedor incluye las actividades de sus oportunidades aunque las
lleve otro (§2.3), y eso se queda: ver lo que pasa en una oportunidad propia es parte de trabajarla.
Lo que faltaba era poder recortar a lo que a uno le toca hacer. Dos pastillas junto al selector de
vistas —«Todas» y «Solo mías»— y el filtro en la URL (`mias=1`, INV-10), así que se comparte y el
botón de regresar funciona. Recorta **dentro** del alcance y nunca lo amplía, como la oficina activa
(§16): se suma al `AND` que ya lleva `activityScope`. Las tres vistas y los tres indicadores de
arriba lo respetan, porque describen lo que se está mirando; el contador del menú sigue contando
todo, y la pastilla encendida explica la diferencia.

**Costo de volver:** cada uno es local. El de reabrir es el que tiene consecuencia de negocio: volver
a §32 es devolver las dos condiciones que se quitaron.

Dónde vive: `lib/domain/contact.ts` (`editarOrganizacion`, `datosDePersona`, `crearPersona`),
`lib/domain/opportunity.ts` (`reabrirOportunidad`), `app/(app)/oportunidades/[id]/page.tsx`
(`puedeReabrir`), `components/productos/EditarProducto.tsx`, `lib/scope/agenda.ts` (`soloDe` y los
tres lectores), `app/(app)/actividades/page.tsx`. Pruebas: `tests/integracion/contactos-edicion.test.ts`
(+4), `tests/integracion/cierre.test.ts` (+2, y dos existentes actualizadas a la regla nueva, con los
permisos declarados en la prueba para que no dependan de quién editó la matriz),
`tests/integracion/agenda.test.ts` (+2). Las cuatro de contactos y las de reabrir se vieron en rojo
antes. El formulario de productos se verificó en navegador: antes un rechazo por SKU borraba nombre
y unidad y al reabrir volvían precio y costo; después conserva lo capturado y abre vacío.

## 53. Trimestres atados en la hoja de objetivos (13 de octubre de 2026)

**Decisión del negocio:** casi toda cuota se captura igual en los cuatro trimestres, y solo a veces
uno se mueve. Capturar cuatro veces el mismo número, por vendedor, es el trabajo aburrido de la
pantalla. Se pidió un eslabón que ate los cuatro Q de un vendedor, de modo que teclear en uno los
llene todos al momento, pudiendo soltar cualquiera para darle una cifra distinta. Vale igual para
Venta y para Utilidad de venta.

**Cómo quedó.** Un eslabón junto al nombre del vendedor ata sus cuatro trimestres. Mientras hay
algún trimestre atado, cada celda muestra su propio eslabón, que lo suelta o lo vuelve a atar sin
tocar a los demás; las celdas atadas se tiñen de azul para que no sorprenda que cambien juntas. Una
fila que nunca tocó el control se ve exactamente como antes: los eslabones de celda aparecen solo
cuando sirven de algo.

**Tres decisiones que el pedido no fijaba:**

- **Atar no pisa lo capturado.** Si la fila ya trae cuatro cifras distintas, pulsar el eslabón no
  las unifica: solo hace que la siguiente tecleada se propague. Un clic por error no puede borrar el
  trabajo de nadie, y la primera tecla las unifica igual.
- **El vínculo no tiene cabeza.** No es «Q1 manda»: teclear en cualquiera de los atados llena a los
  demás. Obligar a recordar cuál es el bueno sería una regla más que aprender, y el resultado es el
  mismo.
- **El eslabón de la fila completa, no deshace.** Con algunos sueltos, pulsarlo ata los cuatro; solo
  cuando los cuatro están atados los suelta. Así el botón siempre hace lo que su estado dice, y
  soltar de a uno sigue estando en la celda.

**Es ayuda de captura, no dato.** El vínculo no viaja al servidor ni se guarda: vive mientras dura
la hoja abierta. Cambiar de métrica o de año remonta la tabla y lo reinicia, que es lo correcto,
porque son capturas distintas. Nada cambió en el modelo, en la acción ni en la bitácora: lo que se
guarda sigue siendo una cuota por vendedor y trimestre, y se sigue anotando cada una que cambia
(§34).

**Por qué la regla vive aparte.** `components/objetivos/vinculos.ts` es puro y tiene pruebas: qué se
propaga, qué no, y qué pasa al soltar uno con el resto atado son cuatro casos que a ojo se vuelven
adivinanza en cuanto hay más de dos. Es el mismo trato que reciben `estadoDeAlta` y
`estadoDeEdicion`.

**Costo de volver:** el estado, los dos manejadores y el botón. La regla pura se queda sin usar.

Dónde vive: `components/objetivos/vinculos.ts` (y su prueba), `components/objetivos/TablaDeObjetivos.tsx`,
`components/ui/iconos.tsx` (`vinculo` y `vinculoRoto`: dos medios eslabones con la barra que los une,
y el roto sin ella, para que la diferencia no dependa del color). Verificado en navegador con la
tabla real: atar no cambia cifras, teclear en un atado llena a los atados, el suelto conserva lo
suyo y no recibe nada, teclear en el suelto no toca a los demás, los totales de fila y de compañía
siguen a lo visible, y la otra fila queda intacta.

## 54. El aviso de margen dice de quién es y se va al corregir (13 de octubre de 2026)

**Decisión del negocio:** en la hoja de objetivos, poner una utilidad mayor que la venta saca un
aviso abajo. El aviso no decía **a quién** le pasaba —en una hoja de veinte filas eso es buscar a
ciegas— y se quedaba en pantalla aunque ya se hubiera corregido o se pulsara «Descartar». Se pidió
nombrar a los vendedores y que desaparezca al corregir o al descartar.

**Por qué no bastaba con retocar el mensaje.** El aviso venía del servidor, que se entera al
guardar. Para que diga a quién y se vaya al corregir, la regla tiene que evaluarse **sobre lo que
hay en pantalla**, y ahí estaba el obstáculo: la hoja captura una métrica a la vez y el margen
compara las dos. Ahora cada fila viaja con `contraparte`, lo guardado en la otra métrica trimestre a
trimestre, que es exactamente con lo que el servidor compara. Con eso la hoja evalúa la misma regla
que el servidor, sin adivinar.

**Lo que se ve.** Mientras haya margen arriba del 100 %, el aviso lista un renglón por vendedor con
sus trimestres —«Paulina Estrada · Q2, Q3»—, las celdas culpables se señalan en coral, y **no se
ofrece guardar**: el servidor rechaza la hoja entera, no solo esa fila, así que ofrecer el botón
sería prometer algo que no va a pasar. Corregir la última celda quita el aviso y vuelve a habilitar
el guardado. «Descartar» devuelve las cifras guardadas, con lo que el aviso se va solo.

**El veredicto del servidor también caduca.** Lo que el servidor rechazó se deja de mostrar en
cuanto se teclea o se descarta: hablaba de cifras que ya cambiaron. Es la misma idea de §51
(`useResultadoVivo`) con otro disparador, y la de `corregir` en `lib/acciones`: un rechazo vale para
el envío que lo produjo, no para siempre.

**El servidor mejoró también**, porque sigue siendo el que decide. Antes devolvía en el primer
trimestre que encontraba y decía solo «Q2»; ahora junta todos los excesos y los reporta con nombre
y con sus trimestres. El nombre salía gratis: la consulta que ya comprobaba `AC-05` solo tuvo que
pedir una columna más. Con la hoja bloqueando antes de enviar, ese mensaje es el respaldo para
cuando otra persona cambió la otra métrica mientras tanto.

**Dos piezas puras más.** `components/objetivos/margen.ts` tiene la regla (`conflictosDeMargen`) y
el lector de cifras (`leerCuota`, que salió de la tabla para no duplicarse). Diez pruebas: que la
venta en cero no es conflicto, que la regla es simétrica al capturar venta, que las comas de
«260,000» no se leen como 260. Y la tabla se partió en `FilaDeLaHoja` y `AvisoDeLaHoja`: con la
captura, los eslabones de §53 y las marcas de §54 conviviendo, el cuerpo ya no se leía.

**Costo de volver:** quitar `contraparte` de la fila y el cálculo en la tabla; el servidor puede
quedarse con el mensaje mejorado, que no depende de nada de esto.

Dónde vive: `components/objetivos/margen.ts` (y su prueba), `components/objetivos/TablaDeObjetivos.tsx`,
`app/(app)/objetivos/page.tsx`, `lib/domain/objetivo.ts`. Pruebas: las diez de `margen.test.ts`, y
`tests/integracion/objetivos.test.ts` comprueba que el rechazo del servidor nombra a la persona y el
trimestre. Verificado en navegador con la hoja real: el aviso nombra a dos vendedores a la vez, junta
los trimestres de cada uno, suelta a quien se corrige, desaparece al corregir el último, el mensaje
del servidor se va al teclear, y «Descartar» lo quita y devuelve las cifras guardadas.

## 55. Ocho cambios de uso: fecha ganada, la pestaña como tabla, el año que viene, un solo desglose, actividades desde Actividades con filtros, y Configuración para todos (29 de octubre de 2026)

**Decisión del negocio:** un lote de ocho correcciones y ampliaciones. Dos cambian reglas de
negocio y se razonan aparte; las demás son de uso y se anotan para que se sepa qué se decidió.

### Las dos reglas nuevas

**La fecha ganada se corrige después de cerrar.** `editarOportunidad` rechaza una cerrada con
razón (RN-18): si una ganada se pudiera editar, bastaría cambiarle el importe después. Pero la
fecha de cierre real es otra cosa: es lo que mide el avance de cuota (§10.2), y la gente la marca
tarde —se ganó el viernes, se registró el lunes— o la trae de Pipedrive con la fecha real. Por eso
existe `cambiarFechaGanada`, aparte: solo mueve `actualCloseDate`, exige que esté **ganada** y
propietario u oficina, y deja `CAMBIAR_FECHA_GANADA` en la bitácora con antes y después (INV-09).
Se ve en «Datos de la oportunidad» como «Fecha ganada», en blanco mientras no esté ganada, y se
corrige en el sitio como el cierre estimado. **Supuestos:** no puede ser futura (nada se gana
mañana); **sí** puede ser anterior a la creación en el CRM, porque lo importado se ganó antes de
existir aquí. El mismo día no escribe ni anota, como el cierre estimado (§49).

**Gerencia administra a su equipo.** `ADMINISTRAR_USUARIOS` se concede a `GERENTE_PAIS` en la
matriz (migración `gerencia_administra_usuarios`, aplicada en desarrollo y en producción el
29-oct-2026; verificado leyendo la celda y el historial de migraciones). A quién puede administrar lo decide `administraUsuario` (`lib/domain/userAccess`,
puro, con pruebas): vendedores y preventas de sus países, ni otro rol ni otro país, porque dar de
alta a un administrador o mover a alguien a otra oficina sería ampliar el alcance de quien lo hace.
El lector (`lib/scope/usuarios`) le muestra a quienes operan en alguno de sus países —ahí aparecen
Dirección y Administración, que operan en todos—, y la fila de quien no administra no trae
«Editar». El formulario solo le ofrece los roles y países que puede asignar. Al editar se comprueba
a quien es hoy **y** a quien quedaría: ni ascender fuera del equipo ni cambiar de oficina. Dirección
no tiene el permiso en la matriz; si se le concede, administra como Administración.

### Lo demás

- **Configuración, no Administración.** La ruta es `/configuracion` (la vieja redirige). Es de todo
  rol: pipelines y catálogos son el vocabulario del sistema y los consulta cualquiera; Usuarios la ve
  quien tiene `ADMINISTRAR_USUARIOS`; Roles y permisos, solo Administración, por rol y no por
  permiso, porque un permiso para editar permisos se quitaría a sí mismo (§40); Política comercial,
  quien tiene su permiso. Desapareció el aviso de «solo lectura» (§41).
- **Usuarios se filtra por estado y rol** en la URL (`estado=activos|inactivos`, `rol=` repetido),
  aplicado en el lector **después** del alcance.
- **La pestaña Actividades del detalle es la tabla de P-07**, con sus estados y su lápiz, sin la
  línea de la oportunidad, que sería repetir el título. Las notas y el resultado ya no se leen en la
  pestaña: se abren con el lápiz, como en Actividades.
- **El selector de año de Objetivos ofrece siempre el en curso y el siguiente**, además de los que
  ya tienen cuota, de menor a mayor: las cuotas del año que viene se fijan antes de que empiece.
- **Un solo molde para los desgloses.** `PanelDeDesglose` (`components/ui`): franja de resumen
  arriba y una tabla con la misma anatomía —principal con dos líneas y enlace, una nota, cifras a la
  derecha, total si hay— para el embudo del pipeline y las gráficas de Análisis. En Análisis los
  encabezados son genéricos («Oportunidad · Detalle · Valor») porque la cifra cambia por gráfica:
  importe, margen, días.
- **Nueva actividad desde Actividades.** El mismo composer sin `opportunityId`: el primer campo es la
  oportunidad, buscada por nombre, folio o cuenta entre las **abiertas** al alcance del rol y de la
  oficina activa (`oportunidadesParaAgendar`, que recorta y nunca amplía, §16). Al elegirla cambian
  la zona y los responsables, porque son los del país de esa oportunidad (§20). Sin oportunidad
  elegida, el campo lo dice. Sin ninguna abierta al alcance, el botón no se ofrece.
- **Filtros de Actividades**: estado, tipo, oportunidad y lapso, en la URL. El lapso cambia **qué se
  lee**: sin él, pendientes de cualquier fecha más hechas en dos semanas; con él, lo que empieza
  dentro del rango, hecho o pendiente. Los otros tres recortan en memoria después del alcance
  (`filtrarAgenda`, puro, con pruebas), como la bandera de riesgo: el estado se calcula (INV-11). En
  la semana no hay lapso, y al pasar a ella se suelta. Las opciones de oportunidad salen de lo que se
  está viendo. Los indicadores de arriba siguen a tipo y oportunidad; el estado no les aplica porque
  cada uno ya es un estado.

**Costo de volver:** la fecha ganada es un servicio y un campo; quitar a Gerencia de la matriz es
una celda (y `administraUsuario` queda sin efecto para nadie); el resto es interfaz.

Dónde vive: `lib/domain/opportunity.ts` (`cambiarFechaGanada`), `lib/domain/opportunityField.ts`
(`fechaGanadaDe`), `lib/domain/userAccess.ts`, `lib/domain/usuario.ts`, `lib/scope/usuarios.ts`,
`lib/scope/agenda.ts` (`oportunidadesParaAgendar`, el rango del tablero), `lib/domain/agenda.ts`
(`filtrarAgenda`), `lib/scope/objetivos.ts`, `components/ui/PanelDeDesglose.tsx`,
`components/actividades/FiltrosDeActividades.tsx`, `components/admin/FiltrosDeUsuarios.tsx`,
`components/oportunidad/ComposerDeActividad.tsx`, `app/(app)/configuracion/`,
`app/(app)/actividades/page.tsx`, `prisma/seed/permisos.ts`,
`supabase/migrations/20261029100000_gerencia_administra_usuarios.sql`. Pruebas: `userAccess.test.ts`
(10), `agenda.test.ts` (4 de `filtrarAgenda`), y en integración `usuarios` (5 de Gerencia y
filtros), `cierre` (3 de la fecha ganada), `objetivos` (el año siguiente), `agenda` (el rango y las
oportunidades para agendar). Verificado en navegador: el composer elige una de Colombia y la hora
pasa a Bogotá con sus responsables; las pastillas navegan conservando lo aplicado; los dos desgloses
tienen la misma tabla.

## 56. El popup de desglose toma el ancho de su tabla (29 de octubre de 2026)

**Decisión del negocio:** los desgloses —el embudo del pipeline y las gráficas de Análisis— a
veces abrían con la tabla recortada y scroll horizontal. Se pidió que el popup se adapte al ancho
de la tabla para que, en la medida de lo posible, no haga falta desplazarse.

**Lo que se hizo.** `Panel` gana un tercer ancho, `contenido`: el `<dialog>` nativo ya mide
`fit-content`, y `w-full` lo anclaba a su máximo. Con `contenido` el panel **crece con lo que
tiene dentro**, desde el ancho de `lg` (48 rem, para que una tabla corta no deje un panel enano)
hasta el viewport menos los márgenes. `PanelDeDesglose` lo usa; los formularios siguen con sus
anchos fijos. El scroll horizontal del envoltorio de la tabla se queda como **respaldo** para
ventanas más angostas que la tabla: en una de 820 px el panel se detiene en el viewport y la
tabla se desplaza, que es mejor que recortarla.

Medido con la maqueta: una tabla de 838 px abre en un panel de 888 px sin scroll a 1 440 y a
1 100 px de ventana; a 820 px el panel mide 788 px y la tabla desplaza. El composer de actividad
sigue en 768 px.

**Costo de volver:** una palabra en `PanelDeDesglose`.

Dónde vive: `components/ui/formulario.tsx` (`Panel`, `ancho="contenido"`),
`components/ui/PanelDeDesglose.tsx`.

## 57. Los filtros de Actividades se muestran con un botón, cerrados al entrar (29 de octubre de 2026)

**Decisión del negocio:** la fila de filtros de Actividades (§55) ocupaba espacio siempre. Se
pidió el mismo trato que el pipeline: un botón que los muestra y los oculta, cerrados por omisión.

**Lo que se hizo.** `BarraDeHerramientas` ya hacía exactamente eso para el pipeline (§31), así que
pasó de `components/pipeline` a `components/ui` y ganó un `id` para la fila de filtros, uno por
pantalla. Actividades la usa con la vista y el responsable arriba, el botón de filtros, «Nueva
actividad» a la derecha, y las pastillas abajo. Que los filtros se vean es estado de pantalla, no de
la URL: lo que se aplica sigue en la URL (INV-10). Con filtros aplicados y ocultos, el botón lleva
el punto: el recorte sigue ahí aunque no se vea.

Verificado en la maqueta: nacen ocultos, el punto aparece solo con filtros aplicados y ocultos, un
toque muestra las cuatro pastillas y otro las oculta; cada barra apunta a su propia fila.

**Costo de volver:** devolver la fila a la página.

Dónde vive: `components/ui/BarraDeHerramientas.tsx`, `app/(app)/actividades/page.tsx`.

## 58. Prospectos: un pipeline propio antes de la oportunidad (9 de noviembre de 2026)

**Decisión del negocio:** Marketing capta prospectos desde varios canales, los valida y califica y
los asigna a un vendedor, que los acepta o rechaza y, si procede, los convierte en un contacto con
una oportunidad. Se construyó como módulo propio —`/prospectos`— con los patrones de Oportunidades.
Spec en `docs/superpowers/specs/2026-11-09-prospectos-design.md`; plan en
`docs/superpowers/plans/2026-11-09-prospectos.md`. Cuatro decisiones del negocio, tomadas el mismo
día: rol Marketing, etapas fijas, CSV para importar y exportar, y el SLA en la política comercial.

### Las reglas que no estaban en el spec

**Un rol nuevo: `MARKETING`.** Capta, valida, califica, asigna, descarta e importa prospectos.
**No ve oportunidades ni objetivos**: su alcance de oportunidades es vacío a propósito (un caso
explícito en cada `switch` por rol, no una omisión), ve todas las cuentas como todos (§29), las
personas que posee o le comparten, y sus actividades y las de los prospectos de sus países. En el
menú, Oportunidades y Objetivos aparecen solo con algún permiso de ver oportunidades: eso lo decide
la matriz, no el rol. Tres permisos nuevos: `VER_PROSPECTOS` (todos menos Preventa; el vendedor ve
los asignados), `GESTIONAR_PROSPECTOS` (Marketing, Gerencia, Dirección, Administración) y
`CONVERTIR_PROSPECTO` (ventas y Gerencia; Marketing no, porque convertir abre una oportunidad).

**Etapas como valores fijos, excepción razonada a INV-13.** El invariante pide etapas como datos
para el pipeline de oportunidades, porque ahí la configuración cambia por país y por negocio. Las
nueve etapas de un prospecto —Nuevo, En validación, Contactado, Calificado, Asignado, Aceptado,
Rechazado, Convertido, Descartado— tienen cada una comportamiento propio: Asignado exige vendedor,
Aceptado y Rechazado los decide ventas, Convertido y Descartado son terminales y solo llegan por su
servicio. Son como `OpportunityStatus`, no como `Stage`. La tabla de transiciones es pura
(`lib/domain/leadStages.ts`) y tiene prueba; Rechazado solo vuelve a Asignado (reasignar) o se
descarta.

**El SLA de primer contacto vive en la política comercial** (`leadFirstContactSlaHours`, 24 horas
corridas por omisión, por país; INV-05). El estado —cumplido, en tiempo, por vencer bajo el 25 %
del plazo, vencido— se calcula al leer (INV-11), nunca se guarda. Una actividad hecha, o llegar a
Contactado, sella `contactedAt` y lo apaga.

**Convertir reutiliza lo que existe.** La cuenta por nombre sin distinguir mayúsculas, la persona
por correo dentro de esa cuenta (o por nombre si no hay correo); lo que no existe se crea con el
vendedor como propietario. La oportunidad la abre `crearOportunidad`: mismo folio, misma compuerta,
mismo propietario válido. Las actividades del prospecto reciben la oportunidad y conservan `leadId`.
Desde Aceptado convierte el asignado o quien gestiona; desde Calificado o Asignado solo quien
gestiona, saltándose la aceptación. **Riesgo conocido:** cuenta y persona van en una transacción, la
oportunidad en la suya y el cierre del prospecto en otra; si la última fallara, la oportunidad
existiría sin el prospecto marcado. Es fallo de base, no de regla, y un segundo intento encontraría
cuenta y persona ya hechas.

**Las actividades de un prospecto no van al calendario de Microsoft 365** en esta entrega: el
adaptador de Graph recibe una oportunidad. Tampoco preguntan por el siguiente paso (§12.4): un
prospecto sin agenda no es una oportunidad abandonada, y el indicador «sin seguimiento» ya lo dice.

### Lo que se construyó

- **Modelo:** `Lead` con folio `PRO-AAAA-NNNNN` (contador propio), `LeadStageTransition`,
  `Activity.leadId`, catálogos `LeadChannel`, `LeadCampaign`, `LeadDiscardReason`. Migraciones
  `rol_marketing` (el enum, en su propio archivo) y `prospectos` (tablas, RLS deny-all, permisos con
  su matriz de seis roles, catálogos). Aplicadas en desarrollo; **en producción quedaron pendientes:
  el ensayo las listó, y aplicarlas pide la aprobación de quien opera**.
- **Alcance:** `lib/scope/leads.ts`. Vendedor → asignados; Marketing y Gerencia → sus países;
  Dirección y Administración → todo; Preventa → nada. La oficina activa recorta.
- **Pantalla:** lista con casillas y asignación masiva, kanban con arrastre nativo, detalle lateral
  en la URL (`p=<id>`) con actividades, información e historia, cinco indicadores sobre la lista
  acotada, filtros en la URL (etapa, canal, campaña, vendedor, ingreso, míos, buscador), cerrados al
  entrar como en el pipeline. Importar en dos pasos (revisión fila por fila, luego solo las válidas)
  y exportar lo que se ve.
- **Pruebas:** transiciones, SLA, acceso, métricas, folio, CSV, validación de importación
  (unitarias); alcance, alta, asignación, descarte, actividades, conversión e importación
  (integración, `tests/integracion/prospectos.test.ts`). Maqueta en navegador de tabla, kanban,
  alta, filtros, detalle, conversión e importación.

**Costo de volver:** el módulo es aditivo; quitarlo es quitar la carpeta, el rol y las tablas. Lo
que toca lo existente es pequeño: el caso `MARKETING` en los alcances, `leadId` en actividades,
el SLA en la política y el composer que admite `leadId`.

**Corrección del mismo día (9-nov-2026):** la pantalla pinta el alta dos veces —en la barra y en el
estado vacío— y los dos paneles compartían el `id` del formulario; el botón del pie enviaba el
formulario cerrado y «no pasaba nada». Regla que queda: **un panel que puede montarse más de una vez
en la misma página toma su `id` de `useId`**, también el de sus campos. Aplica a los cinco paneles de
prospectos (alta, importar, asignar, descartar, convertir); asignar y descartar se montan a la vez en
la tabla y en el detalle. La prueba de acciones (`tests/integracion/prospectos-acciones.test.ts`)
cubre desde entonces la capa que faltaba: la acción con el `FormData` tal como viaja del formulario.

**Ajustes del 9-nov-2026, tarde:** Prospectos va antes que Oportunidades en el menú (es el inicio del
flujo). El detalle dejó de ser una columna lateral: es un **popup** (`PopupDeProspecto` sobre `Panel`)
que sigue viviendo en la URL (`p=<id>`), así que el enlace se comparte y cerrarlo navega sin el
parámetro. La fila entera de la lista lo abre (`FilaEnlazada`, §49) y la tarjeta del kanban también.
Dentro, «Editar» abre el panel con los datos del prospecto —todo menos el país y el vendedor— para
quien gestiona; usa `editarProspectoAccion`.

**Pendiente:** calendario de Microsoft para actividades de prospecto; campañas editables desde
Configuración (hoy catálogo sembrado); actualizar `docs/plan-de-pruebas.md` con el bloque de
prospectos; dar de alta al usuario de Marketing en cada ambiente (el seed trae uno para desarrollo).

## 59. El vendedor entra en Asignado, la conversión se completa a mano y los avisos quedan encima (9 de noviembre de 2026)

**Decisión del negocio:** cuatro ajustes al módulo de Prospectos pedidos tras usarlo. Ninguno está
en el spec; los tres primeros son reglas nuevas y el cuarto es una corrección de la interfaz.

### El vendedor ve sus prospectos a partir de Asignado

Un prospecto que lleva el nombre de un vendedor pero sigue en Nuevo, En validación, Contactado o
Calificado **no es suyo todavía**: Marketing sigue decidiendo. La regla es pura —`etapasQueVe(rol)`
en `lib/domain/leadAccess.ts`— y la aplican tres lugares para que cuenten lo mismo: `leadScope`
(`assignedToId` **y** `stage in` desde Asignado), las columnas del kanban (al vendedor le quedan
Asignado y Aceptado) y las opciones del filtro de etapa. Los demás roles ven las nueve. Como el
alcance es por fila, al vendedor tampoco se le abre el detalle (`getLeadDetail` devuelve `null`).

### Convertir pide la cuenta, el contacto y la oportunidad, prellenados

Antes la conversión decidía sola: cuenta por nombre, persona por correo, y creaba lo que no
encontrara con los datos del prospecto tal cual. Ahora el panel tiene **tres bloques en un envío**:

- **Cuenta.** El lector `coincidenciasParaConvertir` busca la homónima (sin distinguir mayúsculas,
  en cualquier país como el homónimo de §29). Si existe, arranca elegida y anotada «existente»; si
  no, arranca como nueva con el nombre, el giro prellenado, el tipo (Prospecto por omisión) y la
  ciudad por completar. El mismo `Autocompletado` del alta permite elegir otra cuenta o crearla.
- **Contacto.** Con cuenta existente, un desplegable con sus contactos —los que la sesión alcanza
  por `personScope`, más la persona encontrada por correo aunque no la alcance, porque reutilizarla
  es lo que evita el duplicado— y «Nuevo contacto». Con cuenta nueva o contacto nuevo: nombre,
  cargo, correo, teléfono y rol en el comité, prellenados desde el prospecto. Cambiar de cuenta
  reinicia al contacto (reductor puro `estadoDeConversion`, con pruebas, como `estadoDeAlta`).
- **Oportunidad.** Lo de antes: nombre sugerido, pipeline del país, etapa de entrada, importe,
  cierre, tipo y propietario para quien reasigna.

El servicio `convertirProspecto` recibe `cuenta: {id} | {nueva}` y `persona: {id} | {nueva}` y
**vuelve a comprobar**: una cuenta nueva con el nombre de una que existe se rechaza con el dato
(«Ya existe la cuenta «X»: elígela en lugar de crearla»), una persona elegida tiene que ser de la
cuenta elegida, y el rol del comité tiene que estar en el catálogo. Lo que se crea es del vendedor
(propietario), como antes. La cuenta nueva toma su sede del país del prospecto.

Un prospecto convertido **sale de la vista** sin regla nueva: la lista y el kanban muestran por
omisión solo las etapas abiertas (§58) y Convertido es terminal; con el filtro de etapa se sigue
pudiendo ver y su detalle enlaza a la oportunidad.

### Marketing en su propia sección del menú

El menú lateral tiene tres secciones: **Marketing** (Prospectos), **Comercial** (Oportunidades,
Contactos, Productos, Actividades, Objetivos, Análisis) y **Sistema** (Configuración). Contactos y
Productos se recortan con el mismo permiso que Oportunidades (`VER_OPORTUNIDADES_PROPIAS` u
`OFICINA`), así que al rol Marketing le quedan Prospectos y Actividades, más Configuración, que es de
todo rol desde §55 (los catálogos de prospectos viven ahí). Las secciones vacías no se pintan. Como
siempre, ocultar un enlace no autoriza: `/contactos` y `/productos` siguen respondiendo a quien
escriba la URL; si hubiera que cerrarlos a Marketing, sería un permiso nuevo, no un `if` por rol.

### Los avisos se ven con un popup abierto

Un `Panel` es un `<dialog>` modal y vive en el **top layer** del navegador, por encima de cualquier
`z-index`; los avisos de Sileo se pintaban en el DOM normal y quedaban detrás del fondo oscurecido
(«Etapa actualizada» no se veía con el popup del prospecto abierto). La solución, sin librería nueva:
`Notificaciones` monta el `Toaster` dentro de una capa `popover="manual"`, que también va al top
layer, y `elevarCapaDeAvisos()` (`components/ui/avisos.ts`) la vuelve a mostrar antes de cada aviso
y cuando `Panel` abre, porque el top layer ordena por llegada. Dos detalles que costaron:

- Ocultar y mostrar en el mismo tick **no reordena**: el navegador deja el elemento en el top layer
  hasta el siguiente frame (para animaciones de salida). Se vuelve a mostrar dos frames después.
- `document.elementFromPoint` **no sirve para probarlo**: fuera de un diálogo modal todo es inerte y
  el hit-test lo salta aunque esté pintado encima. La prueba es de píxeles (la palomita verde sale
  viva encima del fondo y apagada debajo); el mock la hace en `sonda3.cjs`.

Sin soporte de `popover` la capa es un `div` normal y nada cambia. Abrir el panel de convertir
desde la URL (`accion=convertir`) espera un tick antes de `showModal()`: los efectos de los hijos
corren antes que los del padre y el panel habría quedado debajo del popup del prospecto.

**Costo de volver:** la vista del vendedor es una línea en `etapasQueVe`; la conversión guiada es el
panel y el tipo de entrada del servicio (la versión automática vive en la historia); la capa de
avisos es un `div` con atributo y una función. **Pendiente:** lo de §58 (Graph para prospectos,
campañas editables, plan de pruebas, Marketing en PROD, migraciones de §58 en PROD).

## 60. Transcripción opcional en llamadas y videollamadas (10 de noviembre de 2026)

**Decisión del negocio:** una llamada o videollamada puede llevar su transcripción, si el vendedor la
tiene y quiere pegarla. Es opcional. No está en el spec. El motivo es posterior al CRM: un MCP leerá
esas transcripciones para que una IA las analice; por eso se guardan **tal cual**, sin resumir ni
tocar, y la estructura queda lista aunque el análisis todavía no exista.

**Qué se construyó.** Dos columnas y una regla:

- `ActivityType.hasTranscript` dice si el tipo la admite. Es **dato del catálogo, no nombre**
  (INV-13, el mismo molde que `DocumentType.isContract`): Llamada y Videollamada nacen con la marca
  en la migración y en la semilla; renombrarlos no la pierde y Administración puede verla en
  Configuración («Transcripción» junto al tipo). Marcar otro tipo es un `UPDATE`, no código.
- `Activity.transcript` guarda el texto, recortado de espacios. Vacío es «sin transcripción».
- `transcripcionValida(typeId, transcript)` en `lib/domain/activity.ts` es la regla, y la comparten
  el servicio de la oportunidad y el del prospecto: texto en un tipo que no la admite es
  `VALIDACION` en el campo `transcript` con el nombre del tipo, y no se escribe nada. Al editar se
  valida contra el tipo que **quedará**: cambiar una llamada con transcripción a «Correo enviado»
  exige quitarla antes.
- El composer muestra «Transcripción» solo cuando el tipo elegido la admite; al cambiar a otro
  desaparece. La edición abre con la guardada. En la pestaña Actividades, en la agenda y en el
  prospecto la fila la lleva **plegada** (`<details>`): es larga y lo que se busca en la fila es el
  asunto.
- **Nunca va al calendario de Microsoft 365.** El evento sigue llevando asunto y notas (F-605); la
  transcripción es del CRM.

**Qué no se decidió.** Quién puede leer la transcripción es hoy quien alcanza la actividad, sin
permiso aparte; si el negocio la considera sensible, es un permiso nuevo y un selector menos en los
lectores. Los lectores de listas la traen entera porque la fila la ofrece plegada y el lápiz la
necesita para editar; si las listas se vuelven pesadas, se mueve a un lector propio por actividad.
El análisis por IA (MCP) es otro incremento: aquí solo se captura.

**Costo de volver:** una migración que quita dos columnas y un campo en el composer.

## 61. Servidor MCP remoto: el CRM como herramienta de un cliente de IA (10 de noviembre de 2026)

**Decisión del negocio:** cada vendedor conecta su propio cliente de IA (Claude, ChatGPT, Copilot,
Claude Code) al CRM, le pide que analice una oportunidad con sus actividades y transcripciones (§60),
y guarda la recomendación en la base con sus fuentes. No está en el spec. Diseño en
`docs/superpowers/specs/2026-11-10-mcp-remoto-design.md`.

**Dos premisas del encargo que el repo no cumplía, y cómo se resolvieron.**

- El encargo pedía correr cada herramienta «con el cliente de Supabase bajo la sesión del usuario,
  para que las RLS actuales apliquen». **No hay políticas RLS**: todas las tablas tienen RLS
  habilitado y forzado y ninguna `CREATE POLICY`; es deny-all de respaldo. La autorización vive en
  `lib/scope` (INV-01) y el invariante de columnas (INV-02) no se expresa en RLS. Se tomó el camino
  A, aprobado: el token OAuth dice **quién es**, se arma la `Session` de siempre
  (`sesionDesdeClaims`, extraída de `getSessionResult` sin cambiar su comportamiento) y cada
  herramienta llama a los lectores existentes. Ninguna corre con más alcance que el usuario del
  token; nunca `service_role`. Escribir políticas RLS por rol sería una segunda fuente de verdad de
  autorización y no podría ocultar el costo: queda descartado, no pospuesto.
- Los ids son `cuid`, no `uuid`: `source_activity_ids` es `text[]`.

**Qué se construyó.**

- **Autorización.** Supabase Auth es el servidor OAuth 2.1 (PKCE y registro dinámico de clientes,
  que Claude, ChatGPT y Copilot exigen) y el CRM el *resource server*. El consentimiento lo
  hospeda el CRM en `/oauth/consent` (sesión de Entra ID de siempre; sin perfil, a `/sin-acceso`),
  con los alcances explicados en español (`lib/mcp/alcances.ts`). Los metadatos RFC 9728 están en
  `/.well-known/oauth-protected-resource` (y `…/mcp`); `/mcp` responde 401 con `WWW-Authenticate`
  hacia ellos. El middleware deja pasar `/mcp`, `/.well-known/` y `/oauth/consent` sin cookie: ahí
  la identidad es el bearer, o la pantalla conserva su consulta.
- **Token → sesión** (`lib/mcp/auth.ts`): JWT ES256 verificado con el JWKS del proyecto
  (`getClaims(jwt)`, en local), claim `client_id` obligatorio (un token de sesión del navegador no
  entra), perfil por `sesionDesdeClaims`. 401 sin token, inválido, vencido o sin `client_id`; 403
  con identidad pero sin perfil.
- **Alcances.** **Supabase Auth rechaza alcances propios** (verificado el 10-nov-2026 con el
  servidor OAuth encendido en desarrollo: `scopes_supported` del issuer es `openid profile email
  phone offline_access`, el registro dinámico acepta un cliente pero ignora su `scope`, y
  `/oauth/authorize?scope=crm:read` vuelve con `invalid_request · unsupported scope: crm:read`).
  Por eso **al servidor de autorización solo se le piden `openid email`** (`ALCANCES_DEL_SERVIDOR`):
  son los que están en los metadatos del recurso y en el desafío del 401; anunciar `crm:*` haría
  fallar la autorización de todo cliente que los pidiera. `crm:read` y `crm:write` siguen siendo la
  unidad en que cada herramienta declara lo que necesita: si un token los trajera, se exigen; como
  no los trae, **la puerta es la matriz de permisos y el alcance por rol**, que son la autorización
  real, y el registro de llamadas lo deja escrito (`scopes: []`). La pantalla de consentimiento dice
  entonces, fija, qué podrá hacer el cliente en el CRM (consultar y guardar recomendaciones, con lo
  que la sesión permita) y después los alcances de identidad que Supabase pide.
- **Transporte.** `@modelcontextprotocol/sdk` 1.32.2, transporte web estándar sin estado en
  `app/mcp/route.ts`: un `McpServer` por request, respuesta JSON, sin Redis. `GET` y `DELETE`
  responden 405. Se descartó `mcp-handler`: su 1.x fija versiones viejas del SDK y su 2.x exige
  zod 4.
- **Datos.** `OpportunityInsight` (`opportunity_insights`): cada guardado es **una fila nueva**,
  nunca `update`; payload validado, `sourceActivityIds`, modelo, quién y cuándo. `McpToolCall`
  (`mcp_tool_calls`): registro de acceso de **toda** llamada, también rechazadas y con error
  (`OK | RECHAZADO | ERROR`, parámetros, oportunidad, duración, mensaje devuelto), fuera de la
  transacción y sin tumbar la respuesta si falla. `GUARDAR_RECOMENDACION` en `AuditLog` en la
  misma transacción que el insert (INV-09); la Bitácora lo muestra como «Recomendación guardada»
  en el grupo de cambios. Migración `20261110120000_mcp_insights`, RLS forzado sin políticas como
  las demás. Lectores: `lib/scope/insights.ts` (`listInsights`, con el alcance de la oportunidad) y
  `lib/scope/mcp.ts` (un lector por «pantalla», y el MCP es una).
- **Herramientas** (`lib/mcp/servidor.ts`; esquemas Zod en `lib/mcp/esquemas.ts` como fuente única:
  de ahí el SDK deriva el JSON Schema, valida la entrada y **valida la salida con esquemas estrictos**,
  así que una clave de costo que se colara haría fallar la respuesta antes de salir):
  `buscar_oportunidades` (etapa por nombre, responsable por nombre o correo, importes, rango con
  `campo_fecha` obligatorio, texto; 25 por página, cursor opaco; reusa `parseFilters` + `toWhere`
  del pipeline), `obtener_oportunidad` (ficha, MEDDIC, hitos, banderas calculadas, total de
  actividades, recomendaciones previas), `listar_actividades` (descendente, cursor por fecha e id,
  extracto de 200 caracteres, nunca el contenido), `obtener_nota` (notas, resultado y transcripción
  completas) y `guardar_recomendacion`. **Costo, utilidad y margen nunca salen por el MCP**, ni con
  `VER_COSTO`: los DTO de `lib/mcp/dto.ts` no los toman y una prueba lo verifica.
- **`guardar_recomendacion`** (`lib/domain/insight.ts`, devuelve `ResultadoAccion`): el servidor
  valida, no el modelo. Esquema (riesgos y huecos 0–10, acciones 1–10, descripción ≤ 300, cita ≤ 500,
  resumen ≤ 600; `estado = { etiqueta: SALUDABLE | EN_RIESGO | CRITICA | SIN_INFORMACION, resumen }`),
  oportunidad al alcance («no existe o no está a tu alcance», sin confirmar cuál), **permiso de
  escritura: propietario o Gerencia** (`puedeEditarOportunidad`; Preventa lee y no escribe), y las
  fuentes (`lib/domain/insightFuentes.ts`, puro): cada `activity_id` citado existe al alcance, es de
  **esa** oportunidad (si es de otra al alcance, dice de cuál), y **la cita aparece textual** en
  asunto, notas, resultado o transcripción (espacios normalizados, sin distinguir mayúsculas). Todos
  los problemas juntos, con índice (`riesgos.2.fuente.activity_id`) y qué hacer distinto.
- **Contrato de error hacia el agente** (`lib/mcp/resultado.ts`): `isError` con un texto que dice
  qué falló, un problema por línea, y cierra con qué hacer. Una excepción se registra como `ERROR`
  y devuelve un mensaje genérico sin detalles. Un cursor corrupto se rechaza, no reinicia la
  página en silencio.
- **Pruebas.** Puras (esquemas, cursor, DTO contra los esquemas de salida y sin costo, fuentes,
  texto de falla, alcances) y de integración: servicio con sus rechazos, lectores por alcance y
  paginación, bearer con tokens ES256 firmados en la prueba (`tests/integracion/mcp-tokens.ts`,
  llaves inyectadas con `usarLlavesDePrueba`, que solo existe bajo `NODE_ENV=test`), y la ruta de
  punta a punta con JSON-RPC (`tools/list`, `tools/call`, 401 con desafío, alcance insuficiente,
  registro de llamadas, metadatos).

**Qué no se decidió.** Dónde se **ve** una recomendación en la interfaz: hoy solo en la Bitácora
como evento; la pestaña «Recomendaciones» es otro incremento y `listInsights` ya está. Quién revoca
un cliente: en el panel de Supabase (Authentication → OAuth Server), no en el CRM. Límites de tasa:
no hay; el registro de llamadas permite medir antes de decidir.

**Qué falta para usarlo.** (1) ~~Encender *OAuth 2.1 Server* en el proyecto de Supabase~~ Hecho en
desarrollo el 10-nov-2026 (Authentication → OAuth Server: encendido, registro dinámico permitido,
ruta de autorización `/oauth/consent` sobre el Site URL `https://avattar-crm-test.vercel.app`, sin
barra final porque Supabase concatena); en producción con aprobación. (2) ~~Verificar los alcances~~
Verificado: no viajan (arriba). (3) Desplegar esta rama en `avattar-crm-test`: el consentimiento vive
donde apunta el Site URL, y hoy ese despliegue no tiene `/oauth/consent`. El servidor MCP puede correr
en otro origen, incluso local: el token lo verifica contra el mismo JWKS. (4) `MCP_RESOURCE_URL` con
el origen público si el servidor corre detrás de un proxy. (5) Aplicar la migración en producción
junto con `rol_marketing`, `prospectos` y `transcripcion_de_actividad`. El cliente de prueba que
verificó los alcances se registró y se borró desde la terminal con la API de administración.

**Costo de volver:** una migración que quita dos tablas y un enum, un valor de `AuditAction` y un
tipo de evento de bitácora, la carpeta `lib/mcp`, `lib/scope/mcp.ts`, `lib/scope/insights.ts`,
`lib/domain/insight*.ts`, `lib/audit/mcp.ts`, `lib/auth/perfil.ts` (volvería a `session.ts`), dos
rutas, la pantalla de consentimiento y tres excepciones del middleware. El flujo existente no
cambió.

## 62. Agente de análisis: la ficha de estado que escribe Claude (11 de noviembre de 2026)

**Decisión del negocio:** además del MCP (§61), el CRM lleva dentro un agente que, pocos minutos después
de cada cambio en una oportunidad abierta, lee todo lo que el CRM sabe de ella y escribe una **ficha de
estado** con etiqueta, resumen, riesgos, acciones y huecos, cada riesgo y acción con la actividad que lo
sostiene y la cita textual. Se ve en la pestaña «Análisis» del detalle y su etiqueta en la tarjeta y en la
tabla. No está en el spec. Diseño en `docs/superpowers/specs/2026-11-11-agente-de-analisis-design.md`.
Elecciones del usuario: en lote pocos minutos después del cambio; Claude Opus 5.5; solo abiertas; pestaña
más estado en la tarjeta.

**Lo que el negocio debe confirmar.** Los datos de la oportunidad —notas, resultado y transcripción de
actividades, nombres de cuenta y contactos, importes, MEDDIC— **viajan a la API de Anthropic** cada vez
que se analiza. Nunca viaja costo, utilidad ni margen. Es una decisión de datos del negocio, no técnica:
queda aquí hasta que el Director la confirme. Mientras tanto, sin `ANTHROPIC_API_KEY` el agente está
apagado y la pestaña lo dice.

**Qué se construyó.**

- **Marca.** Los servicios que mutan una oportunidad dejan `Opportunity.analysisDueAt = ahora + espera`
  dentro de su transacción (`marcaDeAnalisis()` fundida en el `update` que ya hacen, o
  `programarAnalisis(tx, id)`): crear, cambiar etapa, editar (incluye reasignar y preventa), reabrir,
  registrar y editar actividad, MEDDIC, hitos (guardar, quitar, marcar), documentos (subir, quitar) y
  cotización (abrir, guardar línea, guardar cambios, quitar línea: la marca va en el espejo del neto).
  Una ráfaga de cambios corre la fecha y produce un solo análisis. **Ganar o perder borra la marca**: una
  cerrada conserva su última ficha y no se vuelve a analizar. La espera es operativa, no de negocio:
  `ANALISIS_ESPERA_MINUTOS`, 3 por omisión.
- **Barrido.** `GET /api/analisis/barrido` con `Authorization: Bearer <CRON_SECRET>` (la convención de
  Vercel Cron; `vercel.json` lo programa cada 2 minutos, lo que exige plan Pro: en Hobby los crons son
  diarios, y la misma ruta la puede llamar pg_cron). Toma hasta 10 abiertas vencidas sin arriendo
  vigente, las arrienda con un `updateMany` condicionado (dos barridos no toman la misma; un arriendo de
  más de 10 minutos se considera abandonado) y las analiza una por una; `maxDuration` 300. El middleware
  deja pasar `/api/analisis/` sin cookie.
- **«Analizar ahora».** Quien edita la oportunidad (`puedeEditarOportunidad`, solo abiertas) adelanta la
  marca a ahora y reinicia los intentos; la acción lanza el barrido de esa sola oportunidad con `after()`
  al responder, y la pestaña muestra «En cola» o «Analizando…».
- **La llamada** (`lib/agente/`): `@anthropic-ai/sdk` 1.5.0, `claude-opus-5-5`, pensamiento adaptativo
  con esfuerzo `medium` explícito, streaming con `finalMessage()`, `fallbacks: "default"` con la beta
  `server-side-fallback-2026-07-01`, prompt del sistema con `cache_control`. `Analista` es una interfaz;
  `analistaClaude()` la implementa y las pruebas inyectan uno falso. El **expediente** (`expediente.ts`,
  puro) es lo mismo que ve el MCP: ficha, etapa y tiempos, MEDDIC, hitos, cotización por líneas sin costo,
  banderas calculadas, las últimas 30 actividades con notas, resultado y transcripción (recortada a
  12 000 caracteres) y el análisis anterior. Una prueba verifica que el texto no nombra costo, utilidad ni
  margen (INV-02): la ficha la lee el vendedor.
- **La salida es el mismo esquema que `guardar_recomendacion`** (`lib/agente/salida.ts`: `Analisis`
  derivado de `GuardarRecomendacion` sin `opportunity_id` ni `model`; `FORMATO_DE_SALIDA` es el JSON
  Schema que la API impone, solo formas, porque la salida estructurada no soporta límites de longitud).
  Después pasa por Zod y por `validarFuentes` (§61): cada cita debe aparecer en una actividad de esa
  oportunidad. Si no, se le devuelven los problemas al modelo **una sola vez**; si tampoco, es una falla.
- **Fallas.** `analysisError` guarda el motivo, `analysisAttempts` sube y `analysisDueAt` se corre 15 y
  luego 60 minutos; al tercer fallo seguido la marca se quita y la pestaña dice «No se pudo analizar»
  hasta el siguiente cambio o «Analizar ahora». Un éxito pone intentos en cero y borra el error.
- **Datos.** `OpportunityInsight.generatedById` pasa a opcional; `origin: InsightOrigin (MCP | AGENTE)`;
  `inputTokens` y `outputTokens` para medir el gasto. `AuditLog.byUserId` pasa a opcional: el agente no es
  un usuario; `GENERAR_ANALISIS` en la bitácora, visible como «Análisis actualizado · En riesgo» con
  «Agente de análisis» como quién. Migración `20261111100000_agente_de_analisis` aplicada en desarrollo
  con diff vacío; las llaves foráneas conservan `Restrict`.
- **Pantalla.** `components/oportunidad/FichaDeAnalisis.tsx` (servidor) y `AnalizarAhora.tsx` (cliente);
  la pestaña va segunda, después de Resumen; las versiones anteriores se pliegan. `TarjetaOportunidad` y
  `TablaOportunidades` muestran la pastilla del último análisis (`lib/agente/etiquetas.ts`: Saludable
  verde, En riesgo lima, Crítica coral, Sin información gris); `opportunityCardSelect` trae solo el
  `payload` de la fila más reciente.
- **Pruebas.** Puras: `salida` (claves alineadas con el JSON Schema, límites), `espera`, `expediente`
  (sin costo, orden, recorte, análisis anterior). Integración: la marca por servicio
  (`analisis-programar`), el analista falso (`analisis-agente`: guarda con origen, tokens y bitácora sin
  usuario; corrige una vez; falla con espera; agota intentos; esquema inválido; arriendo), la ruta sin
  secreto y con el agente apagado (`analisis-ruta`). Nada llama a la API real.

**Costo estimado.** Unos 20 mil tokens de entrada y 2 mil de salida por análisis: alrededor de US$0.12
con Opus 5.5. Con 100 oportunidades abiertas y dos cambios al día cada una, unos US$25 al día en el peor
caso. Los tokens quedan en cada fila para medir antes de decidir un tope.

**Qué no se decidió.** El tope de gasto (se mide primero). Notificar al vendedor cuando una ficha pasa a
Crítica. Analizar prospectos. Un cierre final con lecciones al ganar o perder (se descartó: solo abiertas).

**Qué falta para usarlo.** `ANTHROPIC_API_KEY` y `CRON_SECRET` en Vercel (desarrollo primero; producción
con aprobación), confirmar que el proyecto está en plan Pro para el cron cada 2 minutos, aplicar la
migración en producción junto con las cuatro pendientes, y la confirmación del Director sobre los datos
que viajan a Anthropic.

**Costo de volver:** una migración que quita cuatro columnas de `opportunities`, tres de
`opportunity_insights` y el enum, y vuelve obligatorios `generated_by` y `by_user_id` (solo si no hay filas
del agente); `lib/agente`, `lib/scope/agente.ts`, `lib/domain/fichaDeAnalisis.ts`, la ruta, `vercel.json`,
dos componentes, la pestaña y la pastilla, y las marcas en los nueve servicios (una línea cada una). El
MCP y la Bitácora no cambian.

## 63. Análisis con IA a demanda, con permiso en la matriz y aviso de tokens (11 de noviembre de 2026)

**Decisión del negocio** (enmienda a §62, el mismo día): el análisis **no es automático**. Nada corre solo: un
usuario con el permiso lo pide desde el detalle con «Analizar con IA», y solo en ese momento se gasta un
token. El motivo es el consumo: analizar cada oportunidad tras cada cambio multiplicaba las llamadas sin
que nadie las hubiera pedido.

**Qué cambió respecto a §62.**

- **Sin cron, sin barrido, sin reintentos.** Se quitaron `vercel.json`, la ruta `/api/analisis/barrido`,
  `CRON_SECRET`, `ANALISIS_ESPERA_MINUTOS`, la excepción del middleware y la espera creciente. Un fallo se
  muestra en la pestaña («No se pudo analizar: motivo») y quien pulsó decide si vuelve a intentar.
- **La marca cambió de significado.** Los nueve servicios que mutan una oportunidad siguen dejando una fecha,
  pero ahora es `Opportunity.lastChangedAt`: cuándo cambió por última vez (`marcaDeCambio()` fundida en el
  `update` que ya hacen, o `anotarCambio(tx, id)`). Cerrar también la deja. Sirve para una sola cosa: saber si
  hay algo nuevo que analizar.
- **Permiso `ANALIZAR_CON_IA` en la matriz** (`permissions` y `role_permissions`, migración de datos
  `20261111150000_analisis_a_demanda`, como `permiso_crear_oportunidad`): encendido por omisión para Vendedor,
  Gerencia, Dirección y Administración; apagado para Preventa y Marketing. Se edita desde Configuración como
  cualquier otro. **El botón lo decide la matriz, no el propietario**: quien tiene el permiso y alcanza la
  oportunidad abierta lo ve; sin el permiso, la acción rechaza con `AUTORIZACION` y nombra el MCP como camino.
- **El MCP no cambia.** Quien no tiene el permiso del botón sigue pudiendo analizar desde su cliente de IA;
  `guardar_recomendacion` guarda con su regla de propietario o Gerencia (§61) y la ficha se ve en la pestaña y
  en la tarjeta para todos los que alcanzan la oportunidad, con «desde un cliente de IA» como origen.
- **Aviso de tokens.** Si la última ficha (del agente o del MCP) es posterior a `lastChangedAt`, la acción
  devuelve `CONFIRMACION`: «Nada ha cambiado desde el análisis del 11 de noviembre, 10:20. ¿Analizar de todos
  modos?». El botón pasa a «Analizar de todos modos» con «Cancelar»; el segundo clic manda `confirmado`. Es el
  contrato de `ResultadoAccion` que ya usa el composer para cerrar sin siguiente paso. La fecha se formatea en
  la zona del país de la oportunidad.
- **Cuándo corre.** La acción toma el bloqueo «analizando» (`analysisStartedAt`, un `updateMany` condicionado:
  dos pulsaciones no lanzan dos llamadas; un bloqueo de más de 10 minutos se considera abandonado) y lanza la
  llamada con `after()` al responder: la pantalla no espera 30 a 90 segundos a Claude. La pestaña dice
  «Analizando…» y se refresca sola cada 5 segundos (`RefrescoPeriodico`) hasta que llega la ficha o el error.
  Una segunda pulsación mientras tanto es `CONFLICTO`.
- **Bitácora.** `GENERAR_ANALISIS` lleva como `byUserId` a quien pulsó el botón: la ficha la escribió el agente
  (`origin: AGENTE`, `generatedById` nulo), pero la pidió una persona. `byUserId` sigue siendo opcional en el
  esquema por si vuelve un disparo sin usuario.
- **Datos.** `analysis_due_at` → `last_changed_at` (inicializada con `updated_at` para no avisar en falso),
  `analysis_leased_at` → `analysis_started_at`, fuera `analysis_attempts` y su índice; `analysis_error` queda.
  Migración aplicada en desarrollo con diff vacío.

**Lo que sigue pendiente de §62:** la confirmación del Director sobre los datos que viajan a Anthropic, y
`ANTHROPIC_API_KEY` en Vercel. Ya no hace falta plan Pro ni cron.

**Costo de volver a lo automático:** reactivar el barrido es volver a tener una fecha «vence en» y un
programador; el código de §62 está en la historia de git del 11-nov. Lo demás (expediente, analista,
validación, ficha, pestaña, pastilla) es común a los dos modos.

## 64. La ficha de análisis: diagnóstico y cuatro cuadrantes, y la pestaña primero (12 de noviembre de 2026)

**Decisión del negocio:** la pestaña «Análisis» es la primera del detalle de una oportunidad y la que se abre
por omisión («Resumen» sigue en `?p=resumen`). La ficha deja de ser «resumen, riesgos, acciones, huecos» y pasa
a ser un **diagnóstico** y **cuatro cuadrantes** en viñetas: Fortalezas (arriba a la izquierda), Riesgos (arriba
a la derecha), Siguientes pasos basados en tareas pendientes y reuniones (abajo a la izquierda) y
Recomendaciones (abajo a la derecha).

**Qué cambió.**

- **Un solo esquema para el agente y el MCP** (`GuardarRecomendacion` en `lib/mcp/esquemas.ts`, del que deriva
  `Analisis`): `estado { etiqueta, diagnostico }`, `fortalezas`, `riesgos` y `siguientes_pasos` con fuente
  obligatoria (activity_id y cita textual verificada), y `recomendaciones` (al menos una) con fuente opcional:
  `null` cuando es algo por averiguar. `acciones` y `huecos` desaparecen: lo que conviene hacer y lo que falta
  saber son recomendaciones. Los clientes MCP reciben el esquema nuevo en `tools/list`; la descripción de la
  herramienta lo explica.
- **Siguientes pasos citan lo comprometido**: el prompt los saca de las actividades pendientes (el asunto sirve de
  cita) y de los acuerdos en reuniones y llamadas; si no hay nada, la lista queda vacía y se dice en las
  recomendaciones.
- **Arregla un caso**: con `SIN_INFORMACION` el esquema anterior exigía una acción con cita aunque no hubiera
  actividades; ahora basta una recomendación sin fuente.
- **`validarFuentes` recorre las cuatro listas** (`LISTAS_CITABLES`, `idsDeFuentes`) y salta los puntos sin
  fuente. En la salida estructurada, la fuente de una recomendación es `anyOf [fuente, null]`.
- **Las fichas guardadas no se reescriben**: `lib/agente/ficha.ts` (`leerFicha`, puro) las lee en las dos
  formas. De la anterior, el resumen es el diagnóstico y acciones y huecos son recomendaciones (los huecos sin
  cita). Lo usan la pestaña y el expediente (el «análisis anterior» que lee el modelo).
- **Pantalla.** Diagnóstico en un bloque arriba; abajo una cuadrícula de 2×2 con un filo de color por cuadrante
  (verde, coral, azul, lima) y viñetas del mismo color; cada punto con cita muestra la cita y «Ver actividades».
  En una pantalla angosta los cuadrantes se apilan en el mismo orden.
- **Bitácora**: `GUARDAR_RECOMENDACION` y `GENERAR_ANALISIS` cuentan `fortalezas`, `riesgos`, `siguientesPasos`
  y `recomendaciones`.
- De paso: el aviso «Nada ha cambiado…» usaba `bg-alerta/10`, y `alerta` no tiene canal RGB, así que Tailwind
  descartaba la clase en silencio; pasó a `lima`, que sí lo tiene.

**Costo de volver:** el esquema y su JSON Schema, `validarFuentes`, el prompt y la pestaña; `leerFicha` seguiría
leyendo las dos formas.

**Nota a §62 (12-nov-2026).** Una llave de Anthropic creada a nivel organización responde 400 («not scoped to a
workspace») si la llamada no lleva `anthropic-workspace-id`. Lo recomendado es crear la llave dentro de un
workspace; si se usa una de organización, `ANTHROPIC_WORKSPACE_ID` hace que `analistaClaude` mande el encabezado
(`lib/agente/cliente.ts`, puro y con prueba).

**Corrección a §64 (12-nov-2026): el MCP publicaba los cuadrantes como `$ref`.** Con los cuatro cuadrantes, los
esquemas Zod de `riesgos`, `siguientes_pasos` y la fuente de `recomendaciones` eran la misma instancia que los de
`fortalezas`, y el SDK publica una instancia repetida como `$ref` a la primera (`#/properties/fortalezas/items`).
claude.ai no resolvía esa referencia: veía esos cuadrantes sin forma y `guardar_recomendacion` rechazaba lo que
mandaba, con errores que parecían contradecir al esquema. Pasaba también, sin efecto visible, con `desde`/`hasta`
de `buscar_oportunidades` y las fechas de las salidas. Regla: en `lib/mcp/esquemas.ts` todo esquema que se repite
se construye con una función (`fuente()`, `conFuente()`, `fecha()`, `fechaIso()`), y `lib/mcp/servidor.test.ts`
falla si alguna herramienta publica un `$ref`. El agente no cambia: su `FORMATO_DE_SALIDA` es JSON escrito a mano,
y `Analisis` sigue derivando de `GuardarRecomendacion`, así que MCP y agente siguen con la misma forma.

## 65. Aviso de costo antes de analizar con IA (13 de noviembre de 2026)

**Qué se pidió.** Al pulsar «Analizar con IA», una leyenda que diga que se procesará con IA y que generará un
costo aproximado de $0.08 USD a la organización.

**Qué se construyó.** El primer clic ya no llama al servidor: abre una franja con la leyenda y «Cancelar» /
«Analizar». Si el servidor responde `CONFIRMACION` porque nada cambió desde la última ficha (§63), ese aviso se
suma a la franja, encima de la leyenda, y el botón pasa a «Analizar de todos modos». El monto y el texto viven en
`lib/agente/costo.ts` (`COSTO_APROXIMADO_USD`, `leyendaDeCosto`), puro y con prueba.

**Supuestos.** El $0.08 lo dio el negocio y es una estimación fija, no un cálculo: no lee los tokens reales de
`OpportunityInsight`. No es un umbral (INV-05) porque ninguna regla decide con él; por eso vive en código y no en
la política comercial. Es una excepción pedida a §41 (sin textos descriptivos): el aviso informa de un costo antes
de incurrirlo, como el de «nada cambió».

**Costo de cambiar.** El monto: una constante. Calcularlo con los tokens de las fichas anteriores: un lector en
`lib/scope/agente.ts` y la tarifa por millón de tokens en la base.

## 66. La matriz de permisos sin permisos que nada consulta (23 de noviembre de 2026)

**Qué se pidió.** Revisar qué permisos de Configuración › Roles y permisos se usan de verdad y quitar los que no.

**Qué se encontró.** Diecisiete permisos. Once hacen lo que dice su nombre. Seis no:

| Permiso | Hallazgo | Decisión |
|---|---|---|
| Autorizar descuento | Ninguna pantalla ni regla lo consultaba; las autorizaciones están fuera del alcance | Sale |
| Exportar con costo | No existe exportación de oportunidades ni de cotizaciones | Sale |
| Ver oportunidades propias | Solo mostraba el menú; el alcance lo decide el rol. Quitarlo escondía el menú y dejaba entrar por enlace | Sale; el menú lo decide `veOportunidades` (todos menos Marketing, el mismo corte que `lib/scope/opportunities`) |
| Ver oportunidades de la oficina | No amplía lo que se ve: significa «actúa como Gerencia» (reasignar, editar las de otros, elegir propietario al convertir) | Se llama «Gestionar oportunidades de la oficina» |
| Editar catálogos | Gobierna productos y cuotas; la pestaña Catálogos es de solo lectura | Se llama «Editar productos y cuotas» |
| Editar política comercial | Solo muestra la pestaña de solo lectura; no hay edición | Se llama «Ver política comercial» |

**Cómo.** Los códigos de los renombrados no cambian: solo `name` y `description` en la base. La migración de
datos `20261123100000_permisos_sin_uso` borra las tres filas y sus celdas; aplicada en desarrollo, en producción
pendiente de aprobación. `PERMISOS_CON_TOPE` quedó vacío y `limitFor` salió (no tenía llamadores); la columna
`limit_value` y la celda de tope de la matriz quedan dormidas. Las acciones de bitácora `AUTORIZAR_DESCUENTO` y
`EXPORTAR_CON_COSTO` salieron de `AuditAction`. Lo prueba `lib/domain/catalogoDePermisos.test.ts`.

**Costo de volver.** Reinsertar el permiso con sus celdas (la definición está en la historia de
`prisma/seed/permisos.ts`) y devolverlo a `PermissionCode`; para el descuento, además, su código en
`PERMISOS_CON_TOPE`. Las autorizaciones de descuento, si vuelven, traen su permiso con ellas.

## 67. La política comercial muestra solo lo que una regla lee (23 de noviembre de 2026)

**Qué se pidió.** Revisar qué datos de Configuración › Política comercial siguen aplicando y quitar los que no.

**Qué se encontró.** Diez datos por país. Cinco gobiernan algo; cinco no, y uno que sí gobierna no aparecía:

| Dato | Hallazgo | Decisión |
|---|---|---|
| Autoriza Gerencia / Autoriza Dirección (`discountThresholdMgmt`, `discountThresholdDir`) | Ninguna regla los lee; las autorizaciones de descuento están fuera del alcance | Salen de la pantalla |
| SLA de autorización (`approvalSlaHours`, Q-09) | Sin autorizaciones no hay nada que medir | Sale de la pantalla; Q-09 queda dormida |
| Cobertura sana (`healthyCoverageMin`) | Nada la lee; Objetivos pinta la cobertura con su propio corte | Sale de la pantalla |
| MEDDIC para ganar (`meddicMinToWin`) | Desde §25 ganar no exige MEDDIC; solo se mostraba, aquí y como «Marcar ganada» en el panel MEDDIC, prometiendo un requisito que no existe | Sale de la pantalla y del panel |
| MEDDIC para cierre, MEDDIC para compromiso, impuesto, inicio de año fiscal, zona horaria | Los leen la compuerta de etapa, el pronóstico «Compromiso», la cotización, los lapsos y las actividades | Se quedan |
| Primer contacto de prospectos (`leadFirstContactSlaHours`, §58) | El SLA de prospectos lo lee y la pantalla no lo mostraba (INV-05: todo umbral debe verse) | Entra |

**Cómo.** Solo pantalla: `configuracionDePolitica` selecciona los tres de `CommercialPolicy` que se leen y la prueba
de contrato de `tests/integracion/configuracion.test.ts` exige exactamente esos. Las columnas siguen en la base con sus
valores, sin migración. `componentesFaltantesParaGanar` (`lib/domain/meddic.ts`) sigue con su prueba y sin llamadores.

**Costo de volver.** Agregar el campo al `select` y a la prueba de contrato, y su `Umbral` en la pestaña. Si vuelve el
MEDDIC para ganar como requisito, además la llamada en `marcarGanada` y el umbral en `PanelMeddic`.

## 68. Canales y campañas de prospectos se administran desde Configuración (25 de noviembre de 2026)

**Qué se pidió.** Administrar los canales (agregar, eliminar) y las campañas (crear, eliminar) de Prospectos. §58 lo
había dejado pendiente: «campañas editables desde Configuración (hoy catálogo sembrado)».

**Decisión.**

- **Dónde y quién.** Pestaña **Configuración › Prospectos**, con dos bloques, Canales y Campañas. La ve y la usa quien
  tiene `GESTIONAR_PROSPECTOS` (Marketing, Gerencia, Dirección, Administración según la matriz); no se agregó permiso
  nuevo. El dominio vuelve a comprobarlo: sin el permiso es `AUTORIZACION`.
- **«Eliminar» es desactivar** (MD-05, como el resto de catálogos). La fila se queda atenuada con cuántos prospectos la
  usan y se puede reactivar. Lo inactivo sale del alta, la edición y la importación CSV.
- **Los filtros de Prospectos conservan los inactivos** (marcados «(inactivo)» / «(inactiva)»): desactivar una campaña
  no vuelve imposible buscar sus prospectos.
- **Un prospecto conserva al editarse el canal o la campaña inactivos que ya tenía**; elegir otro inactivo es
  `VALIDACION`. Antes de §68 ese guardado fallaba aunque nadie tocara el campo (`catalogosValidos` con `vigentes`, y
  `conservandoActual` agrega la opción al `<select>`).
- **Renombrar** entra en el alcance, para corregir erratas sin desactivar y volver a crear. La campaña además cambia de
  canal; el canal es opcional y, si se elige uno nuevo, debe estar activo. Desactivar un canal deja vivas sus campañas.
- **Homónimo:** el nombre se guarda sin espacios sobrantes y se compara sin mayúsculas; el error nombra el existente. El
  índice único resuelve la carrera y se reporta igual.
- **Bitácora:** cada alta, renombre, cambio de canal y (des)activación escribe `EDITAR_CATALOGO` con entidad
  `LeadChannel` o `LeadCampaign` en la misma transacción (INV-09), solo con lo que cambió; un guardado sin cambios no
  escribe.

**Cómo.** `lib/domain/leadCatalog.ts` (servicio y reglas puras con prueba), `catalogosDeProspectosParaAdministrar` y
`canalesParaFiltrar`/`campanasParaFiltrar` en `lib/scope/leads.ts`, cuatro acciones en `configuracion/acciones.ts`,
`components/admin/CatalogoDeProspectos.tsx`. Sin migración: las columnas `active` ya existían.

**Costo de volver.** Quitar la pestaña y las acciones; los catálogos vuelven a ser del seed. Si el negocio quiere borrar
de verdad los que nunca se usaron, es un `delete` condicionado a `usos = 0`, contra MD-05: pregunta para el negocio.

## 69. Actividad del prospecto hecha con un clic, y la plantilla en Excel (25 de noviembre de 2026)

**Qué se pidió.** En Prospectos: marcar como hecha una actividad sin tener que entrar a ella, y que la plantilla de
importación pueda ser Excel.

**Decisión.**

- **El círculo de estado se pulsa** (solo en la ficha del prospecto; la pantalla de Actividades y las oportunidades
  quedan como estaban, «de momento»). Pendiente → hecha; hecha → pendiente, para deshacer un clic sin abrir el panel. Lo
  ve quien ya puede editar la actividad (quien gestiona o el asignado); para los demás sigue siendo informativo.
  `marcarActividadDeProspecto` es la misma edición con `{ hecha }`: primer contacto, paso a Contactado y acumulados.
- **Regla nueva: una actividad agendada para después que se marca hecha queda hecha ahora** (`realizadaEn` en
  `lib/domain/agenda.ts`). Antes, la edición tomaba la hora agendada y dejaba la «última actividad» en el futuro. Aplica
  a la edición de actividades de prospecto; la de oportunidades no se tocó.
- **La plantilla es `.xlsx` por omisión** (`?formato=csv` sigue dando la de antes): hoja «Prospectos» con cabecera y
  ejemplo, teléfono con formato de texto, y listas desplegables de País, Canal y Campaña hasta la fila 1000, armadas con
  los catálogos activos al descargar (hoja oculta «Listas»).
- **Importar acepta `.xlsx` y `.csv`.** Excel se lee como las mismas filas de texto que `parseCsv` (`leerXlsx`) y pasa
  por la misma `validarFilas`: los números (teléfono, puntaje) sin notación científica, el correo que Excel vuelve enlace
  como su texto, las filas vacías del final fuera. Un `.xlsx` ilegible es `VALIDACION` con el campo del archivo.
- **Dependencia nueva: `exceljs`**, solo de servidor (`lib/domain/xlsx.ts`, el Route Handler y la acción).

**Costo de volver.** Marcar: quitar `MarcarActividad` y la acción; `realizadaEn` puede quedarse. Excel: la ruta vuelve
a CSV, el `accept` del panel también, y `exceljs` sale de `package.json`.

## 70. Producción en la VPS de Avattar, con Supabase autoalojado (25 de noviembre de 2026)

**Qué se pidió.** Publicar el CRM en la VPS de Avattar, como AVTR Tempo, en lugar de Vercel y del Supabase en la nube.

**Decisión (B · todo en la VPS).**

- **App:** imagen Docker standalone (`Dockerfile`, Node 22, `output: "standalone"` solo con `BUILD_STANDALONE=1`),
  `compose.yaml` en el puerto 3132, en `/opt/avattar-crm`, detrás de Nginx Proxy Manager en `crm.avtr.solutions`.
- **Supabase:** autoalojado en `/opt/supabase-crm`, contenedores `supabase-crm-*`, Envoy en 8002 y
  `supabase-crm.avtr.solutions`. Postgres y pooler solo en `127.0.0.1`: la app llega por la red de Docker
  (`supabase-crm-db:5432`), sin pooler. `deploy/supabase/instalar.sh` lo arma desde la carpeta del de Tempo (misma
  versión oficial) con secretos nuevos y **llaves asimétricas ES256**, así que `getClaims` y el MCP siguen validando en
  local. La app usa la llave publicable donde iba la anon y la secreta donde iba la service role.
- **Entrar solo con Microsoft:** registro por correo, teléfono y anónimo apagados. El servidor OAuth 2.1 del MCP
  (§61) va encendido con consentimiento en `/oauth/consent`. El perfil se liga por correo, así que los usuarios no
  se migran: entran con Microsoft y se encuentran.
- **Publicar:** `deploy/deploy.sh` (calcado del de Tempo) trae el commit, construye, **respalda la base si hay
  migraciones pendientes**, las aplica con su anotación en `supabase_migrations.schema_migrations` (la crea si falta)
  y regresa a la versión anterior si la app no queda sana. `.github/workflows/ci.yml` corre lint, tipos,
  `pnpm test:unit` (sin integración ni el escenario §15, que leen la base real) y build; `deploy.yml` publica `main`
  cuando CI pasa, con prueba de humo (`/login`, `/salud`, `POST /mcp` → 401).
- **Catálogos y administradores:** servicio `herramientas` de `compose.yaml` (perfil, no arranca solo) para
  `db:seed:catalogos` y la prueba de «al día».
- **El Supabase en la nube de producción no se toca** hasta validar la VPS; apagarlo es otra decisión.

**Hallazgo al publicar (26-nov):** `db:seed:catalogos` aceptaba `--dry-run` sin implementarlo: el «ensayo» escribía.
Pasó dos veces —en el Supabase de producción en la nube el 23-nov y en la VPS el 26-nov— y en ambas la corrida real
escribió lo mismo un minuto después, así que el estado final no cambió. Desde hoy el ensayo lee, valida, dice qué haría
y sale sin escribir (probado en la VPS con un administrador ficticio que no llegó a la base). De paso, `--admin` acepta
`MARKETING`, que faltaba desde §58.

**Dos ajustes del primer ingreso (26-nov).** (1) El callback daba **502**: las cookies de sesión no cabían en el búfer de
encabezados de Nginx; se agrandan en el proxy de `crm.avtr.solutions` (OPERACION.md §2.1). (2) Después redirigía a
`https://0.0.0.0:3132`: detrás del proxy, el servidor standalone ve `request.url` con su host interno. Las URLs que la app
arma para sí misma (callback, salida, metadatos del MCP) salen de `origenPublico` (`lib/origen.ts`): `APP_URL` si está, el
origen del request si no (`pnpm dev`). Nunca de `Host` ni `X-Forwarded-Host`, que manda el cliente.

**Documentos de más de 1 MB (26-nov).** Al revisar la subida antes de usarla en producción: el documento viaja en el
FormData de una Server Action, y Next corta por omisión las acciones en 1 MB y el middleware en 10 MB, muy por debajo
de los 25 MB que acepta `subirDocumento`. No era de la VPS: pasaba igual en `pnpm dev`. `next.config.ts` fija los dos en
26 MB y `tests/arquitectura/limites.test.ts` los compara con el tope del dominio. Los demás tramos sobran: Nginx Proxy
Manager 2000 MB, Storage 50 MB, bucket sin límite propio.

**Cómo se opera:** `docs/OPERACION.md`.

**Costo de volver.** La nube sigue intacta: apuntar las variables de la app a ella y publicar en otro lado. Los
archivos de Docker no afectan `pnpm dev`.

## 71. El puntaje de un prospecto sale de una rúbrica (27 de noviembre de 2026)

**Qué se pidió.** Que el puntaje se asigne en En validación o Contactado con un checklist, para que salga de algo
concreto y no sea un número arbitrario.

**Decisión** (diseño: `docs/superpowers/specs/2026-11-27-rubrica-de-prospectos-design.md`).

- **Checklist de sí o no con peso por criterio**; el puntaje es la suma de los pesos marcados.
- **Criterios y pesos en Configuración › Prospectos**, editables como hoja completa: los activos **suman siempre 100**
  (INV-05: ningún peso en el código). Eliminar es desactivar (MD-05). Lo administra `GESTIONAR_PROSPECTOS`.
- **Se califica en En validación y Contactado**, desde la pestaña «Calificación» del detalle, por quien gestiona el
  prospecto. Calificar otra vez reemplaza; `CALIFICAR_PROSPECTO` en la bitácora con el puntaje antes y después.
- **Solo informa**: no abre ni cierra ninguna etapa.
- **Un puntaje dado no se mueve** al cambiar la rúbrica: cada criterio se guarda con el nombre y el peso de ese
  momento (`LeadScoreItem`).
- **Sale el puntaje tecleado**: del alta, de la edición, de la plantilla y de la importación (una columna «Puntaje»
  en un archivo viejo se ignora).

**Supuestos para corregir si no aplican:** el vendedor asignado no califica; los puntajes tecleados antes de §71 se
quedan sin detalle por criterio.

**Migración:** `20261127100000_rubrica_de_prospectos` (aplicada en DEV; en la VPS la aplica la próxima publicación,
con respaldo previo, §70).

**Costo de volver.** Devolver el campo «Puntaje» a los formularios y a la importación; las tablas de la rúbrica
pueden quedarse.

## 72. El CRM se instala como app en el teléfono (27 de noviembre de 2026)

**Qué se pidió.** Que el CRM se pueda usar como PWA en dispositivos móviles, con el ícono de la app (PNG de 1024 sin
esquinas redondeadas).

**Decisión.**

- **Manifiesto** (`app/manifest.ts`, servido en `/manifest.webmanifest`): «CRM Avattar» / «CRM», abre en `/` en modo
  `standalone`, tema y fondo `#0E1D35` (el del ícono, para que el arranque no destelle).
- **Íconos desde `public/marca/icono-app.png`**: «any» 192 y 512 **con esquinas redondeadas** y fondo transparente
  (escritorio y lanzadores que no recortan); «maskable» 512 a sangre completa (Android pone su máscara; el arte ya cabe en
  la zona segura del 80 %); `app/apple-icon.png` 180 opaco y cuadrado (iOS redondea solo y no acepta transparencia);
  favicon redondeado (`app/icon.png`, `app/favicon.ico`; antes daba 404).
- **Metadatos**: `appleWebApp` (título «CRM», barra de estado negra), `themeColor` y `viewport`.
- **El middleware no intercepta `/manifest.webmanifest`**: el navegador lo pide sin cookies y una redirección a /login
  vuelve la app no instalable sin error visible. Lo vigila `tests/arquitectura/pwa.test.ts`.
- **Sin service worker**: ni Chrome ni Safari lo exigen para instalar, y una caché en un CRM muestra datos viejos. Modo
  sin conexión o notificaciones push serían otra decisión.

**Fuera de alcance:** que cada pantalla sea cómoda en un teléfono. El menú lateral ya cede a `NavegacionAngosta` bajo
`lg`, pero tablas, kanban y paneles se diseñaron para escritorio.

**Costo de volver.** Borrar `app/manifest.ts` y los íconos; nada depende de ellos.

## 73. La pantalla de inicio de sesión con la marca Avattar (27 de noviembre de 2026)

**Qué se pidió.** Rediseñar `/login` según una imagen de referencia, con el logo y los colores de la marca.

**Decisión.** Fondo sólido `#0E1D35` (el del ícono y del tema de la PWA, §72), sin ondas;
tarjeta blanca de 26 rem con el logo AVATTAR azul arriba (220 px), el ícono de la app junto al nombre «CRM Avattar», el botón marino
«Entrar con Microsoft», un separador con escudo y el recuadro «¿No tienes acceso? Solicita tu acceso a Administración.»; «Work smart.» azul y chico en su
franja al pie, con ondas claras a la izquierda que no lo tocan. Logos originales de marca-avattar en `public/marca/`
(`avattar-azul.png`, `work-smart-azul.png`, reducidos a tamaño web). El comportamiento no cambia: redirección a
Microsoft, errores del callback y aviso de sesión cerrada. Revisado en Edge a 1440 y a 390 px de ancho.

**Pendiente:** el título en la referencia usa Clash Display; la app sigue en Montserrat porque la fuente solo puede vivir
en repositorios privados de Avattar, y el CRM se copia también a un repo personal para Vercel.

## 74. Los colores de la app son los de AVATTAR v4 (27 de noviembre de 2026)

**Qué se pidió.** Revisar que las pantallas respeten los colores de la marca.

**Hallazgo.** Los tokens salían del manual 2024 (§13 del spec); la regla de marca dice que manda el sistema de diseño
AVATTAR v4. Mismos colores con valores distintos, y algunas reglas de v4 que la app no sigue.

**Decisión (opción A: solo valores).** `globals.css` toma los de v4: azul `#5DA7E6` (antes `#62A8E5`), marino `#365072`,
fucsia `#CC27B0`, coral `#FF595A`, fondo oscuro `#0E1D35` (antes `#0E1726`; barra lateral y navegación), `panel`
`#F4F7FB` y `banda` `#EAF1F9` como superficies suaves; canales RGB, anillo de foco y sombras derivados con ellos. La paleta
de Análisis y el inicio de sesión dejan de llevar hex propios; el manifiesto y el `themeColor` leen `FONDO_OSCURO` de
`lib/marca.ts`. `tests/arquitectura/marca.test.ts` fija los valores de v4 y amarra cada copia en hex a su token.

**Fuera, por decisión (opción B, para después):** texto en `tinta` `#2D2A26`; grises cálidos (`tinta-suave`, `linea`);
sin sombras; `exito` y `alerta` de v4; el lima de los estados (v4 no lo tiene; el dorado `#CDDE00` es solo de íconos);
«Work smart.» en las pantallas internas; Clash Display (pendiente: confirmar que el repo personal de Vercel es privado).

## 75. La barra lateral con la marca Avattar (27 de noviembre de 2026)

**Qué se pidió.** Rediseñar el menú lateral según una imagen de referencia (expandido y contraído).

**Decisión.** Encabezado con el ícono de la app enmarcado, «CRM Avattar» y «Avattar IT Solutions», y el botón para
contraer; secciones con su título en mayúsculas espaciadas; rubros más altos, el activo con fondo `blue-900`, texto en
negritas e ícono azul; contadores en pastilla (azul en el activo, `blue-900` en los demás, coral si el pendiente tiene
reloj). Al pie, **«Alcance» es el selector de oficina** (MX · CO · CL, la activa en azul): sale de la barra superior,
que lo conserva solo bajo `lg`, donde esta barra no se muestra; con una sola oficina no se pinta. Debajo, avatar con
iniciales, nombre, rol y el botón de cerrar sesión (POST a `/auth/signout`). Contraída: solo iconos, líneas cortas entre
secciones, el activo en un cuadro, los contadores como punto (el número en `aria-label`) y el avatar. Revisado en Edge.

**Diferencias con la referencia, a propósito:** el nombre es «CRM Avattar» (§73), no «Avattar CRM»; el avatar lleva
iniciales en lugar de un ícono genérico; el contador de un pendiente con reloj sigue en coral.

## 76. Modo oscuro, elegido desde el menú de usuario (27 de noviembre de 2026)

**Qué se pidió.** Un modo oscuro que se pueda elegir desde las opciones del usuario.

**Decisión.** «Tema» en el menú de usuario con **Claro · Oscuro · Sistema** (este sigue al sistema operativo). Por
omisión, Claro. Se guarda en la cookie `crm-tema` (`lib/preferencias.ts`: `COOKIE_TEMA`, `TEMAS`, `temaDe`) y el layout raíz
pinta `<html data-tema>` desde el servidor, sin destello; elegir cambia el atributo al instante y escribe la cookie, sin
viaje al servidor (`components/ui/SelectorDeTema.tsx`).

**Colores: el tema oscuro de AVATTAR v4**, sobre los mismos alias semánticos (`texto-*`, `superficie-*`, `borde`): página
`#0E1D35`, tarjetas `#162A4A`, sutil `#1B3358`, tinte `#24406E`, texto `#EEF3FA`, tenue `#9DB0C9`, bordes `#3B557A` y
`#3D6496`, éxito `#7BE0C3`, texto sobre acento `#0E1D35`, sombras más profundas y `color-scheme: dark`. Recharts se
ajusta por CSS (ejes, rejilla y leyendas). Cuatro alias nuevos para lo que antes usaba la escala cruda: `texto-suave`,
`texto-enlace`, `texto-marcador` y `superficie-apagada` (en claro valen lo mismo que antes); 31 usos crudos pasaron a
semánticos en 18 archivos. La barra lateral lleva borde derecho para separarse del fondo. El inicio de sesión no cambia.

**Regla para lo que sigue:** un color nuevo en una pantalla va por alias semántico, no por la escala (`navy-*`, `gray-*`):
la escala no cambia de tema. `tests/arquitectura/tema.test.ts` exige que el oscuro redefina cada alias y que «Sistema» diga
lo mismo que «Oscuro».

## 77. La paleta del modo oscuro: cinco niveles de luminosidad (27 de noviembre de 2026)

**Qué se pidió.** Primero renovar los tonos del Pipeline en oscuro con una paleta dada; después, aplicarla a toda la app
en modo oscuro. Sin tocar la barra lateral, los componentes ni las medidas.

**Decisión.** Fuera de v4 por petición explícita, el tema oscuro (§76) toma: fondo `#0B192B`, encabezado `#10233D`,
tarjetas y KPI `#142D49`, columnas y superficies sutiles `#193654`, tarjetas de Kanban `#203E60`, bordes `#2C4C6D`, texto
`#FFFFFF`, secundario `#A9BED4`, enlace `#7FB9EB`; acento `#5DA7E6` y los colores de estado sin cambio. Los alias
semánticos llevan esos valores; el encabezado (`.barra-superior` en `BarraSuperior`) y las tarjetas de los tres tableros
(`.tablero-kanban` en `TableroKanban`, `KanbanDeProspectos` y `VistaKanban`) toman su propio nivel. La barra lateral usa la
escala `navy-*` (`#0E1D35`) y no cambia; el inicio de sesión tampoco. La primera versión, solo para /oportunidades
(contenedor `.vista-pipeline`), se retiró. `tests/arquitectura/tema.test.ts` fija los niveles en «Oscuro» y en «Sistema».

**Pendiente:** el control «Kanban · Tabla…» seleccionado conserva su estilo general, no azul.

## 78. Usar el CRM en el teléfono: barra superior, menú y mover sin arrastrar (27 de noviembre de 2026)

**Qué se pidió.** Tras el diagnóstico a 390 px, los pasos 1 a 3: barra superior y buscador, navegación, y mover de etapa
sin arrastrar.

**Decisión.**

- **Barra superior** (`BarraSuperior`): bajo `lg`, margen de 16 px y solo título, lupa y avatar; el nombre junto al avatar
  se oculta. **El buscador** (`BuscadorGlobal`) es una lupa que abre el mismo campo y los mismos resultados cubriendo el
  renglón de la barra (`absolute inset-0` sobre el encabezado: un `fixed` quedaba encerrado en su capa, debajo de la
  navegación); se cierra con la ✕, Escape, tocando fuera o al elegir. En escritorio no cambia.
- **Oficina activa en el teléfono:** dentro del menú de usuario (`lg:hidden`); en escritorio sigue en la barra lateral (§75).
- **Navegación** (`NavegacionAngosta`): en lugar de la tira horizontal cortada, una barra con botón de menú y la marca; el
  botón abre un panel lateral (`<dialog>` modal) con todas las secciones y sus contadores, como la barra lateral. Se
  cierra al navegar, con Escape o tocando el fondo. Recibe `secciones`, no la lista plana.
- **Mover de etapa sin arrastrar** (`MoverA`): un `<select>` nativo «Mover a…» bajo cada tarjeta de los Kanban de
  Oportunidades y Prospectos, solo con `pointer: coarse` (pantallas táctiles). Usa el mismo camino que soltar (`mover`),
  así que pasa por las mismas compuertas, avisos y panel de requisitos.

Revisado en Edge emulando un teléfono táctil de 390 px: barra, búsqueda, menú abierto y «Mover a…» enviando la acción.

**Pendiente del diagnóstico:** tablas como tarjetas en el teléfono (paso 4) y el margen de 16 px en el contenido de las
pantallas, más las etiquetas largas de los indicadores (paso 5).

## 79. Tablas como tarjetas en el teléfono y márgenes angostos (27 de noviembre de 2026)

**Qué se pidió.** Los pasos 4 y 5 del diagnóstico móvil (§78).

**Decisión.**

- **Bajo 768 px (`md`), tarjetas; desde 768 px, la tabla de siempre.** Se reutiliza la tarjeta del Kanban donde existe:
  - Pipeline en tabla (`TablaOportunidades`): `TarjetaOportunidad` con la etapa encima, que en la tabla era columna.
  - Prospectos (`TablaDeProspectos`): `TarjetaProspecto` con su casilla de selección (la asignación en grupo sigue) y su
    menú «…», y debajo la etapa y el primer contacto (este solo si el plazo corre o venció: cumplido se lee igual que la
    etapa «Contactado»).
  - Actividades (`VistaLista`): renglones apilados con asunto, estado y lápiz; tipo, fecha y horas; oportunidad y
    responsable. «Oportunidades sin próximo paso», también apilada, con «Agendar».
- **Márgenes:** el contenido de las 11 pantallas, sus esqueletos de carga, «sin acceso», el esqueleto de la barra y el
  estado vacío pasan a 16 px en el teléfono (`px-4 lg:px-8`); en escritorio siguen en 32 px.
- **Etiquetas de indicadores** (`StatTile`): menos espaciado y un punto menos en el teléfono; «Cierra en el trimestre»
  pasó de tres renglones a dos.

Revisado en Edge a 390 px: las tres pantallas sin desplazamiento horizontal.

**Queda con desplazamiento horizontal (dentro de su tabla):** Contactos, Productos, Objetivos, Configuración (matriz de
permisos y rúbrica), Análisis y la cotización. Son de consulta en escritorio; se adaptan si el uso en el teléfono lo pide.

## 80. El Pipeline en el teléfono: solo Kanban y Forecast (27 de noviembre de 2026)

**Qué se pidió.** En el teléfono, dejar en Oportunidades solo las vistas Kanban y Forecast, que son las que se ven bien.

**Decisión.** El selector de vista oculta «Tabla» y «Embudo» bajo 768 px: `ControlSegmentado` acepta `soloEscritorio`
en una opción (`max-md:hidden`) y el Pipeline lo marca en esas dos. Ningún otro control cambia. Un enlace guardado a
`?vista=tabla` o `?vista=embudo` abierto en el teléfono sigue mostrando esa vista (el servidor no sabe el ancho); la tabla
ya se ve como tarjetas (§79).

## 81. Contactos en tarjetas en el teléfono (27 de noviembre de 2026)

**Qué se pidió.** Adaptar a tarjetas las dos vistas de Contactos: Organizaciones y Personas.

**Decisión.** Como en §79, bajo 768 px tarjetas y desde 768 px la tabla de siempre.

- **Organizaciones:** cada tarjeta es un enlace a la ficha: nombre y tipo; giro y ciudad (o la sede) y «Estratégica»;
  propietario, abiertas con su monto y última actividad.
- **Personas:** nombre y cargo con sus acciones (editar y compartir, o «Solo lectura»); rol en el comité y empresa; correo
  y teléfono como enlaces `mailto:` y `tel:`; propietario y con quién se comparte. El bloque del propietario y el de las
  acciones se arman una vez (`duenoDe`, `accionesDe`) y los usan la tarjeta y la fila.
- **Corrección de paso (§58):** `EditarPersona` y `AccesoDePersona` armaban el id de su formulario con el id de la persona;
  montados dos veces (tarjeta y fila), el botón del pie habría enviado el formulario oculto. Ahora lo toman de `useId`.

Sin captura: la pantalla es de servidor y lee la base; revisar en `pnpm dev` con la ventana angosta.

## 82. Productos en tarjetas en el teléfono (27 de noviembre de 2026)

**Qué se pidió.** Adaptar también las tablas de Productos.

**Decisión.** Como en §79 y §81: bajo 768 px tarjetas, desde 768 px la tabla.

- **Catálogo:** nombre; SKU, familia y unidad; modelo de precio y precio de lista; con `VER_COSTO`, una franja con costo,
  margen y antigüedad del costo (INV-02: sin el permiso esos datos no llegan, y la tarjeta no los pinta). El lápiz de
  edición se arma una vez (`editorDe`) para la tarjeta y la fila.
- **Listas de precios:** producto, SKU y familia; estado (vigente, vencida, futura); precio, costo con `VER_COSTO` y vigencia.
- **De paso (§58):** `EditarProducto` toma el id de su formulario de `useId`, porque se monta dos veces.

Sin captura: la pantalla es de servidor y lee la base.

## 83. El teléfono sin Objetivos ni Análisis; Configuración solo con Usuarios (30 de noviembre de 2026)

**Qué se pidió.** Quitar Objetivos y Análisis del menú del teléfono, porque son de escritorio, y dejar en Configuración
solo la pestaña Usuarios, en tarjetas.

**Decisión.**

- **Menú:** un `Rubro` puede ser `soloEscritorio`; `NavegacionAngosta` (el ☰ bajo `lg`) no lo ofrece y oculta la sección
  que se queda vacía. Objetivos y Análisis lo son. La barra lateral de escritorio no cambia.
- **Configuración en el menú del teléfono:** abre en `?p=usuarios` (`hrefMovil`), y solo para quien tiene
  `ADMINISTRAR_USUARIOS`: sin el permiso no habría nada que ver ahí en el teléfono.
- **Pestañas:** una `Pestana` puede ser `soloEscritorio` (`max-md:hidden`); en Configuración lo son todas menos Usuarios.
  Si se llega a otra pestaña por URL en el teléfono, se ve un estado vacío que lleva a Usuarios (o a Actividades, sin el
  permiso) y el contenido se oculta.
- **Usuarios en tarjetas** bajo 768 px: avatar, nombre («tú»), correo y «Editar»; rol, países, vínculo con Microsoft y
  «Sin acceso» si aplica. El editor se arma una vez (`editorDe`) para tarjeta y fila.
- **De paso (§58):** `FormularioDeUsuario` toma el id de su formulario de `useId`, porque se monta dos veces.

**Qué no cambia.** Es solo presentación: las rutas `/objetivos`, `/analisis` y las pestañas siguen abiertas por URL para
quien tiene el permiso, y la autorización es la de siempre.

Sin captura: la pantalla es de servidor y lee la base.

## 84. «Nueva oportunidad» no hacía nada con el pipeline vacío (1 de diciembre de 2026)

**Qué pasó.** En producción no se podían crear oportunidades: «Crear oportunidad» no mostraba aviso ni llegaba al
servidor (el log quedaba limpio), y al reabrir el panel los campos aparecían en rojo. En los demás ambientes sí se podía.

**Causa.** Con el pipeline vacío, el alta se dibuja dos veces: en la barra y en el estado vacío (§46). Las dos copias
usaban el id fijo `alta-oportunidad`, y el botón del pie (`form="alta-oportunidad"`) enviaba la primera, oculta y
vacía: el navegador la detenía por los campos obligatorios sin poder mostrar el aviso, y los marcaba en rojo. Solo
producción tenía cero oportunidades; los otros ambientes no muestran el estado vacío. Es la regla de §58.

**Decisión.** `NuevaOportunidad` toma el id de su formulario de `useId`. `tests/arquitectura/formularios.test.ts`
rechaza cualquier `form="…"` fijo; quedan en una lista explícita los ocho de la ficha de la oportunidad (cotización,
cierre, edición, documentos, hitos, MEDDIC, reabrir), que se dibujan una sola vez. Si uno empieza a dibujarse dos
veces, sale de la lista y pasa a `useId`.

**Diagnóstico sin escribir en producción.** Log de la app, `prisma migrate diff` (vacío) y consultas de solo lectura a
pipelines, política comercial y matriz de permisos: todo en orden, cero oportunidades y cero cuentas.

## 85. «Sin actividad» solo cuando la oportunidad está abandonada (8 de diciembre de 2026)

**Qué se pidió.** Que la alerta «Sin actividad» no fuera tan sensible. Se encendía con cualquier abierta sin una actividad
futura agendada (lectura estricta de RN-10): toda recién creada y toda oportunidad cuya última cita ya pasó, aunque hubiera
habido contacto ayer.

**Decisión del negocio (8-dic-2026).** Se enciende solo si se cumplen las tres:

1. Nada agendado a futuro (`nextActivityAt` nulo o en el pasado).
2. Ninguna actividad **hecha** en los últimos N días (`lastActivityAt`), o nunca la hubo.
3. La oportunidad tiene más de N días de creada (`createdAt`).

N = 14 días, en la política comercial de cada país (`CommercialPolicy.noActivityAfterDays`, INV-05), visible en
Configuración › Política. Justo en N días todavía no alerta, como la estancada en su límite. Una cita vencida sin marcar
no cuenta como contacto. Se descartó la versión literal («solo si nunca tuvo actividad»): una oportunidad con una llamada
de hace seis meses no volvería a alertar.

**Dónde vive.** `explainRiskFlags` recibe `RiskThresholds` (los días de la etapa y los de la política); `umbralesDe` los
junta por país y `getNoActivityDays` (lib/policy) lee los de todos los países en una consulta. Lo usan el pipeline, la
ficha, Análisis (antigüedad y estancamiento), el agente (el umbral llega con el país del expediente: lib/domain no lee
la política) y el MCP. «Estancada» no cambia. La pregunta del siguiente paso al registrar una hecha (§19) tampoco.

**Migración.** `20261208100000_alerta_sin_actividad`: una columna con valor por omisión 14, compatible con la versión
anterior de la app. Aplicada en DEV y en QA el 8-dic-2026 (en QA junto con la de la rúbrica, §71, que faltaba); en los dos
ambientes `prisma migrate diff` contra el esquema sale vacío. La VPS la aplica al publicar, con respaldo previo.

**Corrección del mismo día.** Publicado, el pipeline reventó en los tres ambientes («Cannot read properties of
undefined (reading 'getTime')»): `opportunityCardSelect` no traía `createdAt`. TypeScript no lo atrapó porque el selector
es `Prisma.OpportunitySelect` a secas (lleva partes condicionales) y su tipo de resultado promete todos los campos.
Se agregó el campo y `lib/scope/selectors.test.ts` exige a la tarjeta todos los insumos de las banderas.

**Pendiente de verificar.** `tests/integracion/kanban.test.ts` cuenta las banderas del escenario §15 (6 oportunidades,
7 banderas) y la cifra puede cambiar con el criterio nuevo; la base de pruebas no tiene ese escenario sembrado.

## 86. Aviso de hidratación por extensiones del navegador (8 de diciembre de 2026)

**Qué pasó.** En desarrollo, la consola mostraba «A tree hydrated but some attributes of the server rendered HTML didn't
match» en `<html>`. El atributo distinto era `data-guidde-record-mount`: lo agrega la extensión Guidde (grabación de
pantalla) antes de que React hidrate. No era un defecto del CRM.

**Decisión.** `<html>` del layout raíz lleva `suppressHydrationWarning`. Solo silencia los atributos de esa etiqueta, un
nivel: un desajuste real en los hijos sigue avisando. `data-tema` llega del servidor (§76) y no se ve afectado.
`tests/arquitectura/tema.test.ts` lo exige.

## 87. «Conectar MCP» en el menú de usuario (14 de diciembre de 2026)

**Qué se pidió.** Un botón que muestre cómo conectar el servidor MCP (§61) desde Claude Code, Claude (claude.ai y
Desktop) y Codex, con la URL del ambiente donde se abre: producción, DEV, QA y local dan cada uno la suya.

**Decisión.**

- Vive en el menú de usuario, arriba de «Tema». Abre un panel con cuatro filas y «Copiar» en cada una: la URL del
  servidor, `claude mcp add --transport http <nombre> <url>`, la ruta de conectores de Claude con la URL, y
  `codex mcp add <nombre> --url <url>`.
- **La URL sale del ambiente, no de una constante** (`lib/mcp/conexion.ts`, puro y con prueba): `MCP_RESOURCE_URL`,
  luego `APP_URL` y, si no hay ninguna, el host y el protocolo del request, más `/mcp`. Es el mismo orden que
  `origenDe` en `lib/mcp/auth.ts`, así que la URL mostrada es la que el servidor anuncia en sus metadatos.
- **El nombre cambia por ambiente** para poder tener varios conectados en el mismo cliente: `crm.…` da `avattar-crm`,
  un host que empieza con `avattar-crm` conserva su etiqueta (`avattar-crm-qa`), otro host da `avattar-crm-<etiqueta>` y
  localhost da `avattar-crm-local`.
- **Solo lo ven los roles que ven oportunidades** (`veOportunidades`, §66): el MCP lee oportunidades y actividades, y
  Marketing no tiene nada que leer ahí. El layout no calcula la conexión para ellos y el menú no muestra el botón.
- El panel se monta **fuera** del `<dialog>` del menú: el menú no es modal y al cerrarse oculta a sus hijos, panel
  incluido.
- «Ver agentes conectados», que trae la referencia, se omitió: no existe una pantalla de clientes OAuth autorizados.
  Si se quiere, es un lector nuevo sobre los grants de Supabase Auth y otra decisión.

**Qué cuesta cambiarlo.** Mostrarlo a todo rol es quitar la condición en `app/(app)/layout.tsx`. Cambiar los nombres
es `nombreDeServidor` y su prueba.

## 88. El folio de la oportunidad es un número desde 4000 (15 de diciembre de 2026)

**Qué se pidió.** Dejar el folio `OPP-AAAA-NNNNN` y usar un identificador numérico simple, compatible con el CRM que
la organización usaba antes (sus ID llegan a ~3600). La serie del CRM nuevo empieza en 4000 para distinguirse, y las
oportunidades que ya existían se renumeran: la primera (`OPP-2026-00001`) pasa a 4000 y las demás le siguen.

**Enmienda.** INV-12 y RN-20 decían «consecutivo por año». Ahora es **consecutivo global**: no reinicia en enero.
Sigue siendo único e inmutable (no cambia al reabrir) y nunca sale de `count() + 1`. Esta migración es la única
excepción a la inmutabilidad, y queda anotada.

**Decisión.**

- `lib/domain/folio.ts`: `nextFolio(tx)` hace `UPDATE … RETURNING` sobre `opportunity_folio_counter`, una sola fila,
  dentro de la transacción del alta. Sin la fila, falla; no inventa un punto de partida. No es una secuencia de
  Postgres porque `nextval` deja huecos cuando el alta se revierte. El folio se queda como texto (`String @unique`):
  el buscador global lo compara con `contains`, como al nombre.
- La migración `20261215100000_folio_numerico`, en una transacción:
  - renumera las de formato OPP en el orden de su folio anterior (año, consecutivo), desde 4000, incluidas las
    borradas lógicamente;
  - escribe `CAMBIAR_FOLIO` en `audit_logs` por cada una, sin usuario, con el folio anterior y el nuevo. La
    bitácora lo muestra como «Folio: OPP-2026-00001 → 4000», y es el mapa para buscar por la referencia vieja o
    para revertir;
  - deja el contador en el folio más alto (3999 si no hay ninguna) y borra `folio_counters`;
  - falla sin cambiar nada si queda un folio que no sea numérico.
- Se aplica igual en todos los ambientes. En DEV la renumeración compacta los huecos que dejaron las pruebas. En la
  VPS la aplica `deploy/deploy.sh` al publicar, con un respaldo de la base antes de migrar.
- Los prospectos no cambian: siguen con `PRO-AAAA-NNNNN` y su propio contador.
- La siembra de DEV (§15) usa folios numéricos (`4417`…), y el contador nunca retrocede al sembrar.

**Vista previa en producción (15-dic-2026, solo lectura).** Nueve oportunidades, todas con formato OPP y sin huecos:
`OPP-2026-00001` a `00009` → 4000 a 4008. La siguiente alta toma el 4009.

**Qué cuesta cambiarlo.**

- Otro punto de partida: antes de aplicar, se cambia el 3999 en la migración. Ya aplicada, es una migración nueva
  que renumera desde `CAMBIAR_FOLIO`.
- Volver al formato anterior: el mapa inverso está en `audit_logs`, pero también hay que volver a poner el contador
  por año.

## 89. Correos de Outlook (.msg) como documentos (18 de diciembre de 2026)

**Qué se pidió.** En la pestaña Documentos del detalle de oportunidad, poder cargar correos descargados de Outlook,
que son archivos `.msg`.

**Decisión.**

- La lista blanca salió de `document.ts` a `lib/domain/formatoDeArchivo.ts`, que es puro y tiene pruebas. Agrega el
  `.msg` y conserva lo de antes: PDF, Office, PNG, JPEG, texto y CSV. Sigue sin aceptar HTML, SVG ni ejecutables.
- **El `.msg` se reconoce por su extensión.** El navegador toma el tipo del registro de Windows: con Outlook instalado
  manda `application/vnd.ms-outlook`, y sin él lo manda vacío o como `application/octet-stream`. Se acepta con
  cualquiera de esos tres; un `.msg` que declare otro tipo se rechaza. Siempre se guarda como
  `application/vnd.ms-outlook`.
- **El correo baja con su nombre original** (`download` en la URL firmada), porque el nombre en el bucket lleva
  versión y marca de tiempo. Los demás formatos se siguen abriendo como antes.
- **El nombre en el bucket conserva la extensión** (`nombreSeguro`). Antes se cortaba a 120 caracteres a secas, y
  un correo con asunto largo perdía el `.msg`, con lo que Windows ya no sabía con qué abrirlo. El defecto también
  afectaba a los otros formatos.
- El bucket `documentos` no limita tipos: en producción se revisó el 18-dic, está privado y no tiene
  `allowed_mime_types`. No hay migración.

**`.eml` también (18-dic-2026, mismo día).** Es el formato estándar (RFC 822) que descargan Gmail, Outlook en la
web, el Outlook nuevo de Windows, Thunderbird y Apple Mail. Se trata igual que el `.msg`: se reconoce por la
extensión, se acepta con `message/rfc822`, sin tipo o como `application/octet-stream`, y siempre se guarda como
`message/rfc822`. Un `.msg` que declare `message/rfc822` se rechaza, y un `.eml` que declare el tipo de Outlook
también. Se descarga como adjunto con su nombre original, lo que además evita que el HTML que puede traer un `.eml`
se abra en el navegador desde el origen del CRM.

**Qué cuesta cambiarlo.** Otro formato de correo es una entrada en `CORREOS` de `formatoDeArchivo.ts` y su prueba.
