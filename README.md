# Smart Travel IA (Gemini + Express)

API en Node/Express que genera lugares de interés cercanos con Gemini y añade imágenes desde Google Places.

## Configuración
1. Copia el archivo de entorno:
  - `.env.example` → `.env`
2. Añade tu clave:
  - `GEMINI_API_KEY=...`
  - `GOOGLE_PLACES_API_KEY=...`
3. Instala dependencias:
  - `npm install`

## Ejecutar
- `npm run dev`

## Endpoint
**POST** `/recommendations`

**Body (JSON):**
```json
{
  "hotelName": "Hotel Riu Plaza España",
  "city": "Madrid",
  "address": "C/ Gran Vía 84, Madrid, España",
  "coordinates": {
    "latitude": 40.4168,
    "longitude": -3.7038
  },
  "preferences": ["museos", "cafés", "arquitectura"],
  "radiusKm": 2,
  "language": "es"
}
```

**Respuesta:**
```json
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
```

## Notas
- `city` y `address` son obligatorios salvo que se envíe `coordinates`.
- `hotelName` es opcional.
- Las imágenes y datos (categoría, dirección, coordenadas) se obtienen de Google Places cuando es posible.
- Si no se configura `GOOGLE_PLACES_API_KEY`, los campos de imágenes/datos pueden venir vacíos.

## Tests
- `npm test`
- `npm run test:coverage`

## Documentación (JSDoc)
- `npm run docs`
