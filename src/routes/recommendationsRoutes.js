/**
 * Rutas de recomendaciones.
 * @module routes/recommendationsRoutes
 */
import { Router } from "express";
import { getRecommendations } from "../controllers/recommendationsController.js";

const router = Router();

router.post("/recommendations", getRecommendations);

export default router;
