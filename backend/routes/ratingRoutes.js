const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const ctrl = require("../controllers/ratingController");

router.post("/", auth, ctrl.addRating);

module.exports = router;
