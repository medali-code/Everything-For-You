const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const ctrl = require("../controllers/orderController");

router.post("/", auth, role("client"), ctrl.createOrder);
router.get("/my", auth, role("client"), ctrl.getMyOrders);
router.get("/seller", auth, role("vendeur"), ctrl.getSellerOrders);
router.get("/all", auth, role("admin"), ctrl.getAll);
router.get("/:id", auth, ctrl.getById);

// Corps : { statut: "confirmee" }
router.patch("/:id/status", auth, ctrl.updateStatus);

module.exports = router;