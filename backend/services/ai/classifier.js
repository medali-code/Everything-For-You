const natural = require("natural");
const tokenizer = new natural.WordTokenizer();

const categories = {
  livraison: ["livraison", "retard", "colis"],
  qualité: ["cassé", "défectueux", "qualité"],
  paiement: ["paiement", "facture"],
  service: ["support", "service"],
};

exports.classify = (text) => {
  const tokens = tokenizer.tokenize(text.toLowerCase());

  let detected = [];

  for (let cat in categories) {
    let match = categories[cat].some((word) => tokens.includes(word));
    if (match) detected.push(cat);
  }

  return detected.length ? detected : ["autre"];
};
