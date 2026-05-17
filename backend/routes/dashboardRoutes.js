const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const role = require("../middleware/roleMiddleware");
const ctrl = require("../controllers/dashboardController");

router.get("/", auth, role("vendeur"), ctrl.getSellerDashboard);

module.exports = router;