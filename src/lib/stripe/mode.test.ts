import { describe, expect, it } from "vitest";
import { canReceiveTransfers, checkStripeSecretKey, connectStatusFromAccount, connectStatusLabel } from "./mode";

describe("checkStripeSecretKey", () => {
  it("accepte une clé de test", () => {
    expect(checkStripeSecretKey("sk_test_abc", undefined)).toEqual({ ok: true, mode: "test" });
    expect(checkStripeSecretKey(" rk_test_abc ", undefined)).toEqual({ ok: true, mode: "test" });
  });
  it("refuse une clé live sans autorisation explicite", () => {
    expect(checkStripeSecretKey("sk_live_abc", undefined)).toEqual({ ok: false, reason: "live_interdite" });
    expect(checkStripeSecretKey("sk_live_abc", "true")).toEqual({ ok: false, reason: "live_interdite" });
    expect(checkStripeSecretKey("sk_live_abc", "oui")).toEqual({ ok: true, mode: "live" });
  });
  it("signale une clé absente ou mal formée (ex. clé publique collée à la place)", () => {
    expect(checkStripeSecretKey(undefined, undefined)).toEqual({ ok: false, reason: "absente" });
    expect(checkStripeSecretKey("pk_test_abc", undefined)).toEqual({ ok: false, reason: "format" });
  });
});

describe("statut Connect", () => {
  it("n'autorise les virements qu'une fois l'inscription complète et la capacité active", () => {
    const pending = connectStatusFromAccount({ details_submitted: true, payouts_enabled: false, capabilities: { transfers: "pending" } });
    expect(canReceiveTransfers(pending)).toBe(false);
    expect(connectStatusLabel(pending, true).tone).toBe("warn");
    const ok = connectStatusFromAccount({ details_submitted: true, payouts_enabled: true, capabilities: { transfers: "active" } });
    expect(canReceiveTransfers(ok)).toBe(true);
    expect(connectStatusLabel(ok, true)).toEqual({ label: "Paiements activés", tone: "ok" });
    expect(connectStatusLabel(ok, false).tone).toBe("todo");
  });
});
