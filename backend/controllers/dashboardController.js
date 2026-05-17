const Product = require("../models/Product");
const Order = require("../models/Order");
const Reclamation = require("../models/Reclamation");

exports.getSellerDashboard = async (req, res) => {
  try {
    const sellerId = req.user.id;

    // Produits du vendeur
    const products = await Product.find({ vendeur: sellerId });

    // Commandes contenant au moins un produit du vendeur
    const orders = await Order.find().populate("produits.product");

    let sellerOrders = [];
    let totalRevenue = 0;

    orders.forEach((order) => {
      // Filtrer les lignes dont le produit a bien été populé
      const hasSellerProduct = order.produits.some(
        (p) => p.product && p.product.vendeur?.toString() === sellerId
      );

      if (hasSellerProduct) {
        sellerOrders.push(order);

        // Ne compter que le montant des articles du vendeur
        const sellerAmount = order.produits
          .filter((p) => p.product && p.product.vendeur?.toString() === sellerId)
          .reduce((sum, p) => sum + p.product.prix * p.quantite, 0);

        totalRevenue += sellerAmount;
      }
    });

    // Réclamations liées aux produits du vendeur
    const recs = await Reclamation.find().populate("produit");

    const sellerRecs = recs.filter(
      (r) => r.produit && r.produit.vendeur?.toString() === sellerId
    );

    res.json({
      totalProducts: products.length,
      totalOrders: sellerOrders.length,
      totalRevenue,
      totalReclamations: sellerRecs.length,
    });
  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).json({ message: "Erreur serveur", error: err.message });
  }
};