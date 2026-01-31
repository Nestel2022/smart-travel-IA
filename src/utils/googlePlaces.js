/**
 * Utilidades para enriquecer con Google Places.
 * @module utils/googlePlaces
 */

const BASE_URL = "https://places.googleapis.com/v1";

/**
 * Construye una URL de foto para Google Places.
 * @param {string} photoName
 * @param {string} apiKey
 * @param {number} [maxWidthPx]
 * @returns {string}
 */
export function buildPhotoUrl(photoName, apiKey, maxWidthPx = 800) {
  return `${BASE_URL}/${photoName}/media?maxWidthPx=${maxWidthPx}&key=${apiKey}`;
}

/**
 * Busca un lugar por texto usando Google Places.
 * @param {Object} params
 * @param {string} params.textQuery
 * @param {string} params.apiKey
 * @param {string} [params.languageCode]
 * @returns {Promise<object|null>}
 */
export async function searchPlaceByText({ textQuery, apiKey, languageCode = "es" }) {
  const response = await fetch(`${BASE_URL}/places:searchText`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.location,places.photos,places.types,places.editorialSummary"
    },
    body: JSON.stringify({
      textQuery,
      languageCode
    })
  });

  if (!response.ok) return null;

  const data = await response.json();
  const place = data?.places?.[0];
  return place || null;
}

/**
 * Normaliza un lugar de Google Places a nuestro esquema.
 * @param {object} place
 * @param {string} apiKey
 * @param {number} [maxImages]
 * @returns {{
 *  address: string,
 *  latitude: number|null,
 *  longitude: number|null,
 *  description: string,
 *  category: string,
 *  images: string[],
 *  image_url: string
 * }}
 */
export function normalizePlace(place, apiKey, maxImages = 3) {
  const address = place?.formattedAddress || "";
  const latitude = place?.location?.latitude ?? null;
  const longitude = place?.location?.longitude ?? null;
  const description = place?.editorialSummary?.text || "";
  const category = place?.types?.[0] || "";

  const photos = Array.isArray(place?.photos) ? place.photos : [];
  const images = photos
    .slice(0, maxImages)
    .map((photo) => buildPhotoUrl(photo.name, apiKey));

  return {
    address,
    latitude,
    longitude,
    description,
    category,
    images,
    image_url: images[0] || ""
  };
}
