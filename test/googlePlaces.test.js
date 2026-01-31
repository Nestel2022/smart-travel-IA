import test from "node:test";
import assert from "node:assert/strict";
import { buildPhotoUrl, searchPlaceByText, normalizePlace } from "../src/utils/googlePlaces.js";

test("buildPhotoUrl builds correct URL", () => {
  const url = buildPhotoUrl("places/abc/photos/1", "key", 600);
  assert.equal(url, "https://places.googleapis.com/v1/places/abc/photos/1/media?maxWidthPx=600&key=key");
});

test("searchPlaceByText returns first place", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ places: [{ id: "1" }] })
  });

  try {
    const place = await searchPlaceByText({ textQuery: "Museo", apiKey: "key" });
    assert.deepEqual(place, { id: "1" });
  } finally {
    global.fetch = originalFetch;
  }
});

test("searchPlaceByText returns null on bad response", async () => {
  const originalFetch = global.fetch;
  global.fetch = async () => ({ ok: false });

  try {
    const place = await searchPlaceByText({ textQuery: "Museo", apiKey: "key" });
    assert.equal(place, null);
  } finally {
    global.fetch = originalFetch;
  }
});

test("normalizePlace handles missing fields", () => {
  const result = normalizePlace({}, "key", 2);
  assert.deepEqual(result, {
    address: "",
    latitude: null,
    longitude: null,
    description: "",
    category: "",
    images: [],
    image_url: ""
  });
});

test("normalizePlace maps photos to URLs", () => {
  const place = {
    formattedAddress: "Calle A",
    location: { latitude: 1, longitude: 2 },
    types: ["museum"],
    editorialSummary: { text: "Resumen" },
    photos: [{ name: "places/abc/photos/1" }, { name: "places/abc/photos/2" }]
  };

  const result = normalizePlace(place, "key", 1);
  assert.equal(result.address, "Calle A");
  assert.equal(result.latitude, 1);
  assert.equal(result.longitude, 2);
  assert.equal(result.description, "Resumen");
  assert.equal(result.category, "museum");
  assert.deepEqual(result.images, [
    "https://places.googleapis.com/v1/places/abc/photos/1/media?maxWidthPx=800&key=key"
  ]);
  assert.equal(result.image_url, "https://places.googleapis.com/v1/places/abc/photos/1/media?maxWidthPx=800&key=key");
});
