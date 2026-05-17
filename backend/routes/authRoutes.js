const express = require("express");
const router  = express.Router();
const {
  register,
  verifyRegistration,
  resendRegistrationCode,
  login,
  sendEmailLoginCode,
  verifyEmailLoginCode,
  forgotPassword,       
  verifyResetCode,     
  resetPassword,       
  resendResetCode,     
} = require("../controllers/authController");

const {
  forgotPasswordLimiter,
  verifyCodeLimiter,
} = require("../middleware/rateLimit");

router.post("/register",        register);
router.post("/verify-register", verifyRegistration);
router.post("/resend-register", resendRegistrationCode);

router.post("/login", login);

router.post("/email-login/send",   sendEmailLoginCode);
router.post("/email-login/verify", verifyEmailLoginCode);

router.post("/forgot-password",         forgotPasswordLimiter, forgotPassword);
router.post("/forgot-password/resend",  forgotPasswordLimiter, resendResetCode);
router.post("/verify-reset-code",       verifyCodeLimiter,     verifyResetCode);
router.post("/reset-password",          resetPassword);

module.exports = router;