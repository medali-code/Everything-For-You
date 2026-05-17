const mongoose = require("mongoose");

const reclamationSchema = new mongoose.Schema(
  {
    client: {
      type:     mongoose.Schema.Types.ObjectId,
      ref:      "User",
      required: true,
    },
    type: {
      type:    String,
      enum:    ["generale", "produit"],
      default: "generale",
    },
    produit: {
      type:    mongoose.Schema.Types.ObjectId,
      ref:     "Product",
      default: null,
    },
    description: {
      type:      String,
      required:  true,
      minlength: 10,
      trim:      true,
    },
    categories:   { type: [String], default: [] },
    sentiment:    { type: String, enum: ["positif", "negatif", "neutre"], default: "neutre" },
    score:        { type: Number, default: 0 },
    statut:       { type: String, enum: ["en attente", "en cours", "resolue", "rejetee"], default: "en attente" },
    reponseAdmin: { type: String, default: null },
  },
  { timestamps: true }
);

// ✅ Syntaxe async — pas besoin de next()
reclamationSchema.pre("validate", async function () {
  if (this.type === "produit" && !this.produit) {
    this.invalidate("produit", "Le produit est obligatoire pour une réclamation de type produit.");
  }
  if (this.type === "generale") {
    this.produit = null;
  }
});

reclamationSchema.virtual("id").get(function () {
  return this._id.toHexString();
});
reclamationSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Reclamation", reclamationSchema);