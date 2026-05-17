const mongoose    = require("mongoose");
const Reclamation = require("../models/Reclamation");
const Product     = require("../models/Product");

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

// ── Workflow irréversible ──────────────────────────────────────────────────────
const TRANSITIONS = {
  'en attente': ['en cours', 'resolue', 'rejetee'],
  'en cours':   ['resolue', 'rejetee'],
  'resolue':    [],
  'rejetee':    [],
};

const canTransition = (from, to) =>
  Array.isArray(TRANSITIONS[from]) && TRANSITIONS[from].includes(to);

// ──────────────────────────────────────────────────────────────────────────────

const handleError = (res, err, context = "") => {
  console.error(`\n❌ [ReclamationController] ${context}`);
  console.error("   name   :", err.name);
  console.error("   message:", err.message);
  console.error("   stack  :", err.stack);

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(" | ") });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Identifiant invalide." });
  }
  return res.status(500).json({ message: err.message || "Erreur serveur interne." });
};

// ── CLIENT ─────────────────────────────────────────────────────────────────────

exports.createReclamation = async (req, res) => {
  try {
    if (!req.user || !req.user._id)
      return res.status(401).json({ message: "Non authentifié." });

    const { type = "generale", description, produitId } = req.body;
    const clientId = req.user._id;

    if (!["generale", "produit"].includes(type))
      return res.status(400).json({ message: `Type invalide : "${type}".` });

    if (!description || description.trim().length < 10)
      return res.status(400).json({ message: "La description doit contenir au moins 10 caractères." });

    if (type === "produit") {
      if (!produitId)
        return res.status(400).json({ message: "produitId est requis pour une réclamation produit." });
      if (!isValidObjectId(produitId))
        return res.status(400).json({ message: `produitId invalide : "${produitId}".` });

      const produit = await Product.findById(produitId);
      if (!produit)
        return res.status(404).json({ message: "Produit introuvable." });
    }

    const reclamation = await Reclamation.create({
      client:      clientId,
      type,
      produit:     type === "produit" ? produitId : null,
      description: description.trim(),
    });

    const populated = await Reclamation.findById(reclamation._id)
      .populate("client",  "nom email")
      .populate("produit", "nom image");

    return res.status(201).json(populated);
  } catch (err) {
    return handleError(res, err, "createReclamation");
  }
};

exports.getMyReclamations = async (req, res) => {
  try {
    const list = await Reclamation.find({ client: req.user._id })
      .populate("produit", "nom image")
      .sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    return handleError(res, err, "getMyReclamations");
  }
};

// ── VENDEUR ────────────────────────────────────────────────────────────────────

exports.getSellerReclamations = async (req, res) => {
  try {
    const produits   = await Product.find({ vendeur: req.user._id }).select("_id");
    const produitIds = produits.map((p) => p._id);
    const list = await Reclamation.find({ type: "produit", produit: { $in: produitIds } })
      .populate("client",  "nom email")
      .populate("produit", "nom image")
      .sort({ createdAt: -1 });
    return res.json({ produit: list, generales: [] });
  } catch (err) {
    return handleError(res, err, "getSellerReclamations");
  }
};

// ── ADMIN ──────────────────────────────────────────────────────────────────────

exports.getAllReclamations = async (req, res) => {
  try {
    const { type } = req.query;
    const filter   = {};
    if (type && ["generale", "produit"].includes(type)) filter.type = type;
    const list = await Reclamation.find(filter)
      .populate("client",  "nom email")
      .populate("produit", "nom image")
      .sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    return handleError(res, err, "getAllReclamations");
  }
};

// ── COMMUN ─────────────────────────────────────────────────────────────────────

exports.updateStatut = async (req, res) => {
  try {
    const { statut: nouveauStatut } = req.body;
    const valides = ["en attente", "en cours", "resolue", "rejetee"];

    if (!nouveauStatut || !valides.includes(nouveauStatut))
      return res.status(400).json({ message: `Statut invalide. Valeurs : ${valides.join(", ")}.` });

    if (!isValidObjectId(req.params.id))
      return res.status(400).json({ message: "ID invalide." });

    const reclamation = await Reclamation.findById(req.params.id).populate("produit", "vendeur nom");
    if (!reclamation)
      return res.status(404).json({ message: "Réclamation introuvable." });

    // ── Contrôle du workflow irréversible ─────────────────────────────────────
    const statutActuel = reclamation.statut;

    if (statutActuel === nouveauStatut)
      return res.status(400).json({ message: "La réclamation est déjà dans ce statut." });

    if (!canTransition(statutActuel, nouveauStatut)) {
      // Statut terminal
      if (TRANSITIONS[statutActuel].length === 0)
        return res.status(422).json({
          message: `Workflow irréversible : une réclamation "${statutActuel}" est définitivement clôturée.`,
          currentStatut: statutActuel,
        });

      // Retour en arrière interdit
      return res.status(422).json({
        message: `Transition interdite : impossible de passer de "${statutActuel}" à "${nouveauStatut}".`,
        currentStatut: statutActuel,
        allowedTransitions: TRANSITIONS[statutActuel],
      });
    }
    // ──────────────────────────────────────────────────────────────────────────

    // Contrôle des droits
    const isAdmin   = req.user.role === "admin";
    const isVendeur = req.user.role === "vendeur";

    if (isVendeur) {
      if (reclamation.type !== "produit")
        return res.status(403).json({ message: "Accès refusé : réclamation générale." });
      if (reclamation.produit?.vendeur?.toString() !== req.user._id.toString())
        return res.status(403).json({ message: "Accès refusé : produit non propriétaire." });
    } else if (!isAdmin) {
      return res.status(403).json({ message: "Accès refusé." });
    }

    reclamation.statut = nouveauStatut;
    await reclamation.save();

    const updated = await Reclamation.findById(reclamation._id)
      .populate("client",  "nom email")
      .populate("produit", "nom image");

    return res.json(updated);
  } catch (err) {
    return handleError(res, err, "updateStatut");
  }
};

exports.deleteReclamation = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id))
      return res.status(400).json({ message: "ID invalide." });

    const rec = await Reclamation.findById(req.params.id);
    if (!rec)
      return res.status(404).json({ message: "Réclamation introuvable." });

    const isAdmin  = req.user.role === "admin";
    const isClient = req.user.role === "client";

    if (isClient) {
      if (rec.client.toString() !== req.user._id.toString())
        return res.status(403).json({ message: "Accès refusé." });
      if (rec.statut !== "en attente")
        return res.status(400).json({ message: "Seules les réclamations en attente peuvent être supprimées." });
    } else if (!isAdmin) {
      return res.status(403).json({ message: "Accès refusé." });
    }

    await rec.deleteOne();
    return res.json({ message: "Supprimée." });
  } catch (err) {
    return handleError(res, err, "deleteReclamation");
  }
};