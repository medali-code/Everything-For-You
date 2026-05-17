const natural = require("natural");
const tokenizer = new natural.WordTokenizer();

// 🔹 dictionnaire FR amélioré
const positiveWords = [
  "bon", "excellent", "rapide", "satisfait", "parfait", "super"
];

const negativeWords = [
  "cassé",
  "retard",
  "lent",
  "problème",
  "erreur",
  "déçu",
  "horrible",
  "nul"
];


exports.analyze = (text) => {
  const tokens = tokenizer.tokenize(text.toLowerCase());

  let score = 0;

  tokens.forEach((word) => {
    if (positiveWords.includes(word)) score += 2;
    if (negativeWords.includes(word)) score -= 2;
  });

  // 🔥 pondération
  if (text.includes("très")) score *= 1.5;

  let label = "neutre";

  if (score > 0) label = "positif";
  if (score < 0) label = "negatif";

  return {
    label,
    score,
  };
};
