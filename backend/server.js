require("dotenv").config();

// ✅ Vérification des variables critiques au démarrage
if (!process.env.JWT_SECRET) {
  console.error("❌ FATAL: JWT_SECRET manquant dans le fichier .env");
  process.exit(1);
}

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");

const app = express();

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || /^http:\/\/localhost(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth",         require("./routes/authRoutes"));
app.use("/api/users",        require("./routes/userRoutes"));
app.use("/api/products",     require("./routes/productRoutes"));
app.use("/api/orders",       require("./routes/orderRoutes"));
app.use("/api/reclamations", require("./routes/reclamationRoutes"));
app.use("/api/ratings",      require("./routes/ratingRoutes"));
app.use("/api/reviews",      require("./routes/reviewRoutes"));
app.use("/api/dashboard",    require("./routes/dashboardRoutes"));
app.use("/api/chat",         require("./routes/chatRoutes"));
app.use("/api/nlp",          require("./routes/nlpRoutes"));  
app.use("/api/ai",           require("./routes/aiRoutes"));

// ─── Error logger ─────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("❌ SERVER ERROR:", err.stack || err.message);
  res.status(500).json({ message: err.message });
});

// ─── Santé ────────────────────────────────────────────────────────────────────
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
// ─── Connexion MongoDB ────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/everything";

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("✅ MongoDB connecté :", mongoose.connection.name);
    app.listen(PORT, () =>
      console.log(`🚀 Serveur démarré sur http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("❌ Erreur MongoDB :", err.message);
    process.exit(1);
  });