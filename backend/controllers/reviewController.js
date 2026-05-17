const Review = require("../models/Review");
const User   = require("../models/User");
const jwt    = require("jsonwebtoken");

async function tryGetUser(req) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
    const token   = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select("nom email");
    return user || null;
  } catch {
    return null;
  }
}

// ── POST /api/reviews ─────────────────────────────────────────────────────────
exports.createReview = async (req, res) => {
  try {
    const { email, message, rating } = req.body;
    if (!email || !message)
      return res.status(400).json({ msg: "Email et message sont obligatoires." });
    if (!rating || rating < 1 || rating > 5)
      return res.status(400).json({ msg: "Une note entre 1 et 5 est obligatoire." });

    const user   = await tryGetUser(req);
    const nom    = user ? user.nom  : null;
    const source = user ? "client" : "guest";

    const review = await Review.create({
      nom, email, message, rating: Number(rating), source,
    });
    res.status(201).json(review);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ── GET /api/reviews/public ───────────────────────────────────────────────────
exports.getPublicReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ statut: "accepte" })
      .select("nom email message rating source createdAt")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ── GET /api/reviews (admin) ──────────────────────────────────────────────────
exports.getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ── PATCH /api/reviews/:id/statut (admin) ────────────────────────────────────
exports.updateStatut = async (req, res) => {
  try {
    const { statut } = req.body;

    if (!["accepte", "refuse", "en_attente"].includes(statut))
      return res.status(400).json({ msg: "Statut invalide." });

    const existing = await Review.findById(req.params.id);
    if (!existing) return res.status(404).json({ msg: "Avis introuvable." });

    // ✅ Avis accepté : aucun changement de statut possible
    if (existing.statut === "accepte") {
      return res.status(403).json({ msg: "Un avis publié ne peut plus être modifié." });
    }

    // ✅ Avis refusé : aucun changement possible non plus
    if (existing.statut === "refuse") {
      return res.status(403).json({ msg: "Un avis refusé ne peut plus être modifié." });
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { statut },
      { returnDocument: "after" }
    );
    res.json(review);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ── DELETE /api/reviews/:id (admin) ──────────────────────────────────────────
exports.deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) return res.status(404).json({ msg: "Avis introuvable." });

    // ✅ Avis refusé : suppression interdite définitivement
    if (review.statut === "refuse") {
      return res.status(403).json({ msg: "Un avis refusé ne peut pas être supprimé." });
    }

    // ✅ Avis accepté : suppression autorisée
    await Review.findByIdAndDelete(req.params.id);
    res.json({ msg: "Avis supprimé." });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};