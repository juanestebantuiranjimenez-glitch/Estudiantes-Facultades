/**
 * Utilidades de texto.
 *
 * cleanText hace tres cosas:
 *  1. Normaliza a Unicode NFC (así "ñ" y las tildes quedan en una sola forma).
 *  2. Convierte cualquier espacio repetido (incluidos tabs y saltos) en un solo espacio.
 *  3. Quita los espacios del inicio y del final (trim).
 *
 * No se eliminan tildes ni la ñ: solo se limpian los espacios.
 */

function cleanText(value) {
  if (typeof value !== "string") return value;

  return value.normalize("NFC").replace(/\s+/g, " ").trim();
}

function cleanCode(value) {
  if (typeof value !== "string") return value;

  return cleanText(value).replace(/\s+/g, "").toUpperCase();
}

function cleanEmail(value) {
  if (typeof value !== "string") return value;

  return cleanText(value).toLowerCase();
}

function cleanDocument(value) {
  if (typeof value !== "string") return value;

  return value.replace(/\s+/g, "");
}

// Letras Unicode (incluye á, é, í, ó, ú, ü, ñ), marcas de acento,
// espacios, punto, apóstrofo y guion. No permite números ni símbolos raros.
const NAME_REGEX = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’-]*$/u;
const CODE_REGEX = /^[A-Z0-9-]{2,10}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOCUMENT_REGEX = /^\d{6,12}$/;

module.exports = {
  cleanText,
  cleanCode,
  cleanEmail,
  cleanDocument,
  NAME_REGEX,
  CODE_REGEX,
  EMAIL_REGEX,
  DOCUMENT_REGEX,
};
