import test from "node:test";
import assert from "node:assert/strict";
import { getRecommendations } from "../src/controllers/recommendationsController.js";
import { genAI } from "../src/config/gemini.js";

function createRes() {
  return {
    statusCode: 200,
    payload: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.payload = payload;
      return this;
    }
  };
}

function mockModelWithText(text) {
  const original = genAI.getGenerativeModel;
  genAI.getGenerativeModel = () => ({
    generateContent: async () => ({
      response: { text: () => text }
    })
  });
  return () => {
    genAI.getGenerativeModel = original;
  };
}

test("getRecommendations returns 400 when city missing", async () => {
  const req = { body: { address: "C/ Gran Vía 84" } };
  const res = createRes();
  await getRecommendations(req, res);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.payload, {
    error: "city y address son obligatorios, salvo que se envíen coordinates válidas"
  });
});

test("getRecommendations returns 400 when address missing", async () => {
  const req = { body: { city: "Madrid" } };
  const res = createRes();
  await getRecommendations(req, res);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.payload, {
    error: "city y address son obligatorios, salvo que se envíen coordinates válidas"
  });
});

test("getRecommendations returns 400 when body missing", async () => {
  const req = {};
  const res = createRes();
  await getRecommendations(req, res);
  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.payload, {
    error: "city y address son obligatorios, salvo que se envíen coordinates válidas"
  });
});

test("getRecommendations accepts coordinates without city/address", async () => {
  const restore = mockModelWithText(JSON.stringify({ places: [] }));
  const req = { body: { coordinates: { latitude: 40.4168, longitude: -3.7038 } } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.places, []);
  } finally {
    restore();
  }
});

test("getRecommendations returns 502 when AI returns invalid JSON", async () => {
  const restore = mockModelWithText("not-json");
  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.payload.error, "La IA no devolvió JSON válido");
  } finally {
    restore();
  }
});

test("getRecommendations handles non-array places", async () => {
  const restore = mockModelWithText(JSON.stringify({ places: "not-array" }));
  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.places, []);
  } finally {
    restore();
  }
});

