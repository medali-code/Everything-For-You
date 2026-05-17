const express   = require("express");
const router    = express.Router();
const ctrl      = require("../controllers/reclamationController");
const protect   = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// ── Client ──────────────────────────────────────────────────────────────────
// POST   /api/reclamations           → créer une réclamation
router.post("/", protect, authorize("client"), ctrl.createReclamation);

// GET    /api/reclamations/mes-reclamations → réclamations du client connecté
// ⚠️  Cette route DOIT être avant /:id pour éviter que "mes-reclamations" soit capturé comme un id
router.get("/mes-reclamations", protect, authorize("client"), ctrl.getMyReclamations);

// ── Vendeur ─────────────────────────────────────────────────────────────────
// GET    /api/reclamations/vendeur   → réclamations sur les produits du vendeur
router.get("/vendeur", protect, authorize("vendeur"), ctrl.getSellerReclamations);

// ── Admin ────────────────────────────────────────────────────────────────────
// GET    /api/reclamations/admin     → toutes les réclamations
router.get("/admin", protect, authorize("admin"), ctrl.getAllReclamations);

// ── Commun (vendeur + admin) ────────────────────────────────────────────────
// PATCH  /api/reclamations/:id/statut → mettre à jour le statut
router.patch("/:id/statut", protect, authorize("vendeur", "admin"), ctrl.updateStatut);

// DELETE /api/reclamations/:id       → supprimer (client ses propres, admin tout)
router.delete("/:id", protect, authorize("client", "admin"), ctrl.deleteReclamation);

module.exports = router;