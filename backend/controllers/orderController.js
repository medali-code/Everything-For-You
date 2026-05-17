const Order = require("../models/Order");
const Product = require("../models/Product");

// ─── Client : créer une commande ────────────────────────────────────────────
exports.createOrder = async (req, res) => {
  try {
    const { produits, adresse, telephone, nom } = req.body;

    if (!produits || produits.length === 0) {
      return res.status(400).json({ msg: "Panier vide." });
    }

    // Calcul du montant réel depuis la BDD (sécurité)
    let montant = 0;
    for (const item of produits) {
      const product = await Product.findById(item.product);
      if (!product) return res.status(404).json({ msg: `Produit introuvable : ${item.product}` });
      if (product.stock < item.qty) {
        return res.status(400).json({ msg: `Stock insuffisant pour "${product.nom}".` });
      }
      montant += product.prix * item.qty;

      // Décrémenter le stock
      product.stock -= item.qty;
      await product.save();
    }

    const order = await Order.create({
      client: req.user.id,
      produits,
      adresse: adresse || "",
      telephone: telephone || "",
      nom: nom || req.user.nom,
      montant,
      statut: "en_attente",
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Client : ses commandes ──────────────────────────────────────────────────
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ client: req.user.id })
      .populate("produits.product", "nom prix image")
      .sort({ createdAt: -1 });

    // Normalisation pour le frontend
    const normalized = orders.map(normalizeOrder);
    res.json(normalized);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Vendeur : commandes contenant ses produits ──────────────────────────────
exports.getSellerOrders = async (req, res) => {
  try {
    const myProducts = await Product.find({ vendeur: req.user.id }).select("_id");
    const myProductIds = myProducts.map((p) => p._id.toString());

    const orders = await Order.find()
      .populate("produits.product", "nom prix image vendeur")
      .populate("client", "nom email tel")
      .sort({ createdAt: -1 });

    const filtered = orders.filter((order) =>
      order.produits.some((item) =>
        myProductIds.includes(item.product?._id?.toString())
      )
    );

    res.json(filtered.map(normalizeOrder));
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Admin : toutes les commandes ───────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("client", "nom email")
      .populate("produits.product", "nom prix")
      .sort({ createdAt: -1 });

    res.json(orders.map(normalizeOrder));
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Commande par ID ─────────────────────────────────────────────────────────
exports.getById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("produits.product", "nom prix image")
      .populate("client", "nom email");

    if (!order) return res.status(404).json({ msg: "Commande introuvable." });

    res.json(normalizeOrder(order));
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Modifier statut ─────────────────────────────────────────────────────────
exports.updateStatus = async (req, res) => {
  try {
    const { statut } = req.body;

    const validStatuts = ["en_attente", "confirmee", "expediee", "livree", "annulee"];
    if (!validStatuts.includes(statut)) {
      return res.status(400).json({ msg: "Statut invalide." });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { statut },
      { new: true }
    ).populate("produits.product", "nom prix image");

    if (!order) return res.status(404).json({ msg: "Commande introuvable." });

    res.json(normalizeOrder(order));
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// ─── Helper : normaliser commande pour le frontend ───────────────────────────
function normalizeOrder(order) {
  const obj = order.toJSON ? order.toJSON() : order;
  return {
    ...obj,
    id: obj._id?.toString() || obj.id,
    date: obj.createdAt,
    // lignes pour le modal de détail
    lignes: (obj.produits || []).map((p) => ({
      product: p.product || {},
      qty: p.qty,
      quantite: p.qty,
      prixUnitaire: p.product?.prix || 0,
    })),
    nbr_produit: obj.produits?.length || 0,
  };
}