const Product = require("../models/Product");
const path    = require("path");
const fs      = require("fs");

// ─── Utilitaire : normalise un champ en tableau de strings ───────────────────
const parseArrayField = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

// ─── Créer un produit ────────────────────────────────────────────────────────
exports.createProduct = async (req, res) => {
  try {
    const { nom, description, prix, stock, category, couleurs } = req.body;

    if (!nom || prix == null || stock == null) {
      return res.status(400).json({ msg: "Champs obligatoires manquants." });
    }

    const parsedCouleurs = parseArrayField(couleurs);

    // imageCouleurs[i] correspond à req.files[i]
    const imageCouleurs = parseArrayField(req.body.imageCouleurs);

    const images = (req.files || []).map((file, i) => ({
      url:     file.filename,
      couleur: imageCouleurs[i] && imageCouleurs[i] !== "" ? imageCouleurs[i] : null,
    }));

    const product = await Product.create({
      nom,
      description,
      prix:     Number(prix),
      stock:    Number(stock),
      category,
      vendeur:  req.user.id,
      image:    images[0]?.url || null,
      images,
      couleurs: parsedCouleurs,
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Mes produits (vendeur) ou tous (admin) ──────────────────────────────────
exports.getMyProducts = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { vendeur: req.user.id };

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Produits filtrés (public) ───────────────────────────────────────────────
exports.getFilteredProducts = async (req, res) => {
  try {
    const { category, minPrix, maxPrix, search } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (search)   filter.nom = { $regex: search, $options: "i" };
    if (minPrix || maxPrix) {
      filter.prix = {};
      if (minPrix) filter.prix.$gte = Number(minPrix);
      if (maxPrix) filter.prix.$lte = Number(maxPrix);
    }

    const products = await Product.find(filter)
      .populate("vendeur", "_id nom")   // ✅ expose l'ID et le nom du vendeur
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Mettre à jour ───────────────────────────────────────────────────────────
exports.updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ msg: "Produit introuvable." });

    if (req.user.role !== "admin" && product.vendeur.toString() !== req.user.id) {
      return res.status(403).json({ msg: "Accès refusé." });
    }

    const { nom, description, prix, stock, category, couleurs } = req.body;

    if (nom)                       product.nom         = nom;
    if (description !== undefined) product.description = description;
    if (prix  != null)             product.prix        = Number(prix);
    if (stock != null)             product.stock       = Number(stock);
    if (category)                  product.category    = category;
    if (couleurs !== undefined)    product.couleurs    = parseArrayField(couleurs);

    // Si de nouveaux fichiers sont envoyés, remplacer toutes les images
    if (Array.isArray(req.files) && req.files.length > 0) {
      // Supprimer les anciennes images du disque
      const oldUrls = (product.images || []).map((img) => img.url).filter(Boolean);
      if (!oldUrls.length && product.image) oldUrls.push(product.image);
      oldUrls.forEach((img) => {
        const oldPath = path.join(__dirname, "../uploads", img);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
      });

      const imageCouleurs = parseArrayField(req.body.imageCouleurs);
      product.images = req.files.map((file, i) => ({
        url:     file.filename,
        couleur: imageCouleurs[i] && imageCouleurs[i] !== "" ? imageCouleurs[i] : null,
      }));
      product.image = product.images[0]?.url || null;
    }

    await product.save();
    res.json(product);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Supprimer ───────────────────────────────────────────────────────────────
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ msg: "Produit introuvable." });

    if (req.user.role !== "admin" && product.vendeur.toString() !== req.user.id) {
      return res.status(403).json({ msg: "Accès refusé." });
    }

    const imagesToDelete = (product.images || []).map((img) => img.url).filter(Boolean);
    if (!imagesToDelete.length && product.image) imagesToDelete.push(product.image);
    imagesToDelete.forEach((img) => {
      const imgPath = path.join(__dirname, "../uploads", img);
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
    });

    await product.deleteOne();
    res.json({ msg: "Produit supprimé." });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Tous les produits en stock (public) — HOME PAGE ─────────────────────────
// ✅ .populate("vendeur", "_id nom") expose l'identité du vendeur au frontend
//    pour que HomeComponent puisse diversifier l'affichage (max 3 / vendeur).
exports.getProducts = async (req, res) => {
  try {
    const products = await Product
      .find({ stock: { $gt: 0 } })
      .populate("vendeur", "_id nom")   // ✅ nécessaire pour la diversification
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Tous les produits sans filtre (public / admin) ──────────────────────────
exports.getProductss = async (req, res) => {
  try {
    const products = await Product
      .find()
      .populate("vendeur", "_id nom")   // ✅ cohérence avec getProducts
      .sort({ createdAt: -1 });

    res.json(products);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Un produit par ID (public) ──────────────────────────────────────────────
exports.getProductById = async (req, res) => {
  try {
    const product = await Product
      .findById(req.params.id)
      .populate("vendeur", "_id nom");  

    if (!product) return res.status(404).json({ msg: "Produit introuvable." });
    res.json(product);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};