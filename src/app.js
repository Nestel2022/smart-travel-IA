/**
 * Punto de entrada de la aplicación.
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

const port = Number(process.env.PORT || 3000);
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
