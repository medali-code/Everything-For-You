const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    nom: {
      type: String,
      default: null,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    statut: {
      type: String,
      enum: ["en_attente", "accepte", "refuse"],
      default: "en_attente",
    },
    source: {
      type: String,
      enum: ["guest", "client"],
      default: "guest",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Review", reviewSchema);