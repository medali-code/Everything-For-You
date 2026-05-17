/**
 * Middleware d'autorisation par rôle.
 * Usage : authorize("admin", "client")
 * Doit être utilisé APRÈS protect (req.user doit être défini).
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Non authentifié." });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Accès refusé. Rôle requis : ${roles.join(" ou ")}. Votre rôle : ${req.user.role}.`,
      });
    }
    next();
  };
};

module.exports = authorize;