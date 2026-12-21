import { describe, expect, it } from "vitest";
import { activationState, checkDocument, donorSchema, mandateSchema, receiptAvailability } from "./rules";

const active = { tax_receipt_status: "eligible" as const, tax_receipt_mandate_at: "2026-12-21T10:00:00Z" };

describe("activationState", () => {
  it("suit la demande de l’association puis la vérification de l’équipe", () => {
    expect(activationState({ tax_receipt_status: "unknown", tax_receipt_mandate_at: null })).toBe("off");
    expect(activationState({ tax_receipt_status: "unknown", tax_receipt_mandate_at: "x" })).toBe("pending");
    expect(activationState({ tax_receipt_status: "not_eligible", tax_receipt_mandate_at: "x" })).toBe("refused");
    expect(activationState(active)).toBe("active");
    // Habilitée mais sans mandat : la plateforme n’émet rien en son nom.
    expect(activationState({ tax_receipt_status: "eligible", tax_receipt_mandate_at: null })).toBe("off");
  });
});

describe("receiptAvailability", () => {
  const tx = { source: "transaction" as const, status: "succeeded", freeDonationCents: 500 };
  it("seul le don libre d’un paiement confirmé donne un reçu", () => {
    expect(receiptAvailability(tx, active)).toBe("available");
    expect(receiptAvailability({ ...tx, freeDonationCents: 0 }, active)).toBe("none");
    expect(receiptAvailability({ ...tx, status: "refunded" }, active)).toBe("none");
    expect(receiptAvailability({ ...tx, status: "disputed" }, active)).toBe("none");
    expect(receiptAvailability({ ...tx, status: "partially_refunded" }, active)).toBe("available");
  });
  it("attend la transaction définitive", () => {
    expect(receiptAvailability({ source: "checkout", status: "confirmed", freeDonationCents: 500 }, active)).toBe("after_confirmation");
  });
  it("renvoie vers l’association quand elle n’a pas mandaté la plateforme", () => {
    expect(receiptAvailability(tx, { tax_receipt_status: "eligible", tax_receipt_mandate_at: null })).toBe("ask_association");
    expect(receiptAvailability(tx, { tax_receipt_status: "unknown", tax_receipt_mandate_at: "x" })).toBe("none");
    expect(receiptAvailability(tx, null)).toBe("none");
  });
});

describe("mandateSchema", () => {
  const ok = { declare: "on", orgKind: "interet_general", orgKindDetail: "", object: "Aide aux enfants", signatoryName: "Marie", signatoryTitle: "Présidente" };
  it("accepte une demande complète", () => expect(mandateSchema.safeParse(ok).success).toBe(true));
  it("exige la case cochée", () => expect(mandateSchema.safeParse({ ...ok, declare: "" }).success).toBe(false));
  it("exige la date du décret pour l’utilité publique", () => {
    expect(mandateSchema.safeParse({ ...ok, orgKind: "utilite_publique" }).success).toBe(false);
    expect(mandateSchema.safeParse({ ...ok, orgKind: "utilite_publique", orgKindDetail: "décret du 2 mai 1990" }).success).toBe(true);
  });
  it("refuse une qualité inconnue", () => expect(mandateSchema.safeParse({ ...ok, orgKind: "x" }).success).toBe(false));
});

describe("donorSchema et checkDocument", () => {
  it("exige nom et adresse", () => {
    expect(donorSchema.safeParse({ donorName: "Jean Dupont", addressLine1: "1 rue A", postalCode: "97110", city: "Pointe-à-Pitre", country: "" }).success).toBe(true);
    expect(donorSchema.safeParse({ donorName: "", addressLine1: "1 rue A", postalCode: "97110", city: "X", country: "" }).success).toBe(false);
  });
  it("accepte PDF et images de 4 Mo maximum", () => {
    expect(checkDocument({ type: "application/pdf", size: 1000 }).ok).toBe(true);
    expect(checkDocument({ type: "application/zip", size: 1000 }).ok).toBe(false);
    expect(checkDocument({ type: "image/png", size: 5 * 1024 * 1024 }).ok).toBe(false);
  });
});
