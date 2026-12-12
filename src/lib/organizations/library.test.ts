import { describe, expect, it } from "vitest";
import { escapeLike, parseLibraryQuery } from "./library";

describe("parseLibraryQuery", () => {
  it("valeurs par défaut", () => {
    expect(parseLibraryQuery({})).toEqual({ category: null, search: "", sort: "transparence" });
  });
  it("lit rubrique, recherche et tri", () => {
    expect(parseLibraryQuery({ rubrique: "Sante", q: "  ocean ", tri: "nom" })).toEqual({
      category: "sante",
      search: "ocean",
      sort: "nom",
    });
  });
  it("ignore les valeurs invalides", () => {
    expect(parseLibraryQuery({ rubrique: "'; drop table", tri: "pirate" })).toEqual({
      category: null,
      search: "",
      sort: "transparence",
    });
  });
  it("limite la longueur de la recherche", () => {
    expect(parseLibraryQuery({ q: "a".repeat(200) }).search).toHaveLength(80);
  });
});

describe("escapeLike", () => {
  it("échappe % et _", () => {
    expect(escapeLike("100%_vrai")).toBe("100\\%\\_vrai");
  });
});
