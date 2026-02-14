/**
 * Configuracion de la aplicacion.
 * @module app
 */
import express from "express";
import dotenv from "dotenv";
import recommendationsRoutes from "./routes/recommendationsRoutes.js";

dotenv.config();

const app = express();
app.use(express.json({ limit: "1mb" }));

app.use(recommendationsRoutes);

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

export default app;
