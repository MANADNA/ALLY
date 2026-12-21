import { describe, expect, it } from "vitest";
import { mailtoLink, validationEmail } from "./templates";

describe("validationEmail", () => {
  const mail = validationEmail({
    appName: "Natisse", orgName: "Ocean <Care>", buttonUrl: "https://www.natisse.com/auth/callback?token_hash=abc&type=magiclink",
    fallbackUrl: "https://www.natisse.com/connexion?suite=/bienvenue/association",
  });
  it("contient un seul bouton vers le lien de connexion", () => {
    expect(mail.html.match(/>Activer les dons</g)).toHaveLength(1);
    expect(mail.html).toContain("token_hash=abc&amp;type=magiclink");
    expect(mail.text).toContain("token_hash=abc&type=magiclink");
  });
  it("échappe le nom de l'association", () => {
    expect(mail.html).toContain("Ocean &lt;Care&gt;");
    expect(mail.html).not.toContain("<Care>");
  });
  it("prépare un mailto lisible", () => {
    const m = mailtoLink("asso@exemple.org", mail);
    expect(m.startsWith("mailto:asso%40exemple.org?subject=")).toBe(true);
    expect(decodeURIComponent(m)).toContain("Activer les dons");
  });
});
