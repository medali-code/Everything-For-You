const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function createAdmin() {
  await mongoose.connect("mongodb://127.0.0.1:27017/everything");

  console.log("📦 DB:", mongoose.connection.name);

  // Afficher tous les users avant
  const before = await User.find({});
  console.log("👥 Users AVANT:", JSON.stringify(before, null, 2));

  await User.deleteOne({ email: "admin@shopmanager.com" });
  await User.deleteOne({ email: "iyed.mansourr@gmail.com" });
  console.log("🗑️  Suppression faite.");

  const hashedPassword = await bcrypt.hash("Admin@1234", 10);

  const admin = await User.create({
    nom: "Admin",
    email: "iyed.mansourr@gmail.com",
    password: hashedPassword,
    role: "admin",
  });

  console.log("✅ Admin créé:", JSON.stringify(admin, null, 2));

  // Vérifier après insertion
  const after = await User.find({});
  console.log("👥 Users APRÈS:", JSON.stringify(after, null, 2));

  process.exit(0);
}

createAdmin().catch((err) => {
  console.error("❌ Erreur :", err);
  process.exit(1);
});