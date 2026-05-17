const Reclamation = require("../models/Reclamation");
const { summarizeReclamations } = require("../services/summarizerNLP");

exports.getProductSummary = async (req, res) => {
  try {
    const recs = await Reclamation.find({
      produit: req.params.id
    });

    const summary = await summarizeReclamations(recs);

    res.json({ summary });
  } catch (err) {
    res.status(500).json(err);
  }
};
