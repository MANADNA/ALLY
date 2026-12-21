/** Modèles d'e-mails envoyés par la plateforme. Logique pure, testée. */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface EmailContent { subject: string; html: string; text: string }

/**
 * Association validée : un seul bouton, qui connecte la personne et l'amène à l'activation des dons.
 * `buttonUrl` peut expirer (lien de connexion) ; `fallbackUrl` fonctionne toujours.
 */
export function validationEmail({ appName, orgName, buttonUrl, fallbackUrl }: {
  appName: string; orgName: string; buttonUrl: string; fallbackUrl: string;
}): EmailContent {
  const subject = `${orgName} est validée sur ${appName} : activez vos dons`;
  const text = [
    "Bonjour,",
    "",
    `Bonne nouvelle : ${orgName} est validée et apparaît maintenant sur ${appName}.`,
    "Dernière étape, environ 3 minutes : activez les dons pour les recevoir directement sur le compte de l'association.",
    "",
    `Activer les dons : ${buttonUrl}`,
    "",
    `Si le bouton a expiré, connectez-vous avec cette adresse e-mail : ${fallbackUrl}`,
    "Les dons déjà reçus vous attendent et vous seront versés automatiquement.",
    "",
    `L'équipe ${appName}`,
  ].join("\n");
  const html = `<!doctype html><html lang="fr"><body style="margin:0;background:#f6f8fe;font-family:Arial,Helvetica,sans-serif;color:#0b1b4a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:20px;padding:32px" cellpadding="0" cellspacing="0">
<tr><td style="font-size:22px;font-weight:bold;color:#1d4ed8">${esc(appName)}</td></tr>
<tr><td style="padding-top:20px;font-size:18px;font-weight:bold">${esc(orgName)} est validée 🎉</td></tr>
<tr><td style="padding-top:12px;font-size:15px;line-height:1.5">Votre association apparaît maintenant sur ${esc(appName)}. Dernière étape, environ 3 minutes : activez les dons pour les recevoir directement sur votre compte.</td></tr>
<tr><td align="center" style="padding:28px 0"><a href="${esc(buttonUrl)}" style="display:inline-block;background:#1d4ed8;color:#ffffff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 28px;border-radius:14px">Activer les dons</a></td></tr>
<tr><td style="font-size:13px;line-height:1.5;color:#5b6b8c">Les dons déjà reçus vous attendent et vous seront versés automatiquement.<br>Le bouton a expiré ? <a href="${esc(fallbackUrl)}" style="color:#1d4ed8">Connectez-vous ici</a> avec cette adresse e-mail.</td></tr>
</table></td></tr></table></body></html>`;
  return { subject, html, text };
}

/** Lien « mailto: » pré-rempli, quand aucun service d'envoi n'est configuré. */
export function mailtoLink(to: string, content: Pick<EmailContent, "subject" | "text">): string {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(content.subject)}&body=${encodeURIComponent(content.text)}`;
}
