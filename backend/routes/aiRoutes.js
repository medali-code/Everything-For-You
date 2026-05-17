const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const ctrl = require("../controllers/aiController");

router.get(
  "/product/:id/summary",
  auth,
  role("vendeur"),
  ctrl.getProductSummary   // ⚠️ IMPORTANT
);

module.exports = router;
