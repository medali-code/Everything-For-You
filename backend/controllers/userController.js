const User = require("../models/User");
const Product = require("../models/Product");
const bcrypt = require("bcryptjs");
const path = require("path");
const fs = require("fs");

// 🔹 Tous les utilisateurs
exports.getAll = async (req, res) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 🔹 Un utilisateur par ID
exports.getById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) return res.status(404).json({ msg: "Utilisateur introuvable." });
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 🔹 Créer un utilisateur (admin)
exports.create = async (req, res) => {
  try {
    const { nom, email, password, role, tel, adresse } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ msg: "Email déjà utilisé." });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      nom, email,
      password: hashed,
      role: role || "client",
      tel: tel || null,
      adresse: adresse || null
    });
    res.status(201).json({ msg: "Utilisateur créé.", user });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 🔹 Modifier un utilisateur
exports.update = async (req, res) => {
  try {
    const { password, ...rest } = req.body;
    const updateData = { ...rest };

    if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true }
    ).select("-password");

    if (!user) return res.status(404).json({ msg: "Utilisateur introuvable." });
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 🔹 Supprimer un utilisateur
exports.remove = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ msg: "Utilisateur introuvable." });

    if (user.role === "vendeur") {
      const products = await Product.find({ vendeur: user._id });

      products.forEach((product) => {
        const imagesToDelete = Array.isArray(product.images) && product.images.length > 0
          ? product.images
          : product.image
            ? [product.image]
            : [];

        imagesToDelete.forEach((img) => {
          const imgPath = path.join(__dirname, "../uploads", img);
          if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
        });
      });

      await Product.deleteMany({ vendeur: user._id });
    }

    await user.deleteOne();
    res.json({ msg: "Utilisateur supprimé." });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 🔹 Profil connecté
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
    res.json(user);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};