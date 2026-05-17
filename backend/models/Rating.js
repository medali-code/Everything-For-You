const mongoose = require("mongoose");

const ratingSchema = new mongoose.Schema({
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  produit: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
  },
  note: Number,
});

module.exports = mongoose.model("Rating", ratingSchema);
