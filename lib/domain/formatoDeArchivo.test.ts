import { describe, expect, it } from "vitest";
import { esCorreo, formatoAceptado, MIME_DE_EML, MIME_DE_MSG, nombreSeguro } from "./formatoDeArchivo";

describe("formatoAceptado · lista blanca de documentos (§89)", () => {
  it("acepta los tipos de siempre tal como llegan", () => {
    expect(formatoAceptado("contrato.pdf", "application/pdf")).toBe("application/pdf");
    expect(formatoAceptado("foto.png", "image/png")).toBe("image/png");
  });

  it("acepta un correo .msg con el tipo que da Windows con Outlook instalado", () => {
    expect(formatoAceptado("Re: propuesta.msg", "application/vnd.ms-outlook")).toBe(MIME_DE_MSG);
  });

  it("acepta un .msg sin tipo o genérico, que es lo que manda el navegador sin Outlook", () => {
    expect(formatoAceptado("correo.msg", "")).toBe(MIME_DE_MSG);
    expect(formatoAceptado("correo.msg", "application/octet-stream")).toBe(MIME_DE_MSG);
    expect(formatoAceptado("CORREO.MSG", "")).toBe(MIME_DE_MSG);
  });

  it("acepta un correo .eml con su tipo estándar, sin tipo o genérico (§89)", () => {
    expect(formatoAceptado("RE: propuesta.eml", "message/rfc822")).toBe(MIME_DE_EML);
    expect(formatoAceptado("correo.eml", "")).toBe(MIME_DE_EML);
    expect(formatoAceptado("CORREO.EML", "application/octet-stream")).toBe(MIME_DE_EML);
  });

  it("cada extensión de correo se guarda con su tipo, no con el de la otra", () => {
    expect(formatoAceptado("correo.eml", "application/vnd.ms-outlook")).toBeNull();
    expect(formatoAceptado("correo.msg", "message/rfc822")).toBeNull();
    expect(formatoAceptado("correo.eml", "text/html")).toBeNull();
  });

  it("el tipo de Outlook con otra extensión no entra", () => {
    expect(formatoAceptado("correo.exe", "application/vnd.ms-outlook")).toBeNull();
  });

  it("sin tipo ni extensión conocida, rechaza", () => {
    expect(formatoAceptado("script.html", "text/html")).toBeNull();
    expect(formatoAceptado("archivo", "")).toBeNull();
    expect(formatoAceptado("programa.exe", "application/octet-stream")).toBeNull();
  });
});

describe("nombreSeguro · el nombre en el bucket", () => {
  it("quita acentos y caracteres fuera de [a-zA-Z0-9._-]", () => {
    expect(nombreSeguro("RE: Cotización año 2027.msg")).toBe("RE--Cotizacion-ano-2027.msg");
  });

  it("un nombre largo se recorta sin perder la extensión", () => {
    const largo = `RE: ${"Propuesta de servicios administrados ".repeat(6)}.msg`;
    const seguro = nombreSeguro(largo);
    expect(seguro.length).toBeLessThanOrEqual(120);
    expect(seguro.endsWith(".msg")).toBe(true);
  });
});

describe("esCorreo · el correo baja con su nombre original", () => {
  it("reconoce .msg sin importar mayúsculas", () => {
    expect(esCorreo("RE: propuesta.msg")).toBe(true);
    expect(esCorreo("CORREO.MSG")).toBe(true);
  });

  it("reconoce .eml también", () => {
    expect(esCorreo("Fwd: pedido.eml")).toBe(true);
    expect(esCorreo("PEDIDO.EML")).toBe(true);
  });

  it("lo demás no", () => {
    expect(esCorreo("contrato.pdf")).toBe(false);
    expect(esCorreo("mensaje.msg.pdf")).toBe(false);
  });
});
