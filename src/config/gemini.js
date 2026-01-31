/**
 * Configuración del SDK de Gemini.
 * @module config/gemini
 */
import "dotenv/config";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  throw new Error("Missing GEMINI_API_KEY in environment");
}

/** @type {string} */
export const MODEL_NAME = "gemini-2.5-flash";
/** @type {GoogleGenerativeAI} */
export const genAI = new GoogleGenerativeAI(apiKey);
