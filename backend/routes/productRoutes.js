const router = require("express").Router();
const auth   = require("../middleware/authMiddleware");
const role   = require("../middleware/roleMiddleware");
const ctrl   = require("../controllers/productController");
const upload = require("../middleware/upload");

// ── Vendeur + Admin ──────────────────────────────────────────────────────────
router.post(
  "/",
  auth,
  role("vendeur", "admin"),
  upload.array("images", 10),
  ctrl.createProduct
);

router.get(
  "/my",
  auth,
  role("vendeur", "admin"),
  ctrl.getMyProducts
);

router.put(
  "/:id",
  auth,
  role("vendeur", "admin"),
  upload.array("images", 10),
  ctrl.updateProduct
);

router.delete(
  "/:id",
  auth,
  role("vendeur", "admin"),
  ctrl.deleteProduct
);

// ── Public ───────────────────────────────────────────────────────────────────
router.get("/filter", ctrl.getFilteredProducts);
router.get("/all",    ctrl.getProductss);
router.get("/",       ctrl.getProducts);
router.get("/:id",    ctrl.getProductById);

module.exports = router;