test("getRecommendations omite enriquecimiento si no hay API key", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [{ name: "Museo del Prado", category: "museo" }]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "";

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.places[0].name, "Museo del Prado");
  } finally {
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations enriquece lugares con Google Places", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [
        { name: "Museo del Prado", category: "museo" },
        { name: "", category: "otro" }
      ]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const googleResponse = {
    places: [
      {
        formattedAddress: "Calle de Alcalá, Madrid",
        location: { latitude: 40.4168, longitude: -3.7038 },
        types: ["museum"],
        editorialSummary: { text: "Resumen" },
        photos: [
          { name: "places/abc/photos/1" },
          { name: "places/abc/photos/2" }
        ]
      }
    ]
  };

  const originalFetch = global.fetch;
  global.fetch = async () => {
    return { ok: true, json: async () => googleResponse };
  };

  const req = {
    body: { city: "Madrid", address: "C/ Gran Vía 84", language: "es" }
  };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.places[0].description, "Resumen");
    assert.equal(res.payload.places[0].category, "museo");
    assert.equal(res.payload.places[0].address, "Calle de Alcalá, Madrid");
    assert.equal(res.payload.places[0].latitude, 40.4168);
    assert.equal(res.payload.places[0].longitude, -3.7038);
    assert.deepEqual(res.payload.places[0].images, [
      "https://places.googleapis.com/v1/places/abc/photos/1/media?maxWidthPx=800&key=test",
      "https://places.googleapis.com/v1/places/abc/photos/2/media?maxWidthPx=800&key=test"
    ]);
    assert.equal(
      res.payload.places[0].image_url,
      "https://places.googleapis.com/v1/places/abc/photos/1/media?maxWidthPx=800&key=test"
    );
    assert.equal(res.payload.places[1].name, "");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations usa image_url si no hay fotos", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [
        { name: "Lugar con imagen", category: "otro", image_url: "https://example.com/custom.jpg" }
      ]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const googleResponse = {
    places: [
      {
        formattedAddress: "Calle A",
        location: { latitude: 1, longitude: 2 },
        types: ["point_of_interest"],
        editorialSummary: { text: "Resumen" },
        photos: []
      }
    ]
  };

  const originalFetch = global.fetch;
  global.fetch = async () => {
    return { ok: true, json: async () => googleResponse };
  };

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.places[0].images, []);
    assert.equal(res.payload.places[0].image_url, "https://example.com/custom.jpg");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations devuelve image_url vacío si no hay fotos", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [{ name: "Lugar sin imagen", category: "otro" }]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const googleResponse = {
    places: [
      {
        formattedAddress: "Calle B",
        location: { latitude: 3, longitude: 4 },
        types: ["point_of_interest"],
        editorialSummary: { text: "Resumen" },
        photos: []
      }
    ]
  };

  const originalFetch = global.fetch;
  global.fetch = async () => {
    return { ok: true, json: async () => googleResponse };
  };

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.payload.places[0].images, []);
    assert.equal(res.payload.places[0].image_url, "");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations mantiene campos del lugar cuando ya existen", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [
        {
          name: "Lugar con datos",
          category: "categoria-local",
          description: "descripcion-local",
          address: "direccion-local",
          images: ["https://example.com/local.jpg"],
          image_url: "https://example.com/local.jpg"
        }
      ]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const googleResponse = {
    places: [
      {
        formattedAddress: "Calle C",
        location: { latitude: 5, longitude: 6 },
        types: ["museum"],
        editorialSummary: { text: "Resumen" },
        photos: [{ name: "places/abc/photos/1" }]
      }
    ]
  };

  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, json: async () => googleResponse });

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.places[0].description, "descripcion-local");
    assert.equal(res.payload.places[0].category, "categoria-local");
    assert.equal(res.payload.places[0].address, "direccion-local");
    assert.deepEqual(res.payload.places[0].images, ["https://example.com/local.jpg"]);
    assert.equal(res.payload.places[0].image_url, "https://example.com/local.jpg");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations usa valores vacíos cuando Google Places no tiene datos", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [{ name: "Lugar sin datos" }]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const googleResponse = {
    places: [
      {
        photos: []
      }
    ]
  };

  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, json: async () => googleResponse });

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.places[0].description, "");
    assert.equal(res.payload.places[0].category, "");
    assert.equal(res.payload.places[0].address, "");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations maneja falta de resultado en Google Places", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [{ name: "Lugar desconocido", category: "otro" }]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: true, json: async () => ({ places: [] }) });

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.places[0].name, "Lugar desconocido");
    assert.equal(res.payload.places[0].description ?? "", "");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations maneja error de Google Places por lugar", async () => {
  const restore = mockModelWithText(
    JSON.stringify({
      places: [{ name: "Museo del Prado", category: "museo" }]
    })
  );

  const originalKey = process.env.GOOGLE_PLACES_API_KEY;
  process.env.GOOGLE_PLACES_API_KEY = "test";

  const originalFetch = global.fetch;
  global.fetch = async () => {
    throw new Error("network error");
  };

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.payload.places[0].name, "Museo del Prado");
  } finally {
    global.fetch = originalFetch;
    process.env.GOOGLE_PLACES_API_KEY = originalKey;
    restore();
  }
});

test("getRecommendations returns 500 on unexpected error", async () => {
  const original = genAI.getGenerativeModel;
  genAI.getGenerativeModel = () => {
    throw new Error("boom");
  };

  const req = { body: { city: "Madrid", address: "C/ Gran Vía 84" } };
  const res = createRes();

  try {
    await getRecommendations(req, res);
    assert.equal(res.statusCode, 500);
    assert.deepEqual(res.payload, { error: "Error interno" });
  } finally {
    genAI.getGenerativeModel = original;
  }
});
