/**
 * Utilidades para construir el prompt.
 * @module utils/buildPrompt
 */

/**
 * Construye el prompt para Gemini.
 * @param {Object} params
 * @param {string} [params.hotelName]
 * @param {string} params.city
 * @param {string} params.address
 * @param {(string[]|string)} [params.preferences]
 * @param {number} [params.radiusKm]
 * @param {string} [params.language]
 * @returns {string}
 */
export function buildPrompt({ hotelName, city, address, preferences, radiusKm, language }) {
  const prefText = Array.isArray(preferences) ? preferences.join(", ") : preferences || "";
  const radius = radiusKm || 2;
  const lang = language || "es";
  const hotelLine = hotelName ? `Hotel: ${hotelName}` : "Hotel: no especificado";

  return `Eres un recomendador turístico. Genera lugares de interés cercanos a un hotel.

${hotelLine}
Ciudad: ${city}
Dirección/ubicación: ${address}
Radio máximo: ${radius} km
Preferencias: ${prefText || "sin preferencias"}
Idioma de salida: ${lang}

Devuelve SOLO JSON válido con este formato:
{
  "places": [
    {
      "name": "",
      "category": "",
      "distance_km": 0.0,
      "short_reason": "",
      "description": "",
      "address": "",
      "latitude": null,
      "longitude": null,
      "image_url": "",
      "images": [],
      "opening_hours": "",
      "estimated_time_min": 0
    }
  ]
}

Reglas:
- Máximo 8 lugares.
- Ordena por cercanía.
- No inventes datos específicos si no los conoces: usa "desconocido", null o "".
- No incluyas texto fuera del JSON.`;
}
