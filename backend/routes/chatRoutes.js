const router = require("express").Router();
const auth = require("../middleware/authMiddleware");
const ctrl = require("../controllers/chatController");

router.post("/", auth, ctrl.chatbot);

module.exports = router;