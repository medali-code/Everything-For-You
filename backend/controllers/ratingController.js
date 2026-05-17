const Rating = require("../models/Rating");

exports.addRating = async (req, res) => {
  const { produit, note } = req.body;

  const rating = await Rating.create({
    client: req.user.id,
    produit,
    note,
  });

  res.json(rating);
};
