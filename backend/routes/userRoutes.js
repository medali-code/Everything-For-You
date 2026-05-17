const router   = require("express").Router();
const protect  = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const ctrl     = require("../controllers/userController");

router.get(    "/me",   protect,                     ctrl.getMe);
router.get(    "/",     protect, authorize("admin"),  ctrl.getAll);
router.get(    "/:id",  protect, authorize("admin"),  ctrl.getById);
router.post(   "/",     protect, authorize("admin"),  ctrl.create);
router.put(    "/:id",  protect, authorize("admin"),  ctrl.update);
router.delete( "/:id",  protect, authorize("admin"),  ctrl.remove);

module.exports = router;