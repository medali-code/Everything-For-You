const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    produits: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        qty: { type: Number, default: 1 },
      },
    ],
    adresse: { type: String, default: "" },
    telephone: { type: String, default: "" },
    nom: { type: String, default: "" },
    montant: { type: Number, required: true },
    statut: {
      type: String,
      enum: ["en_attente", "confirmee", "expediee", "livree", "annulee"],
      default: "en_attente",
    },
  },
  { timestamps: true }
);

// Virtual pour compatibilité frontend (id = _id)
orderSchema.virtual("id").get(function () {
  return this._id.toHexString();
});

orderSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Order", orderSchema);