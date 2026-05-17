const router = require("express").Router();
const auth   = require("../middleware/authMiddleware");
const role   = require("../middleware/roleMiddleware");
const ctrl   = require("../controllers/nlpController");

// Analyse sentiment d'un texte libre
router.post("/sentiment",  auth, ctrl.analyzeSentiment);

// Résumé statistique des réclamations d'un produit
router.get("/summary/:productId", auth, role("admin", "vendeur"), ctrl.getSummary);

// Résumé IA (distilbart) — admin seulement (lourd en ressources)
router.get("/ai-summary/:productId", auth, role("admin"), ctrl.getAiSummary);

module.exports = router;