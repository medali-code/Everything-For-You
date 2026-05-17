const natural = require("natural");
const KNN = require("ml-knn");

const tokenizer = new natural.WordTokenizer();

// 🔹 Dataset d'entraînement
const trainingData = [
  { text: "livraison en retard", label: "livraison" },
  { text: "produit cassé", label: "qualité" },
  { text: "mauvaise qualité", label: "qualité" },
  { text: "paiement refusé", label: "paiement" },
  { text: "service client nul", label: "service" },
];

// 🔹 vocabulaire
let vocabulary = [];

trainingData.forEach((item) => {
  tokenizer.tokenize(item.text).forEach((word) => {
    if (!vocabulary.includes(word)) vocabulary.push(word);
  });
});

// 🔹 vectorisation
const vectorize = (text) => {
  const tokens = tokenizer.tokenize(text.toLowerCase());
  return vocabulary.map((word) => (tokens.includes(word) ? 1 : 0));
};

// 🔹 préparer data
const X = trainingData.map((item) => vectorize(item.text));
const y = trainingData.map((item) => item.label);

// 🔹 modèle KNN
const knn = new KNN(X, y, { k: 3 });


// 🧠 CLASSIFICATION INTELLIGENTE
exports.classifyReclamation = (text) => {
  const vector = vectorize(text);
  const prediction = knn.predict([vector]);

  return { categories: [prediction[0]] };
};


// 📉 SENTIMENT AVANCÉ
const analyzer = new natural.SentimentAnalyzer(
  "French",
  natural.PorterStemmer,
  "afinn"
);

exports.analyzeSentiment = (text) => {
  const tokens = tokenizer.tokenize(text);
  const score = analyzer.getSentiment(tokens);

  if (score > 0) return "positif";
  if (score < 0) return "negatif";
  return "neutre";
};


// 🧠 RÉSUMÉ INTELLIGENT
exports.summarizeReclamations = (recs) => {
  let freq = {};

  recs.forEach((r) => {
    const tokens = tokenizer.tokenize(r.description.toLowerCase());

    tokens.forEach((word) => {
      if (!freq[word]) freq[word] = 0;
      freq[word]++;
    });
  });

  const sorted = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map((item) => item[0]);

  return "Problèmes fréquents: " + sorted.join(", ");
};


// 💬 CHATBOT INTELLIGENT
exports.chatbotReply = (message) => {
  message = message.toLowerCase();

  if (message.includes("commande")) {
    return "Vous pouvez suivre votre commande dans votre espace client.";
  }

  if (message.includes("retard")) {
    return "Nous nous excusons pour le retard, veuillez vérifier le statut de livraison.";
  }

  if (message.includes("cassé")) {
    return "Veuillez créer une réclamation pour ce produit.";
  }

  if (message.includes("paiement")) {
    return "Veuillez vérifier vos informations de paiement.";
  }

  return "Pouvez-vous préciser votre problème ?";
};
