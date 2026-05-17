const router   = require("express").Router();
const ctrl     = require("../controllers/reviewController");
const protect  = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

// Public — avis acceptés uniquement
router.get(    "/public",      ctrl.getPublicReviews);

// Création — guest ou client (pas de protect, géré dans le contrôleur)
router.post(   "/",            ctrl.createReview);

// Admin uniquement
router.get(    "/",            protect, authorize("admin"), ctrl.getAllReviews);
router.patch(  "/:id/statut",  protect, authorize("admin"), ctrl.updateStatut);
router.delete( "/:id",         protect, authorize("admin"), ctrl.deleteReview);

module.exports = router;