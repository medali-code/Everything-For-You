const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST,
  port:   Number(process.env.SMTP_PORT || 587),
  secure: String(process.env.SMTP_SECURE || "false") === "true",
  auth:
    process.env.SMTP_USER && process.env.SMTP_PASS
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
});

function htmlWrap(title, subtitle, bodyHtml) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:40px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0"
             style="background:#ffffff;border-radius:20px;overflow:hidden;
                    box-shadow:0 4px 32px rgba(0,0,0,0.09);">
        <tr>
          <td style="background:linear-gradient(135deg,#0a0f1e 0%,#162444 100%);
                     padding:32px 40px;text-align:center;">
            <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:3px;
                      text-transform:uppercase;color:#f59e0b;">Everything For You</p>
            <h1 style="margin:0;font-size:20px;font-weight:800;color:#fff;">${title}</h1>
            <p style="margin:8px 0 0;font-size:13px;color:rgba(255,255,255,0.5);">${subtitle}</p>
          </td>
        </tr>
        <tr><td style="padding:36px 40px;">${bodyHtml}</td></tr>
        <tr>
          <td style="background:#f8fafc;border-top:1px solid #e2e8f0;
                     padding:18px 40px;text-align:center;">
            <p style="margin:0;font-size:11px;color:#94a3b8;">
              © ${new Date().getFullYear()} Everything For You · Tunisie<br/>
              Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.
            </p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function codeBlock(code, expiryMin) {
  return `
    <div style="background:#f8fafc;border:2px dashed #e2e8f0;border-radius:14px;
                padding:28px;text-align:center;margin:24px 0;">
      <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:2px;
                text-transform:uppercase;color:#94a3b8;">Code de vérification</p>
      <div style="font-size:44px;font-weight:900;letter-spacing:14px;color:#0a0f1e;
                  font-variant-numeric:tabular-nums;line-height:1.1;">${code}</div>
      <p style="margin:10px 0 0;font-size:12px;color:#94a3b8;">
        Valable pendant <strong>${expiryMin} minutes</strong>
      </p>
    </div>`;
}

// ─── 1. Registration verification ────────────────────────────────────────────
exports.sendRegistrationCode = async (to, code) => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) {
    throw new Error("Configuration SMTP incomplete.");
  }
  const body = `
    <p style="margin:0 0 6px;color:#374151;font-size:15px;line-height:1.7;">
      Bonjour,<br/><br/>
      Merci de vous être inscrit sur <strong>Everything For You</strong>.<br/>
      Utilisez le code ci-dessous pour activer votre compte.
    </p>
    ${codeBlock(code, 10)}
    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.6;">
      Ce code expire dans 10 minutes. Ne le partagez avec personne.
    </p>`;
  await transporter.sendMail({
    from: `"Everything For You" <${process.env.SMTP_FROM}>`,
    to,
    subject: "Activez votre compte – Everything For You",
    text: `Code d'activation : ${code}. Valable 10 minutes.`,
    html: htmlWrap("Activation de compte", "Confirmez votre adresse email", body),
  });
};

// ─── 2. Gmail OTP login ───────────────────────────────────────────────────────
exports.sendLoginCode = async (to, code) => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) {
    throw new Error("Configuration SMTP incomplete.");
  }
  const body = `
    <p style="margin:0 0 6px;color:#374151;font-size:15px;line-height:1.7;">
      Bonjour,<br/><br/>
      Une connexion a été demandée sur <strong>Everything For You</strong> avec cette adresse.<br/>
      Entrez le code ci-dessous pour vous connecter instantanément.
    </p>
    ${codeBlock(code, 15)}
    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.6;">
      Si vous n'avez pas demandé ce code, ignorez cet email — votre compte reste sécurisé.
    </p>`;
  await transporter.sendMail({
    from: `"Everything For You" <${process.env.SMTP_FROM}>`,
    to,
    subject: "Votre code de connexion – Everything For You",
    text: `Code de connexion : ${code}. Valable 15 minutes.`,
    html: htmlWrap("Code de connexion", "Connexion sans mot de passe", body),
  });
};

// ─── 3. Reset password code ───────────────────────────────────────────────────
exports.sendResetCode = async (to, code) => {
  if (!process.env.SMTP_HOST || !process.env.SMTP_FROM) {
    throw new Error("Configuration SMTP incomplete.");
  }
  const body = `
    <p style="margin:0 0 6px;color:#374151;font-size:15px;line-height:1.7;">
      Bonjour,<br/><br/>
      Vous avez demandé la réinitialisation de votre mot de passe sur
      <strong>Everything For You</strong>.<br/>
      Utilisez le code ci-dessous pour choisir un nouveau mot de passe.
    </p>
    ${codeBlock(code, 10)}
    <p style="margin:0;font-size:13px;color:#94a3b8;line-height:1.6;">
      Si vous n'avez pas demandé cette réinitialisation, ignorez cet email —
      votre mot de passe ne sera pas modifié.
    </p>`;
  await transporter.sendMail({
    from: `"Everything For You" <${process.env.SMTP_FROM}>`,
    to,
    subject: "Réinitialisation de mot de passe – Everything For You",
    text: `Code de réinitialisation : ${code}. Valable 10 minutes.`,
    html: htmlWrap("Réinitialisation", "Choisissez un nouveau mot de passe", body),
  });
};