const sentimentService  = require("../services/sentimentAnalyzer");
const summaryService    = require("../services/summaryService");
const { summarizeReclamations } = require("../services/summarizerNLP");
const Reclamation       = require("../models/Reclamation"); // ton modèle

// POST /api/nlp/sentiment  { text: "..." }
exports.analyzeSentiment = (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ msg: "Texte manquant." });

    const result = sentimentService.analyze(text);
    res.json(result);         // { label, score }
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// GET /api/nlp/summary/:productId
exports.getSummary = async (req, res) => {
  try {
    const recs = await Reclamation
      .find({ produit: req.params.productId })
      .lean();

    const result = summaryService.summarize(recs);
    res.json(result);         // { summary, topProblems, negativeRate }
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// GET /api/nlp/ai-summary/:productId  (IA distilbart — peut être lent)
exports.getAiSummary = async (req, res) => {
  try {
    const recs = await Reclamation
      .find({ produit: req.params.productId })
      .lean();

    if (recs.length === 0) {
      return res.json({ summary: "Aucune réclamation pour ce produit." });
    }

    const summary = await summarizeReclamations(recs);
    res.json({ summary });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};