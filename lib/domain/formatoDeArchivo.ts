/**
 * Qué archivos se aceptan como documento de una oportunidad · decisiones §89.
 *
 * Lista blanca, no lista negra: enumerar lo prohibido deja fuera lo que nadie
 * previó, y un `.html` o un `.svg` servidos desde el mismo origen son un vector
 * de scripting. Puro: lo usa `document.ts` y se prueba sin base.
 */

/** Los tipos con que se guarda y se sirve un correo: Outlook (`.msg`) y estándar (`.eml`, RFC 822). */
export const MIME_DE_MSG = "application/vnd.ms-outlook";
export const MIME_DE_EML = "message/rfc822";

const TIPOS_PERMITIDOS = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
  "text/plain",
  "text/csv",
]);

/**
 * Los correos, por extensión, con el tipo que se guarda y los que puede mandar
 * el navegador. Windows toma el tipo del registro: con un programa asociado
 * llega el propio (`application/vnd.ms-outlook`, `message/rfc822`); sin él,
 * vacío o genérico. Por eso el correo se reconoce por su extensión, y solo con
 * su tipo, vacío o genérico: un `.msg` o `.eml` que declare otro no es un correo.
 */
const CORREOS: ReadonlyArray<{ extension: RegExp; mime: string }> = [
  { extension: /\.msg$/i, mime: MIME_DE_MSG },
  { extension: /\.eml$/i, mime: MIME_DE_EML },
];
const TIPOS_SIN_DECLARAR = new Set(["", "application/octet-stream"]);

function correoDe(nombre: string) {
  return CORREOS.find((c) => c.extension.test(nombre)) ?? null;
}

/**
 * Un correo, por su extensión. La descarga lo manda como adjunto con su nombre
 * original: el del bucket lleva versión y marca de tiempo, y un `.eml` puede
 * traer HTML que no debe abrirse en el navegador.
 */
export function esCorreo(nombre: string): boolean {
  return correoDe(nombre) !== null;
}

/** Los formatos, como se los nombra en el error. */
export const FORMATOS_ACEPTADOS = "PDF, Word, Excel, PowerPoint, imágenes, texto y correos (.msg o .eml)";

/**
 * El tipo con que se guarda el archivo, o `null` si no se acepta.
 *
 * Un correo siempre se guarda con el tipo de su extensión, llegue como llegue:
 * así el bucket lo sirve igual en todos los equipos.
 */
export function formatoAceptado(nombre: string, tipo: string): string | null {
  const correo = correoDe(nombre);
  if (correo) return tipo === correo.mime || TIPOS_SIN_DECLARAR.has(tipo) ? correo.mime : null;
  return TIPOS_PERMITIDOS.has(tipo) ? tipo : null;
}

const LARGO_MAXIMO = 120;

/**
 * El nombre del archivo en el bucket: sin acentos ni caracteres fuera de
 * `[a-zA-Z0-9._-]`, y de 120 caracteres como mucho **sin perder la extensión**.
 * Con un corte a secas, un correo con asunto largo se descargaba sin `.msg` y
 * Windows ya no sabía con qué abrirlo (§89).
 */
export function nombreSeguro(nombre: string): string {
  const limpio = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "-");
  if (limpio.length <= LARGO_MAXIMO) return limpio;
  const extension = /\.[a-zA-Z0-9]{1,8}$/.exec(limpio)?.[0] ?? "";
  return limpio.slice(0, LARGO_MAXIMO - extension.length) + extension;
}
