import { describe, expect, it } from "vitest";
import { describeSupabaseEnv } from "./diagnostic";

describe("describeSupabaseEnv", () => {
  it("signale les variables absentes", () => {
    expect(describeSupabaseEnv({})).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: "absente",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "absente",
      SUPABASE_SERVICE_ROLE_KEY: "absente",
    });
  });
  it("signale une adresse invalide", () => {
    expect(describeSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "abcd.supabase.co" }).NEXT_PUBLIC_SUPABASE_URL).toBe("invalide");
    expect(describeSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: "http://abcd.supabase.co" }).NEXT_PUBLIC_SUPABASE_URL).toBe("invalide");
  });
  it("accepte une configuration correcte et ne renvoie jamais les valeurs", () => {
    const r = describeSupabaseEnv({
      NEXT_PUBLIC_SUPABASE_URL: " https://abcd.supabase.co ",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "cle-secrete-123",
      SUPABASE_SERVICE_ROLE_KEY: "autre-cle-456",
    });
    expect(Object.values(r)).toEqual(["présente", "présente", "présente"]);
    expect(JSON.stringify(r)).not.toContain("cle-secrete");
  });
});
