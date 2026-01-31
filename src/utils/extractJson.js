/**
 * Utilidades para extraer JSON.
 * @module utils/extractJson
 */

/**
 * Extrae el primer objeto JSON desde un texto.
 * @param {string} text
 * @returns {object|null}
 */
export function extractJson(text) {
  if (!text) return null;
  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1) return null;
  const jsonText = text.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(jsonText);
  } catch {
    return null;
  }
}
