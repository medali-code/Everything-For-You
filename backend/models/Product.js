const mongoose = require("mongoose");

const productImageSchema = new mongoose.Schema(
  {
    url:     { type: String, required: true },
    couleur: { type: String, default: null },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    nom: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    prix: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    vendeur: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    category: {
      type: String,
      enum: [
        "electronique",
        "mode",
        "maison",
        "beaute",
        "loisir",
        "automobiles",
        "informatique",
        "livre",
        "sports",
        "nature",
      ],
      required: true,
    },
    // Image principale (rétrocompatibilité)
    image: { type: String, default: null },
    // Tableau d'images, chacune liée à une couleur optionnelle
    images: {
      type: [productImageSchema],
      default: [],
    },
    // Couleurs disponibles pour ce produit
    couleurs: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

productSchema.virtual("id").get(function () {
  return this._id.toHexString();
});

productSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Product", productSchema);