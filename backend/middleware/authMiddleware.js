const jwt  = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Middleware de protection : vérifie le JWT dans l'en-tête Authorization.
 * Attache req.user si le token est valide.
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Non authentifié : token manquant." });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // On charge le user complet (sans mot de passe)
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "Utilisateur introuvable." });
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Token expiré. Veuillez vous reconnecter." });
    }
    if (err.name === "JsonWebTokenError") {
      return res.status(401).json({ message: "Token invalide." });
    }
    return res.status(500).json({ message: err.message });
  }
};

module.exports = protect;