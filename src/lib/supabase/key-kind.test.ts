import { describe, expect, it } from "vitest";
import { keyKind } from "./key-kind";

const jwt = (role: string) =>
  `xx.${Buffer.from(JSON.stringify({ role, iss: "supabase" })).toString("base64url")}.yy`;

describe("keyKind", () => {
  it("reconnaît les nouvelles clés", () => {
    expect(keyKind("sb_secret_abc")).toBe("secrète (service)");
    expect(keyKind("sb_publishable_abc")).toBe("publique (anon)");
  });
  it("reconnaît les anciennes clés JWT", () => {
    expect(keyKind(jwt("service_role"))).toBe("secrète (service)");
    expect(keyKind(jwt("anon"))).toBe("publique (anon)");
  });
  it("gère les cas absents ou inconnus", () => {
    expect(keyKind(undefined)).toBe("absente");
    expect(keyKind("  ")).toBe("absente");
    expect(keyKind("n'importe quoi")).toBe("inconnue");
  });
});
