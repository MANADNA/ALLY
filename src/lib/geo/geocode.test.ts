import { describe, expect, it } from "vitest";
import { addressQuery, parseGeocodeResponse } from "./geocode";

describe("addressQuery", () => {
  it("assemble l'adresse", () => {
    expect(addressQuery({ line1: " 3 rue Schœlcher ", postalCode: "97110", city: "Pointe-à-Pitre" })).toBe("3 rue Schœlcher 97110 Pointe-à-Pitre");
  });
  it("exige au moins une ville ou un code postal", () => {
    expect(addressQuery({ line1: "3 rue Schœlcher" })).toBeNull();
    expect(addressQuery({ city: "Le Gosier" })).toBe("Le Gosier");
  });
});

describe("parseGeocodeResponse", () => {
  const ok = { features: [{ geometry: { coordinates: [-61.53, 16.24] }, properties: { score: 0.9 } }] };
  it("lit longitude puis latitude", () => {
    expect(parseGeocodeResponse(ok)).toEqual({ latitude: 16.24, longitude: -61.53 });
  });
  it("refuse un résultat incertain, vide ou absurde", () => {
    expect(parseGeocodeResponse({ features: [{ geometry: { coordinates: [-61.5, 16.2] }, properties: { score: 0.2 } }] })).toBeNull();
    expect(parseGeocodeResponse({ features: [] })).toBeNull();
    expect(parseGeocodeResponse(null)).toBeNull();
    expect(parseGeocodeResponse({ features: [{ geometry: { coordinates: [500, 16] } }] })).toBeNull();
  });
});
