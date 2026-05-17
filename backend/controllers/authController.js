const bcrypt = require("bcryptjs");
const jwt    = require("jsonwebtoken");
const dns    = require("dns").promises;
const crypto = require("crypto");
const User   = require("../models/User");
const {
  sendRegistrationCode,
  sendLoginCode,
  sendResetCode,           // ← nouveau
} = require("../services/mailService");

// ─── Helpers ──────────────────────────────────────────────────────────────────

const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com","guerrillamail.com","tempmail.com","throwaway.email","yopmail.com",
  "trashmail.com","sharklasers.com","grr.la","guerrillamail.info","spam4.me",
  "fakeinbox.com","maildrop.cc","dispostable.com","mailnull.com","spamgourmet.com",
  "mytrashmail.com","discard.email","tempr.email","discardmail.com","discardmail.de",
  "10minutemail.com","10minutemail.net","10minutemail.org","10minemail.com",
  "minuteinbox.com","getnada.com","mailtemp.info","mohmal.com","filzmail.com",
  "incognitomail.com","zoemail.org","tempinbox.com","tempemail.co",
  "fakemailgenerator.com","cool.fr.nf","jetable.fr.nf","nospam.ze.tc",
]);

async function validateRealEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, reason: "Format d'email invalide." };
  }
  const domain = email.split("@")[1].toLowerCase();
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { valid: false, reason: "Les adresses email temporaires ne sont pas acceptées." };
  }
  try {
    const mx = await dns.resolveMx(domain);
    if (!mx || mx.length === 0) {
      return { valid: false, reason: "Ce domaine n'accepte pas les messages. Utilisez une adresse réelle." };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: "Ce domaine email n'existe pas. Utilisez une adresse email valide." };
  }
}

function generateCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function signJwt(user) {
  return jwt.sign(
    { id: user._id, role: user.role, nom: user.nom, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// ─── Stockage temporaire en mémoire ──────────────────────────────────────────
const pendingRegistrations = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [email, data] of pendingRegistrations.entries()) {
    if (data.expiresAt < now) pendingRegistrations.delete(email);
  }
}, 5 * 60 * 1000);

// ─── Stockage temporaire reset password ──────────────────────────────────────
// Clé : email → { code, resetToken, expiresAt, attempts }
const pendingResets = new Map();

setInterval(() => {
  const now = Date.now();
  for (const [email, data] of pendingResets.entries()) {
    if (data.expiresAt < now) pendingResets.delete(email);
  }
}, 5 * 60 * 1000);

