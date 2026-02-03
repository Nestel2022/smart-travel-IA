import test from "node:test";
import assert from "node:assert/strict";
import { buildPrompt } from "../src/utils/buildPrompt.js";
import { extractJson } from "../src/utils/extractJson.js";

test("buildPrompt includes city and address", () => {
  const prompt = buildPrompt({
    city: "Madrid",
    address: "C/ Gran Vía 84, Madrid, España",
    preferences: ["museos"],
    radiusKm: 2,
    language: "es"
  });

  assert.match(prompt, /Ciudad: Madrid/);
  assert.match(prompt, /Dirección\/ubicación: C\/ Gran Vía 84, Madrid, España/);
});

test("buildPrompt uses default preferences text", () => {
  const prompt = buildPrompt({
    city: "Madrid",
    address: "C/ Gran Vía 84, Madrid, España"
  });

  assert.match(prompt, /Preferencias: sin preferencias/);
});

test("buildPrompt includes hotel name and custom prefs", () => {
  const prompt = buildPrompt({
    hotelName: "Hotel Test",
    city: "Madrid",
    address: "C/ Gran Vía 84, Madrid, España",
    preferences: "museos",
    radiusKm: 5,
    language: "en"
  });

  assert.match(prompt, /Hotel: Hotel Test/);
  assert.match(prompt, /Radio máximo: 5 km/);
  assert.match(prompt, /Preferencias: museos/);
  assert.match(prompt, /Idioma de salida: en/);
});

test("buildPrompt includes coordinates when provided", () => {
  const prompt = buildPrompt({
    coordinates: { latitude: 40.4168, longitude: -3.7038 }
  });

  assert.match(prompt, /Coordenadas: 40.4168, -3.7038/);
  assert.match(prompt, /Ciudad: no especificado/);
  assert.match(prompt, /Dirección\/ubicación: no especificado/);
});

test("extractJson returns object when embedded", () => {
  const text = "respuesta: {\"ok\": true}";
  const data = extractJson(text);
  assert.deepEqual(data, { ok: true });
});

test("extractJson returns null on invalid", () => {
  const text = "sin json";
  const data = extractJson(text);
  assert.equal(data, null);
});

test("extractJson returns null on empty text", () => {
  const data = extractJson("");
  assert.equal(data, null);
});

test("extractJson returns null on parse error", () => {
  const text = "{invalid}";
  const data = extractJson(text);
  assert.equal(data, null);
});
