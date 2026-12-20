import { describe, expect, it } from "vitest";
import { acceptsEventMode, describeWebhookSecret, normalizeWebhookSecret, isCronAuthorized, webhookSecrets } from "./webhook";

describe("webhook Stripe", () => {
  it("ne garde que des secrets de signature valides", () => {
    expect(webhookSecrets({})).toEqual([]);
    expect(webhookSecrets({ STRIPE_WEBHOOK_SECRET: " whsec_abc ", STRIPE_CONNECT_WEBHOOK_SECRET: "sk_test_x" })).toEqual(["whsec_abc"]);
  });
  it("ignore les événements réels tant que le mode réel n'est pas autorisé", () => {
    expect(acceptsEventMode(false, undefined)).toBe(true);
    expect(acceptsEventMode(true, undefined)).toBe(false);
    expect(acceptsEventMode(true, "oui")).toBe(true);
  });
  it("ferme la relance programmée sans secret suffisamment long", () => {
    expect(isCronAuthorized("Bearer ", undefined)).toBe(false);
    expect(isCronAuthorized("Bearer court", "court")).toBe(false);
    const s = "0123456789abcdef0123";
    expect(isCronAuthorized(`Bearer ${s}`, s)).toBe(true);
    expect(isCronAuthorized(`Bearer ${s}x`, s)).toBe(false);
  });
});

describe("diagnostic du secret de webhook", () => {
  it("explique ce qui ne va pas sans afficher la valeur", () => {
    expect(describeWebhookSecret(undefined)).toMatch(/^absent/);
    expect(describeWebhookSecret(" whsec_abc ")).toBe("ok");
    expect(describeWebhookSecret("we_123")).toMatch(/identifiant/);
    expect(describeWebhookSecret('"whsec_abc"')).toMatch(/^ok/);
    expect(describeWebhookSecret("sk_test_secretvalue")).toMatch(/« sk_ » et fait 19 caractères/);
    expect(describeWebhookSecret("sk_test_x")).toMatch(/whsec_/);
    expect(describeWebhookSecret("sk_test_secretvalue")).not.toContain("secretvalue");
  });
});

describe("nettoyage du secret collé à la main", () => {
  it("retrouve le secret malgré espaces, guillemets, invisibles ou ligne complète", () => {
    for (const v of [" whsec_Ab12\n", '"whsec_Ab12"', "\u200Bwhsec_Ab12\uFEFF", "STRIPE_WEBHOOK_SECRET=whsec_Ab12"]) {
      expect(normalizeWebhookSecret(v)).toBe("whsec_Ab12");
    }
    expect(normalizeWebhookSecret("we_123")).toBeNull();
    expect(webhookSecrets({ STRIPE_WEBHOOK_SECRET: "STRIPE_WEBHOOK_SECRET=whsec_Ab12" })).toEqual(["whsec_Ab12"]);
  });
});
