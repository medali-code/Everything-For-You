const intents = [
  {
    name: "suivi_commande",
    keywords: ["commande", "suivre", "order", "tracking", "suivi"],
    reply: () => "📦 Vous pouvez suivre votre commande dans votre espace client > Mes commandes."
  },
  {
    name: "livraison",
    keywords: ["livraison", "retard", "delay", "delivery", "expédition"],
    reply: () => "🚚 La livraison prend généralement 2 à 5 jours ouvrés."
  },
  {
    name: "remboursement",
    keywords: ["remboursement", "refund", "annulation", "rembourser"],
    reply: () => "💰 Pour un remboursement, veuillez créer une réclamation depuis votre espace client."
  },
  {
    name: "paiement",
    keywords: ["paiement", "carte", "payment", "payer", "visa", "mastercard"],
    reply: () => "💳 Vérifiez vos informations ou essayez une autre méthode de paiement."
  },
  {
    name: "produit_defectueux",
    keywords: ["cassé", "defectueux", "abîmé", "broken", "damaged"],
    reply: () => "⚠️ Désolé pour cela. Merci de créer une réclamation avec photo du produit."
  },
  {
    name: "retour",
    keywords: ["retour", "return", "renvoyer"],
    reply: () => "🔁 Vous pouvez retourner un produit sous 7 jours via votre espace client."
  },
  {
    name: "contact",
    keywords: ["contact", "support", "aide", "help"],
    reply: () => "📞 Vous pouvez contacter le support via le chat ou email support@site.com."
  },
  {
    name: "salutation",
    keywords: ["bonjour", "salut", "hello", "hey"],
    reply: () => "👋 Bonjour ! Comment puis-je vous aider aujourd'hui ?"
  }
];

function scoreMessage(message, keywords) {
  let score = 0;
  for (const k of keywords) {
    if (message.includes(k)) score++;
  }
  return score;
}

exports.reply = (userId, message) => {
  message = message.toLowerCase().trim();

  let bestIntent = null;
  let bestScore = 0;

  for (const intent of intents) {
    const score = scoreMessage(message, intent.keywords);
    if (score > bestScore) {
      bestScore = score;
      bestIntent = intent;
    }
  }

  if (bestIntent && bestScore > 0) {
    return bestIntent.reply();
  }

  if (message.includes("prix") || message.includes("price")) {
    return "💲 Les prix sont affichés sur chaque fiche produit.";
  }

  if (message.includes("disponible") || message.includes("stock")) {
    return "📦 La disponibilité est indiquée sur la page produit.";
  }

  if (message.length < 5) {
    return "❓ Pouvez-vous préciser votre demande ?";
  }

  return "🤖 Je n'ai pas bien compris. Pouvez-vous reformuler ou choisir : commande, livraison, paiement, retour ?";
};