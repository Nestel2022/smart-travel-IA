/**
 * Controlador de recomendaciones.
 * @module controllers/recommendationsController
 */
import { genAI, MODEL_NAME } from "../config/gemini.js";
import { buildPrompt } from "../utils/buildPrompt.js";
import { extractJson } from "../utils/extractJson.js";
import { searchPlaceByText, normalizePlace } from "../utils/googlePlaces.js";

/**
 * Maneja la solicitud de recomendaciones.
 * @param {object} req
 * @param {object} res
 * @returns {Promise<void>}
 */
export async function getRecommendations(req, res) {
  try {
    const { hotelName, city, address, preferences, radiusKm, language, coordinates } = req.body || {};
    const latitude = coordinates?.latitude;
    const longitude = coordinates?.longitude;
    const hasCoordinates = Number.isFinite(latitude) && Number.isFinite(longitude);

    if ((!city || !address) && !hasCoordinates) {
      return res.status(400).json({
        error: "city y address son obligatorios, salvo que se envíen coordinates válidas"
      });
    }

    const model = genAI.getGenerativeModel({ model: MODEL_NAME });
    const prompt = buildPrompt({
      hotelName,
      city,
      address,
      preferences,
      radiusKm,
      language,
      coordinates: hasCoordinates ? { latitude, longitude } : undefined
    });
    const result = await model.generateContent(prompt);
    const text = result?.response?.text();

    const data = extractJson(text);
    if (!data) {
      return res.status(502).json({
        error: "La IA no devolvió JSON válido",
        raw: text
      });
    }

    const lang = language || "es";
    const placesApiKey = process.env.GOOGLE_PLACES_API_KEY || "";
    const places = Array.isArray(data.places) ? data.places : [];

    const enrichedPlaces = await Promise.all(
      places.map(async (place) => {
        try {
          const name = place?.name;
          if (!name) return place;

          if (!placesApiKey) return place;

          const googlePlace = await searchPlaceByText({
            textQuery: `${name} ${city}`.trim(),
            apiKey: placesApiKey,
            languageCode: lang
          });
          if (!googlePlace) return place;

          const normalized = normalizePlace(googlePlace, placesApiKey, 3);
          return {
            ...place,
            description: place.description || normalized.description || "",
            category: place.category || normalized.category || "",
            address: place.address || normalized.address || "",
            latitude: place.latitude ?? normalized.latitude,
            longitude: place.longitude ?? normalized.longitude,
            images: place.images && place.images.length ? place.images : normalized.images,
            image_url: place.image_url || normalized.image_url || ""
          };
        } catch {
          return place;
        }
      })
    );

    return res.json({ ...data, places: enrichedPlaces });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Error interno" });
  }
}
