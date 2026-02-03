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
 * @param {{ latitude: number, longitude: number }} [params.coordinates]
 * @returns {string}
 */
export function buildPrompt({
  hotelName,
  city,
  address,
  preferences,
  radiusKm,
  language,
  coordinates
}) {
  const prefText = Array.isArray(preferences) ? preferences.join(", ") : preferences || "";
  const radius = radiusKm || 2;
  const lang = language || "es";
  const hotelLine = hotelName ? `Hotel: ${hotelName}` : "Hotel: no especificado";
  const cityLine = city ? `Ciudad: ${city}` : "Ciudad: no especificado";
  const addressLine = address ? `Dirección/ubicación: ${address}` : "Dirección/ubicación: no especificado";
  const coordinatesLine = coordinates
    ? `Coordenadas: ${coordinates.latitude}, ${coordinates.longitude}`
    : "";

  return `Eres un recomendador turístico. Genera lugares de interés cercanos a un hotel.

${hotelLine}
${cityLine}
${addressLine}
${coordinatesLine}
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
