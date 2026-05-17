const { reply } = require("../services/ai/chatbot");

exports.chatbot = async (req, res) => {
  try {
    const message = req.body?.message;

    
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Le champ 'message' est requis." });
    }

    const response = reply(req.user.id, message.trim());

    return res.json({ reply: response });
  } catch (err) {
    console.error("[chatbot]", err);
    return res.status(500).json({ error: "Erreur interne du serveur." });
  }
};