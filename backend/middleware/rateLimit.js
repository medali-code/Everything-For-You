const rateLimit = require('express-rate-limit');

exports.forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { message: 'Trop de tentatives, réessayez dans 15 minutes.' }
});

exports.verifyCodeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: { message: 'Trop de tentatives de vérification.' }
});