// ═══════════════════════════════════════════════════════════════════════════════
// REGISTER — Step 1
// ═══════════════════════════════════════════════════════════════════════════════
exports.register = async (req, res) => {
  try {
    const { nom, email, password, role, tel, adresse } = req.body;

    if (!nom?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ msg: "Nom, email et mot de passe sont requis." });
    }
    if (password.length < 6) {
      return res.status(400).json({ msg: "Le mot de passe doit contenir au moins 6 caractères." });
    }
    if (role === "vendeur" && !adresse?.trim()) {
      return res.status(400).json({ msg: "L'adresse est obligatoire pour un vendeur." });
    }

    const check = await validateRealEmail(email.toLowerCase().trim());
    if (!check.valid) return res.status(400).json({ msg: check.reason });

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ msg: "Un compte avec cet email existe déjà." });

    const code           = generateCode();
    const hashedPassword = await bcrypt.hash(password, 12);
    const expiresAt      = Date.now() + 10 * 60 * 1000;

    pendingRegistrations.set(email.toLowerCase().trim(), {
      nom:            nom.trim(),
      email:          email.toLowerCase().trim(),
      hashedPassword,
      role:           role || "client",
      tel:            tel?.trim() || null,
      adresse:        adresse?.trim() || null,
      code,
      expiresAt,
    });

    try {
      await sendRegistrationCode(email.toLowerCase().trim(), code);
    } catch (mailErr) {
      console.error("⚠️ Mail error:", mailErr.message);
    }

    res.status(200).json({ msg: "Code de vérification envoyé. Entrez-le pour créer votre compte." });
  } catch (err) {
    console.error("❌ register:", err);
    res.status(500).json({ msg: "Erreur serveur lors de l'inscription." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// VERIFY REGISTRATION — Step 2
// ═══════════════════════════════════════════════════════════════════════════════
exports.verifyRegistration = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ msg: "Email et code requis." });

    const normalizedEmail = email.toLowerCase().trim();
    const pending         = pendingRegistrations.get(normalizedEmail);

    if (!pending) {
      return res.status(400).json({ msg: "Aucune inscription en attente pour cet email. Recommencez l'inscription." });
    }
    if (pending.expiresAt < Date.now()) {
      pendingRegistrations.delete(normalizedEmail);
      return res.status(400).json({ msg: "Le code a expiré. Recommencez l'inscription." });
    }
    if (pending.code !== code) {
      return res.status(400).json({ msg: "Code incorrect." });
    }

    const alreadyExists = await User.findOne({ email: normalizedEmail });
    if (alreadyExists) {
      pendingRegistrations.delete(normalizedEmail);
      return res.status(409).json({ msg: "Un compte avec cet email existe déjà." });
    }

    await User.create({
      nom:           pending.nom,
      email:         pending.email,
      password:      pending.hashedPassword,
      role:          pending.role,
      tel:           pending.tel,
      adresse:       pending.adresse,
      emailVerified: true,
    });

    pendingRegistrations.delete(normalizedEmail);
    res.status(201).json({ msg: "Compte créé avec succès. Vous pouvez maintenant vous connecter." });
  } catch (err) {
    console.error("❌ verifyRegistration:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// RESEND REGISTRATION CODE
// ═══════════════════════════════════════════════════════════════════════════════
exports.resendRegistrationCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ msg: "Email requis." });

    const normalizedEmail = email.toLowerCase().trim();
    const pending         = pendingRegistrations.get(normalizedEmail);

    if (!pending) {
      return res.status(400).json({ msg: "Aucune inscription en attente. Recommencez l'inscription." });
    }

    const code      = generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;
    pending.code      = code;
    pending.expiresAt = expiresAt;
    pendingRegistrations.set(normalizedEmail, pending);

    await sendRegistrationCode(normalizedEmail, code);
    res.json({ msg: "Nouveau code envoyé." });
  } catch (err) {
    console.error("❌ resendRegistrationCode:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════════════════════════════════
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ msg: "Email et mot de passe requis." });
    }

    const check = await validateRealEmail(email.toLowerCase().trim());
    if (!check.valid) return res.status(400).json({ msg: check.reason });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(401).json({ msg: "Email ou mot de passe incorrect." });

    const match = await bcrypt.compare(password, user.password);
    if (!match)  return res.status(401).json({ msg: "Email ou mot de passe incorrect." });

    res.json({ token: signJwt(user) });
  } catch (err) {
    console.error("❌ login:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// GMAIL LOGIN — Step 1
// ═══════════════════════════════════════════════════════════════════════════════
exports.sendEmailLoginCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) return res.status(400).json({ msg: "Email requis." });

    const check = await validateRealEmail(email.toLowerCase().trim());
    if (!check.valid) return res.status(400).json({ msg: check.reason });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(404).json({ msg: "Aucun compte associé à cet email." });
    }

    const code      = generateCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    user.emailLoginCode       = code;
    user.emailLoginCodeExpiry = expiresAt;
    await user.save();

    await sendLoginCode(user.email, code);
    res.json({ msg: "Code de connexion envoyé.", email: user.email });
  } catch (err) {
    console.error("❌ sendEmailLoginCode:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// GMAIL LOGIN — Step 2
// ═══════════════════════════════════════════════════════════════════════════════
exports.verifyEmailLoginCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ msg: "Email et code requis." });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.status(404).json({ msg: "Compte introuvable." });

    if (
      !user.emailLoginCode ||
      user.emailLoginCode !== code ||
      !user.emailLoginCodeExpiry ||
      user.emailLoginCodeExpiry < new Date()
    ) {
      return res.status(400).json({ msg: "Code invalide ou expiré." });
    }

    user.emailLoginCode       = null;
    user.emailLoginCodeExpiry = null;
    await user.save();

    res.json({ token: signJwt(user) });
  } catch (err) {
    console.error("❌ verifyEmailLoginCode:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// FORGOT PASSWORD — Step 1 : vérifier email + envoyer code
// POST /api/auth/forgot-password
// ═══════════════════════════════════════════════════════════════════════════════
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) return res.status(400).json({ msg: "Email requis." });

    const normalizedEmail = email.toLowerCase().trim();

    const check = await validateRealEmail(normalizedEmail);
    if (!check.valid) return res.status(400).json({ msg: check.reason });

    const user = await User.findOne({ email: normalizedEmail });

    // Réponse identique que l'email existe ou non (anti-énumération)
    if (!user) {
      return res.status(200).json({ msg: "Si cet email existe, un code a été envoyé." });
    }

    const code      = generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes

    // Stocker en mémoire (même pattern que pendingRegistrations)
    pendingResets.set(normalizedEmail, {
      code,
      resetToken: null, // sera généré après vérification du code
      expiresAt,
      attempts: 0,
    });

    try {
      await sendResetCode(normalizedEmail, code);
    } catch (mailErr) {
      console.error("⚠️ Mail error:", mailErr.message);
    }

    res.status(200).json({ msg: "Si cet email existe, un code a été envoyé." });
  } catch (err) {
    console.error("❌ forgotPassword:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// FORGOT PASSWORD — Step 2 : vérifier le code → retourner resetToken
// POST /api/auth/verify-reset-code
// ═══════════════════════════════════════════════════════════════════════════════
exports.verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return res.status(400).json({ msg: "Email et code requis." });

    const normalizedEmail = email.toLowerCase().trim();
    const pending         = pendingResets.get(normalizedEmail);

    if (!pending) {
      return res.status(400).json({ msg: "Aucune demande en cours. Recommencez." });
    }

    if (pending.expiresAt < Date.now()) {
      pendingResets.delete(normalizedEmail);
      return res.status(400).json({ msg: "Code expiré. Veuillez recommencer." });
    }

    if (pending.attempts >= 5) {
      pendingResets.delete(normalizedEmail);
      return res.status(429).json({ msg: "Trop de tentatives. Recommencez." });
    }

    if (pending.code !== code) {
      pending.attempts += 1;
      pendingResets.set(normalizedEmail, pending);
      return res.status(400).json({ msg: "Code incorrect." });
    }

    // Code correct → générer un resetToken temporaire
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Mettre à jour l'entrée avec le token et prolonger de 15 min
    pendingResets.set(normalizedEmail, {
      ...pending,
      code:       null,          // invalider le code
      resetToken,
      expiresAt:  Date.now() + 15 * 60 * 1000,
      attempts:   0,
    });

    res.status(200).json({
      msg: "Code vérifié.",
      resetToken, // le frontend le garde en mémoire pour le step 3
    });
  } catch (err) {
    console.error("❌ verifyResetCode:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// FORGOT PASSWORD — Step 3 : réinitialiser le mot de passe
// POST /api/auth/reset-password
// ═══════════════════════════════════════════════════════════════════════════════
exports.resetPassword = async (req, res) => {
  try {
    const { email, resetToken, password, confirmPassword } = req.body;

    if (!email || !resetToken || !password || !confirmPassword) {
      return res.status(400).json({ msg: "Tous les champs sont requis." });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ msg: "Les mots de passe ne correspondent pas." });
    }
    if (password.length < 8) {
      return res.status(400).json({ msg: "Minimum 8 caractères." });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const pending         = pendingResets.get(normalizedEmail);

    if (!pending || !pending.resetToken) {
      return res.status(400).json({ msg: "Session expirée. Recommencez." });
    }
    if (pending.expiresAt < Date.now()) {
      pendingResets.delete(normalizedEmail);
      return res.status(400).json({ msg: "Session expirée. Recommencez." });
    }
    if (pending.resetToken !== resetToken) {
      return res.status(400).json({ msg: "Token invalide." });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ msg: "Compte introuvable." });

    user.password = await bcrypt.hash(password, 12);
    await user.save();

    // Nettoyer l'entrée temporaire
    pendingResets.delete(normalizedEmail);

    res.status(200).json({ msg: "Mot de passe réinitialisé avec succès." });
  } catch (err) {
    console.error("❌ resetPassword:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};

// ═══════════════════════════════════════════════════════════════════════════════
// FORGOT PASSWORD — Renvoyer le code
// POST /api/auth/forgot-password/resend
// ═══════════════════════════════════════════════════════════════════════════════
exports.resendResetCode = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email?.trim()) return res.status(400).json({ msg: "Email requis." });

    const normalizedEmail = email.toLowerCase().trim();
    const user            = await User.findOne({ email: normalizedEmail });

    // Même réponse que forgotPassword (anti-énumération)
    if (!user) {
      return res.status(200).json({ msg: "Si cet email existe, un nouveau code a été envoyé." });
    }

    const code      = generateCode();
    const expiresAt = Date.now() + 10 * 60 * 1000;

    pendingResets.set(normalizedEmail, {
      code,
      resetToken: null,
      expiresAt,
      attempts:   0,
    });

    try {
      await sendResetCode(normalizedEmail, code);
    } catch (mailErr) {
      console.error("⚠️ Mail error:", mailErr.message);
    }

    res.status(200).json({ msg: "Si cet email existe, un nouveau code a été envoyé." });
  } catch (err) {
    console.error("❌ resendResetCode:", err);
    res.status(500).json({ msg: "Erreur serveur." });
  }
};